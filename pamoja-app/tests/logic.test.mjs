/**
 * Zero-dependency logic tests. Run from the project root with:
 *     node --test tests/logic.test.mjs
 * (Node 18+). They cover the DOM-free parts of the app: storage, filters,
 * matching, list, games, surprise wheel and daily challenge.
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Minimal in-memory localStorage so the modules can run under Node.
const backing = new Map();
globalThis.localStorage = {
  getItem: (k) => (backing.has(k) ? backing.get(k) : null),
  setItem: (k, v) => backing.set(k, String(v)),
  removeItem: (k) => backing.delete(k),
  key: (i) => [...backing.keys()][i] ?? null,
  get length() { return backing.size; },
};

const { ACTIVITIES, getActivityById } = await import("../js/data/activities.js");
const { THIS_OR_THAT, HOT_TAKES, HOT_TAKE_CATEGORIES } = await import("../js/data/questions.js");
const { CHALLENGES } = await import("../js/data/challenges.js");
const storage = await import("../js/modules/storage.js");
const state = await import("../js/modules/state.js");
const { applyFilters, DEFAULT_FILTERS, FILTER_OPTIONS } = await import("../js/modules/filters.js");
const discover = await import("../js/modules/discover.js");
const list = await import("../js/modules/bucket-list.js");
const games = await import("../js/modules/games.js");
const surprise = await import("../js/modules/surprise.js");
const daily = await import("../js/modules/daily-challenge.js");

beforeEach(() => state.resetAllData());

test("datasets are big enough and well-formed", () => {
  assert.ok(ACTIVITIES.length >= 40 && ACTIVITIES.length <= 100, `activities: ${ACTIVITIES.length}`);
  assert.ok(THIS_OR_THAT.length >= 40);
  assert.ok(HOT_TAKES.length >= 25);
  assert.ok(CHALLENGES.length >= 20);
  assert.equal(new Set(ACTIVITIES.map((a) => a.id)).size, ACTIVITIES.length, "unique ids");
  for (const a of ACTIVITIES) {
    for (const key of ["title", "description", "category", "mode", "budget", "energy", "duration", "stage", "icon", "twist"]) {
      assert.ok(a[key], `${a.id} missing ${key}`);
    }
    assert.ok(["virtual", "in-person"].includes(a.mode));
    assert.ok(FILTER_OPTIONS.budget.some((o) => o.value === a.budget));
    assert.ok(FILTER_OPTIONS.energy.some((o) => o.value === a.energy));
    assert.ok(FILTER_OPTIONS.stage.some((o) => o.value === a.stage));
  }
  for (const c of HOT_TAKE_CATEGORIES) assert.ok(HOT_TAKES.some((q) => q.category === c.id), `hot takes: ${c.id}`);
});

test("Kenyan street-food activities are present and use real data", () => {
  for (const word of ["smocha", "mutura", "rolex", "mayai boilo"]) {
    const hit = ACTIVITIES.find((a) => `${a.title} ${a.description}`.toLowerCase().includes(word));
    assert.ok(hit, `missing street-food activity: ${word}`);
    assert.equal(hit.category, "Food");
    assert.equal(hit.mode, "in-person");
  }
});

test("theme: the dark palette variables and the no-confetti rule hold", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../css/main.css", import.meta.url), "utf8");
  for (const v of ["--bg: #0e1015", "--surface: #161922", "--text: #f3f1ed", "--text-muted: #9499a6", "--accent: #d9825b", "--indigo: #818cf8"]) {
    assert.ok(css.includes(v), `main.css should define ${v}`);
  }
  const all = (await Promise.all(["components", "pages", "main"].map((f) => readFile(new URL(`../css/${f}.css`, import.meta.url), "utf8")))).join("\n");
  assert.ok(!/confetti/i.test(all), "no confetti in CSS");
  assert.ok(!/animation[^;]*infinite/.test(all), "no looping animations");
});

test("storage: defaults, corrupted JSON and merging", () => {
  assert.deepEqual(storage.load("nothing", { a: 1 }), { a: 1 });
  backing.set("pamoja:v1:broken", "{not json");
  assert.deepEqual(storage.load("broken", { ok: true }), { ok: true });
  assert.equal(backing.has("pamoja:v1:broken"), false, "corrupted entry is cleared");
  storage.save("partial", { a: 5 });
  assert.deepEqual(storage.load("partial", { a: 1, b: 2 }), { a: 5, b: 2 }, "missing field gets default");
  storage.save("wrongtype", "oops");
  assert.deepEqual(storage.load("wrongtype", { a: 1 }), { a: 1 }, "wrong type falls back");
});

test("filters: each filter works and they combine", () => {
  const virtual = applyFilters(ACTIVITIES, { ...DEFAULT_FILTERS, mode: "virtual" });
  assert.ok(virtual.length > 0 && virtual.every((a) => a.mode === "virtual"));
  const free = applyFilters(ACTIVITIES, { ...DEFAULT_FILTERS, budget: "free" });
  assert.ok(free.length > 0 && free.every((a) => a.budget === "free"));
  const combo = applyFilters(ACTIVITIES, { mode: "in-person", energy: "chill", budget: "budget", stage: "icebreaker" });
  assert.ok(combo.every((a) => a.mode === "in-person" && a.energy === "chill" && a.budget === "budget" && a.stage === "icebreaker"));
  assert.equal(applyFilters(ACTIVITIES, DEFAULT_FILTERS).length, ACTIVITIES.length, "reset = everything");
  for (const group of Object.keys(FILTER_OPTIONS))
    for (const o of FILTER_OPTIONS[group].filter((x) => x.value !== "all"))
      assert.ok(applyFilters(ACTIVITIES, { ...DEFAULT_FILTERS, [group]: o.value }).length > 0, `${group}=${o.value} has results`);
});

test("discover: mutual match only when both like", () => {
  const id = ACTIVITIES[0].id;
  assert.equal(discover.registerSwipe(id, "A", "like").matched, false);
  assert.equal(discover.registerSwipe(id, "B", "pass").matched, false);
  assert.equal(state.get("matches").length, 0);

  const id2 = ACTIVITIES[1].id;
  discover.registerSwipe(id2, "A", "like");
  const result = discover.registerSwipe(id2, "B", "like");
  assert.equal(result.matched, true);
  assert.equal(state.get("matches").length, 1);
  assert.equal(discover.registerSwipe(id2, "B", "like").matched, false, "no duplicate match");
  assert.equal(state.get("matches").length, 1);
});

test("discover: deck excludes swiped cards per participant", () => {
  const pool = ACTIVITIES;
  discover.registerSwipe(pool[0].id, "A", "pass");
  const deckA = discover.buildDeck(pool, DEFAULT_FILTERS, state.get("swipes"), "A");
  const deckB = discover.buildDeck(pool, DEFAULT_FILTERS, state.get("swipes"), "B");
  assert.equal(deckA.length, pool.length - 1);
  assert.equal(deckB.length, pool.length);
  discover.clearSwipes("A");
  assert.equal(discover.buildDeck(pool, DEFAULT_FILTERS, state.get("swipes"), "A").length, pool.length);
});

test("our list: add, statuses, delete, summary, persistence", () => {
  const [a, b, c] = ACTIVITIES;
  assert.equal(list.addToList(a.id, "match"), "added");
  assert.equal(list.addToList(a.id, "saved"), "exists");
  assert.equal(list.addToList("nope"), "invalid");
  list.addToList(b.id, "surprise");
  list.addToList(c.id, "saved");
  assert.deepEqual(list.listSummary(), { saved: 3, planned: 3, completed: 0, removed: 0 });

  list.setStatus(a.id, "completed");
  list.setStatus(b.id, "removed");
  assert.deepEqual(list.listSummary(), { saved: 2, planned: 1, completed: 1, removed: 1 });
  assert.deepEqual(list.getItems("completed").map((i) => i.activityId), [a.id]);
  assert.deepEqual(list.getItems("removed").map((i) => i.activityId), [b.id]);
  assert.equal(list.getItems("all").length, 2, "All hides removed");
  assert.equal(list.addToList(b.id), "restored");
  assert.equal(list.findItem(b.id).status, "planned");

  list.deleteFromList(c.id);
  assert.equal(list.findItem(c.id), null);

  const persisted = JSON.parse(backing.get("pamoja:v1:list"));
  assert.equal(persisted.length, 2);
  assert.ok(persisted.every((i) => !("title" in i)), "only ids are stored, not duplicated data");
});

test("matches not yet on the list are reported", () => {
  const id = ACTIVITIES[3].id;
  discover.registerSwipe(id, "A", "like");
  discover.registerSwipe(id, "B", "like");
  assert.equal(list.getUnlistedMatches().length, 1);
  list.addToList(id, "match");
  assert.equal(list.getUnlistedMatches().length, 0);
});

test("games: pickUnseen cycles without repeats then resets", () => {
  const pool = THIS_OR_THAT.slice(0, 5);
  let seen = [];
  const picked = [];
  for (let i = 0; i < 5; i += 1) {
    const r = games.pickUnseen(pool, seen);
    picked.push(r.item.id);
    seen = r.seen;
  }
  assert.equal(new Set(picked).size, 5, "no repeats in one cycle");
  const next = games.pickUnseen(pool, seen);
  assert.ok(pool.some((q) => q.id === next.item.id), "cycle restarts");
  assert.equal(next.seen.length, 1);
});

test("games: both players answer, then reveal + agreement counting", () => {
  const game = { seen: [], current: null, played: 0, agreed: 0 };
  games.startRound(game, THIS_OR_THAT);
  assert.equal(games.nextTurn(game.current), "A");
  assert.deepEqual(games.submitAnswer(game, "A", "a"), { revealed: false, agreed: false });
  assert.equal(games.nextTurn(game.current), "B");
  assert.deepEqual(games.submitAnswer(game, "B", "a"), { revealed: true, agreed: true });
  assert.equal(games.nextTurn(game.current), null);
  assert.equal(game.played, 1);
  assert.equal(game.agreed, 1);
  assert.equal(games.submitAnswer(game, "A", "b").revealed, false, "no re-answering after reveal");
  assert.equal(game.played, 1);
  games.startRound(game, THIS_OR_THAT);
  games.submitAnswer(game, "A", "a");
  assert.deepEqual(games.submitAnswer(game, "B", "b"), { revealed: true, agreed: false });
  assert.equal(game.agreed, 1);
});

test("games: two truths validation and judging", () => {
  assert.equal(games.validateStatements(["a", "bb", "ccc"], 0).ok, false, "too short");
  assert.equal(games.validateStatements(["I like tea", "I like tea", "I swim"], 0).ok, false, "duplicates");
  assert.equal(games.validateStatements(["I like tea", "I like jam", "I swim"], -1).ok, false, "no lie chosen");
  assert.equal(games.validateStatements(["I like tea", "I like jam", "I swim"], 2).ok, true);
  const round = games.createTruthsRound({ author: "A", statements: [" one one ", "two two", "three"], lieIndex: 1 });
  assert.equal(round.statements[0], "one one");
  assert.equal(round.guess, null);
  assert.equal(games.judgeGuess(round, 1), true);
  assert.equal(games.judgeGuess(round, 0), false);
});

test("hot takes: category filter keeps only that category", () => {
  for (const c of HOT_TAKE_CATEGORIES) {
    const pool = HOT_TAKES.filter((q) => q.category === c.id);
    assert.equal(games.pickUnseen(pool, []).item.category, c.id);
  }
});

test("surprise: results always satisfy the preferences", () => {
  const prefs = { mode: "in-person", budget: "free", energy: "all" };
  assert.ok(surprise.getEligible(prefs).length > 0);
  for (let i = 0; i < 200; i += 1) {
    const a = surprise.pickSurprise(prefs);
    assert.ok(a.mode === "in-person" && a.budget === "free");
  }
  assert.notEqual(surprise.pickSurprise({ mode: "virtual", budget: "all", energy: "all" }, ACTIVITIES[0].id).id, ACTIVITIES[0].id);
});

test("surprise: impossible combos return null, not an error", () => {
  const prefs = { mode: "virtual", budget: "splurge", energy: "adventurous" };
  assert.equal(surprise.getEligible(prefs).length, 0);
  assert.equal(surprise.pickSurprise(prefs), null);
});

test("wheel: winner is uniformly random and the wheel lands on it", () => {
  const options = surprise.buildWheelOptions(ACTIVITIES);
  assert.equal(options.length, 8);
  assert.equal(new Set(options.map((o) => o.id)).size, 8, "distinct options");

  const counts = new Array(8).fill(0);
  const N = 16000;
  for (let i = 0; i < N; i += 1) counts[surprise.spinWheel(options).winnerIndex] += 1;
  for (const c of counts) assert.ok(Math.abs(c - N / 8) < (N / 8) * 0.12, `uniform enough: ${counts}`);

  for (const count of [2, 3, 5, 8]) {
    for (let winner = 0; winner < count; winner += 1) {
      for (const jitter of [-0.3, 0, 0.3]) {
        const rotation = surprise.rotationToLand(123.4, winner, count, jitter);
        const seg = 360 / count;
        const pointerAngleOnWheel = (((360 - (rotation % 360)) % 360) + 360) % 360;
        assert.ok(pointerAngleOnWheel >= winner * seg - 1e-6 && pointerAngleOnWheel <= (winner + 1) * seg + 1e-6,
          `count ${count} winner ${winner} jitter ${jitter}: pointer at ${pointerAngleOnWheel}`);
        assert.ok(rotation >= 123.4 + 5 * 360, "spins at least 5 turns");
      }
    }
  }
});

test("daily challenge: stable within a day, refreshable, completion + save persist", () => {
  const first = daily.ensureTodayChallenge("2030-01-01");
  assert.equal(first.challengeId, daily.ensureTodayChallenge("2030-01-01").challengeId);
  assert.equal(daily.toggleCompleted(), true);
  assert.equal(state.get("daily").completed, true);

  const before = state.get("daily").challengeId;
  const refreshed = daily.refreshChallenge();
  assert.notEqual(refreshed.challengeId, before);
  assert.equal(refreshed.completed, false, "new challenge starts incomplete");

  assert.equal(daily.toggleSaved(refreshed.challengeId), true);
  assert.equal(daily.getSavedChallenges().length, 1);
  assert.equal(daily.toggleSaved(refreshed.challengeId), false);
  assert.equal(daily.getSavedChallenges().length, 0);

  daily.toggleCompleted();
  const nextDay = daily.ensureTodayChallenge("2030-01-02");
  assert.equal(nextDay.completed, false);
  assert.equal(nextDay.date, "2030-01-02");
});

test("state: names fall back, reset clears persisted data", () => {
  assert.deepEqual(state.getNames(), { A: "Player A", B: "Player B" });
  state.update("profile", (p) => { p.nameA = "Ada"; p.nameB = " Ben "; });
  assert.deepEqual(state.getNames(), { A: "Ada", B: "Ben" });
  assert.ok(backing.get("pamoja:v1:profile").includes("Ada"));
  state.resetAllData();
  assert.deepEqual(state.getNames(), { A: "Player A", B: "Player B" });
  assert.equal(getActivityById(ACTIVITIES[0].id).title, ACTIVITIES[0].title);
});
