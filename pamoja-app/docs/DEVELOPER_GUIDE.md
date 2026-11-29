# Pamoja — Developer Guide

Written for someone learning web development. Read it top to bottom once, then use it as a map.

## A. Architecture

### The big idea: separate *what*, *how it looks*, and *what it does*
- **HTML** says *what is on the page* (structure). Each page is nearly empty: a navigation placeholder and one `<div>` the JavaScript fills.
- **CSS** says *how it looks*. Four files, loaded in this order: `main.css` (design tokens + shell) → `components.css` (reusable pieces) → `pages.css` (page layouts) → `responsive.css` (bigger screens).
- **JavaScript** says *what it does*. It is split into layers so you can change one without breaking the others:

```
data/       static content only (no logic)         activities.js, questions.js, challenges.js
modules/    logic + the screen for one feature     discover.js, games.js, bucket-list.js …
  storage.js   the ONLY file that touches localStorage
  state.js     one shared store built on storage.js
utils/      helpers used everywhere                helpers.js, navigation.js, ui.js
app.js      entry point
```

**Why separate them?** Each file has one job, so bugs are easier to find, and in Version 2.0 you can swap `storage.js` for Supabase without rewriting the features.

### How the files communicate
```
index.html ──<script type="module">──► js/app.js
                                          │ reads <body data-page="discover">
                                          ├─► utils/navigation.js   draws sidebar + bottom tabs
                                          └─► import("./modules/discover.js")   (only this page's code loads)
                                                   │
        discover.js ──imports──► data/activities.js, modules/state.js, modules/filters.js,
                                 modules/bucket-list.js, utils/ui.js
        state.js ──imports──► storage.js ──► window.localStorage
```
Modules talk by **importing each other's exported functions** (`import { get, update } from "./state.js"`). They never reach into each other's variables. All persistent data flows through `state.js`.

### Logic vs. UI inside a module
Each module exports **pure logic functions** (no DOM) and one `initX()` function that builds the screen. Example in `discover.js`: `registerSwipe()` decides whether a match happened; `initDiscover()` draws cards and calls it. That split is what makes `tests/logic.test.mjs` possible — Node can test the logic without a browser.

### Data stored in localStorage (keys are prefixed `pamoja:v1:`)
`profile`, `filters`, `activeParticipant`, `swipes`, `matches`, `list`, `games`, `daily`, `surprise`. `list` stores only **activity IDs + status**; titles and budgets are looked up from `activities.js` when drawing (no duplicated data).

## B. Code explanation (the important modules)

| Module | Purpose | Receives → returns/changes | Talks to |
|---|---|---|---|
| **storage.js** | Safe read/write of JSON | `load(key, defaults)` → value (never throws; repairs corrupted JSON, fills missing fields). `save(key, value)` → true/false | localStorage (or an in-memory fallback) |
| **state.js** | One store for all app data | `get(key)`, `set(key, v)`, `update(key, mutator)`; `getNames()`; `resetAllData()` | storage.js; used by every feature |
| **filters.js** | Filtering + chip UI | `applyFilters(list, filters)` → new array. Every non-"all" filter must match (AND logic). `renderFilterGroups()` draws chips | Discover and Surprise |
| **discover.js** | Swipe deck + matching | `registerSwipe(id, "A"/"B", "like"/"pass")` stores the swipe and returns `{matched}` — a match exists when the other participant already liked it. `buildDeck()` hides what that participant already swiped | state, filters, bucket-list, ui |
| **games.js** | Three games | `pickUnseen()` (no repeats until all used), `startRound()`, `submitAnswer()` (reveals when both answered, counts agreement), `validateStatements()`, `judgeGuess()`. One shared renderer powers *This or That* and *Hot Takes* | state, questions.js |
| **bucket-list.js** | Our List | `addToList()`, `setStatus()`, `deleteFromList()`, `listSummary()`, `getItems(filter)` | state, activities.js |
| **surprise.js** | Random picker + wheel | `pickSurprise(prefs)`; `spinWheel(options)` picks the winner with an unbiased random number *first*; `rotationToLand()` computes the angle so the animation stops on that winner | filters, state, bucket-list |
| **daily-challenge.js** | Daily challenge | `ensureTodayChallenge()` (new one when the date changes), `refreshChallenge()`, `toggleCompleted()`, `toggleSaved()` | state, challenges.js |
| **home.js** | Dashboard | Builds the page, nickname form, summary numbers | state, bucket-list, daily-challenge |
| **ui.js** | Shared UI | `openModal()` (focus trap, Esc, restores focus), `toast()`, `activityVisual()` | everywhere |

