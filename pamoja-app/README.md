# Pamoja — Version 1.0

> **Less scrolling. More memories.**
> A private digital playground for two people in the talking stage: discover activities, play games, and build a shared bucket list.

Pamoja is a **single-device, local-browser MVP** built with plain HTML, CSS and JavaScript (ES modules). There is no backend, database or framework.

> ⚠️ **Local demo, not multiplayer.** Both "participants" take turns on the same device and everything is stored in this browser's `localStorage`. Nothing syncs between two phones in Version 1.0 — the app says so wherever it matters. Real two-device matching is the goal of Version 2.0.

## Features

| Feature | What it does |
|---|---|
| **Home** | Welcome, two local nicknames, four feature cards, Daily Duo challenge, activity summary |
| **Discover** | 84 activities as swipe cards (drag, buttons or ← → keys), filters (location, energy, budget, stage), local mutual-match demo with a warm "match" reveal (no confetti) |
| **Play** | *This or That* (58 questions), *Two Truths and a Lie*, *Hot Takes* (38 statements in 6 categories) |
| **Our List** | Shared bucket list with Planned / Completed / Removed, filters, delete, progress summary |
| **Surprise Us** | Random activity from your preferences + a spinning wheel whose result is genuinely random |
| **Daily Duo** | One challenge per day, refresh, mark complete, save favourites (no fake streaks) |

## Run it locally

ES modules are blocked by browsers on `file://` URLs, so **don't double-click `index.html`** — use a tiny local server:

**Option A – VS Code (easiest)**
1. Open the `pamoja-app` folder in VS Code (`File → Open Folder…`).
2. Install the **Live Server** extension (Ritwick Dey).
3. Right-click `index.html` → **Open with Live Server**.

**Option B – terminal**
```bash
cd pamoja-app
python3 -m http.server 8000      # then open http://localhost:8000
# or: npx serve .
```

## Deploy

It is plain static files, so it deploys as-is:
- **GitHub Pages:** push to GitHub → *Settings → Pages* → deploy from the `main` branch root.
- **Netlify:** drag the folder onto app.netlify.com/drop (no build command, publish directory `.`).

All links are relative, so it also works from a sub-path such as `username.github.io/pamoja-app/`.

## Project structure

```
pamoja-app/
├── index.html                 Home
├── pages/                     discover · play · our-list · surprise (.html)
├── css/
│   ├── main.css               tokens (colours, fonts, spacing), reset, navigation shell
│   ├── components.css         buttons, cards, chips, modal, toast, activity card
│   ├── pages.css              layouts specific to each page
│   └── responsive.css         tablet / desktop breakpoints (sidebar nav ≥ 900px)
├── js/
│   ├── app.js                 entry point: nav + loads the module for the current page
│   ├── data/                  static datasets (activities, questions, challenges)
│   ├── modules/               storage · state · filters · discover · games ·
│   │                          bucket-list · surprise · daily-challenge · home
│   └── utils/                 helpers · navigation · ui (modal, toast, icons)
├── assets/                    icons/favicon.svg (+ empty images/ fonts/ for later)
├── tests/logic.test.mjs       zero-dependency unit tests (node --test)
├── docs/DEVELOPER_GUIDE.md    architecture, code walkthrough, Version 2.0 plan
└── README.md
```

### Differences from the suggested structure
- **`js/modules/home.js`** was added — the Home dashboard needed its own module (your tree had none).
- **`js/utils/ui.js`** was added — shared modal, toast, icon and activity-card helpers, so no module repeats them.
- The **Daily Duo** lives on Home (your structure has no page for it); it is still a complete feature.
- **`tests/`** and **`docs/`** were added.

## Tests & quality checks

```bash
node --test tests/logic.test.mjs        # 16 logic tests (Node 18+)
```

What was verified for this release (see the final report for details): the 18 logic tests; an automated Chrome run of **133 checks** covering every page, button flow, filter, match, game, wheel, persistence-after-reload, keyboard/modal behaviour and 5 viewport widths (360 → 1920 px) with **zero console errors**; icon names validated against the Lucide library.

### Manual checklist
- [ ] Home: save nicknames → reload → still there
- [ ] Daily challenge: complete, new challenge, save, reload
- [ ] Discover: filters combine; Reset restores everything
- [ ] Discover: A likes cards, switch to B, B likes the same one → match screen → *Add to Our List*
- [ ] Play: all three games, including a wrong and a right guess in Two Truths
- [ ] Our List: complete, move back, remove, restore, delete (confirm), filter tabs, reload
- [ ] Surprise: result respects preferences; wheel stops on the displayed result
- [ ] Phone-width layout: bottom navigation, no sideways scrolling
- [ ] Keyboard only: Tab through the page, open/close a modal with Esc