### Two ideas worth understanding
1. **`update("list", fn)` and return values.** The mutator edits the data in place and `update` saves it. *If the mutator returns something, that replaces the whole state* (used by `list.filter(...)` for deletes). Use `{ }` braces when you only want to edit — an accidental `return` was a real bug found while building.
2. **The wheel is honest.** The winner comes from `crypto.getRandomValues` (rejection-sampled so every option is exactly equally likely); CSS merely animates to the angle chosen. The unit test spins 16,000 times and checks the spread, and checks that the pointer ends inside the winning segment for several wheel sizes.

## C. Running and editing

1. **Open in VS Code:** `File → Open Folder…` → choose `pamoja-app`.
2. **Extensions:** *Live Server* (required to run), optionally *Prettier* (formatting) and *ESLint*.
3. **Run:** right-click `index.html` → *Open with Live Server* (page reloads when you save).
4. **Console:** in Chrome press `F12` → **Console** tab shows errors with file and line; **Application → Local Storage** shows saved data; **Network** shows failed file loads (a 404 usually means a wrong path).
5. **Modify content:** add rows to `js/data/*.js`. **Styling:** change variables in `css/main.css` (`--lav-600` is the main accent).
6. **Run tests:** `node --test tests/logic.test.mjs`.

Typical beginner problem: the page says "Loading…" forever → you opened the file by double-clicking. Use Live Server.

## D. Version 2.0 roadmap (not implemented in V1)

| Goal | How the current code prepares for it |
|---|---|
| **React / Next.js** | `data/` files move over unchanged. Each `initX()` becomes a component; the logic functions stay as plain helpers. State moves to hooks / a store. |
| **Supabase auth** | Add sign-in (magic link / OAuth). Replace the "two nicknames" profile in `state.js` with the signed-in user. |
| **PostgreSQL** | Tables: `profiles`, `rooms`, `room_members`, `swipes(room_id, user_id, activity_id, decision)`, `list_items`, `game_rounds`, `daily_challenges`. Row-Level Security so members only see their room. |
| **Real-time rooms** | Subscribe to Supabase Realtime on `swipes` / `game_rounds` for the room, replacing the A/B toggle and the "pass the device" hand-offs. |
| **Private invitations** | Create a room with a random invite code or link; the second person joins with it. |
| **Real two-device matching** | Same rule as today (both liked ⇒ match), but evaluated on the server (a database trigger or edge function) so neither client can cheat. Two Truths' hidden lie also moves server-side. |

Migration path: first rewrite only `storage.js` / `state.js` to talk to Supabase (same function names), then replace the demo toggles with real participants.


## Theme architecture (Pamoja update)

- **One palette, in one place.** `css/main.css` `:root` defines semantic tokens (`--bg`, `--surface`, `--text`, `--accent`, `--indigo` …). Older rules still use the legacy names (`--cream`, `--lav-600`, `--coral-500` …); these are now **aliases** of the new tokens, so you can migrate rules gradually.
- **State classes/attributes are the only JS↔CSS contract:** `body[data-mood]` (via `setMood`), `.is-veiled` / `.is-revealed`, plus the existing `.is-active`, `.is-done`, `aria-pressed` and `aria-selected`.
- **Why two glow layers?** CSS cannot animate between two gradients, but it can animate opacity. `body::before` (indigo) and `body::after` (amber) cross-fade.
- **Contrast.** White text fails AA on the amber (`#D9825B`), so buttons use `--on-accent` (`#0E1015`).
- **Adding content.** Append rows to `js/data/*.js`; never reorder (IDs come from position).