## Known limitations
- **Not synchronised** between devices (by design in V1).
- Data lives in one browser profile; clearing site data erases it. *Reset all local data* is on Home.
- The "lie" in Two Truths is stored in `localStorage`, so someone could find it in dev tools. Fine for a shared-device game; V2 would keep it server-side.
- Icons load from the Lucide CDN (`unpkg`) and fonts from Google Fonts, so first load needs internet. Without it the app still works with fallback fonts and no icons. Pin a Lucide version in the `<script>` tag for production.
- Swipe gestures were tested with simulated mouse drags; please try touch on a real phone.
- Activity IDs come from row order in `activities.js` — only append new rows.

## Customising
- **Add activities / questions / challenges:** edit the arrays in `js/data/` (append at the end).
- **Colours and fonts:** change the variables at the top of `css/main.css` and the font `<link>` in each HTML head.
- **Reset everything while developing:** DevTools → Application → Local Storage → delete the `pamoja:v1:*` keys.

---

## Pamoja update — what changed

- **Name:** *Pamoja* is Swahili for "together". (The localStorage namespace is now `pamoja:v1:`; data saved under the old name is not migrated.)
- **Content:** 25 new campus / Gen Z / Kenyan activities (smocha, mutura, rolex, mayai boilo, library study date, matatu mystery route, mitumba style swap …), plus new This-or-That, Hot Take and Daily Duo items. Everything was appended, so saved IDs still work.
- **Theme:** "Midnight Curiosity to Warmth" dark theme (see below).

### Proposed extra street foods — awaiting your approval

Nothing below is in the app yet. Tell me which to add, drop or change:

1. Chips mayai (egg omelette in fries)
2. Mandazi and chai
3. Githeri (maize and beans) from a roadside vendor
4. Roast maize (mahindi choma)
5. Samosa
6. Kuku choma / nyama choma (grilled chicken or beef) as a group outing
7. Bhajia (spiced potato fritters)
8. Ice cream or a cold soda from the campus kiosk

## Theme variables → user states

All colours live in `css/main.css` (`:root`). Components only use these names.

| Variable | Value | Role / user state |
|---|---|---|
| `--bg` | `#0E1015` | 60% canvas — the late-night page |
| `--surface`, `--surface-2` | `#161922`, `#1C202B` | cards, inputs; separated by `--border` (1px `rgba(255,255,255,.08)`), not shadows |
| `--text`, `--text-muted` | `#F3F1ED`, `#9499A6` | 30% — headings/body, secondary text |
| `--glass`, `--glass-blur` | `rgba(22,25,34,.75)`, `blur(12px)` | frosted nav, modals, toasts |
| `--accent` (+ `-hover`, `-soft`, `-text`) | `#D9825B` | 10% warmth — primary buttons, active tab/nav, chosen options, mutual matches |
| `--indigo` (+ `-soft`, `-line`, `-text`) | `#818CF8` | 10% intrigue — tags, counts, "Player A" avatar, cool ambient glow |
| `--glow-cool` / `--glow-warm` | indigo 16% / amber 18% | ambient light behind the page and the active card |
| `--ease`, `--dur`, `--dur-slow` | `cubic-bezier(.22,1,.36,1)`, 360ms, 450ms | every transition |

**State → look.** `body[data-mood]` is set from JS with `setMood()` (`js/utils/ui.js`):

- `curious` (default: unmatched, waiting, mid-game) → cool indigo glow.
- `connected` (a Discover match modal is open, or both players gave the same answer in a game) → the glow cross-fades to amber over ~1.2s and the active card gets an amber border.

**Blur → sharp.** Add `.is-veiled` to anything that should stay mysterious; swap it for `.is-revealed` to sharpen over 450ms. The match modal and game reveals use the `sharpen` keyframe the same way.

Removed on purpose: confetti, bouncy `pop-in`, looping animations, hot pinks/reds. `prefers-reduced-motion` still switches motion off.

## Can two people use it from two devices? (GitHub + Render)

- **GitHub Pages / Netlify** host this version perfectly, but they only serve static files. Each phone gets its own separate `localStorage`, so two phones **cannot** share a room.
- **Render alone is not enough either.** A room needs a small server that both phones talk to (WebSockets or a database) and the code to join with a room code. Render can host that server, but the code does not exist yet.
- **Recommended V2 path:** keep this front-end on GitHub Pages, and add **Supabase** (Postgres + Realtime + auth) for rooms, invite codes, and server-side matching. It has a free tier and needs no server code from you. Alternative: a small Node + WebSocket server on Render (more to learn and maintain, and the free tier sleeps when idle).
- Do put the project on GitHub now: it is the right first step either way.
