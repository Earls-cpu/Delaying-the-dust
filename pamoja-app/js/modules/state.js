/**
 * Application state — one small store, persisted through storage.js.
 *
 * Each top-level key is saved separately in localStorage so a change to
 * (say) game progress does not rewrite the whole app's data.
 *
 * Usage:
 *   const filters = get("filters");
 *   update("filters", (f) => { f.mode = "virtual"; });   // mutate + save
 *   set("activeParticipant", "B");                        // replace + save
 *
 * IMPORTANT: a mutator passed to update() should NOT return a value unless
 * it intends to replace the whole state (e.g. list.filter(...)). Use a
 * block body `{ ... }` for in-place changes.
 */
import { load, save, clearAll } from "./storage.js";

/** Default value (and shape) of every piece of state. */
export const DEFAULTS = {
  // Two local nicknames — the "shared space" is a single-device simulation.
  profile: { nameA: "", nameB: "", configured: false },
  // Discover filters ("all" = no restriction).
  filters: { mode: "all", energy: "all", budget: "all", stage: "all" },
  // Who is swiping right now (A or B).
  activeParticipant: "A",
  // swipes.A / swipes.B map activityId → "like" | "pass".
  swipes: { A: {}, B: {} },
  // Mutual matches: [{ activityId, matchedAt }]
  matches: [],
  // Our List: [{ activityId, status, source, addedAt, updatedAt, completedAt }]
  // Only IDs are stored; titles/budgets are looked up from the dataset (no duplication).
  list: [],
  games: {
    thisOrThat: { seen: [], current: null, played: 0, agreed: 0 },
    hotTakes: { seen: [], current: null, played: 0, agreed: 0, category: "all" },
    twoTruths: { round: null, rounds: 0, correct: 0 },
  },
  daily: { date: null, challengeId: null, completed: false, saved: [] },
  surprise: { prefs: { mode: "all", budget: "all", energy: "all" }, lastId: null },
};

const cache = new Map();

/** Live state object for a key (loaded from storage on first access). */
export function get(key) {
  if (!cache.has(key)) cache.set(key, load(key, DEFAULTS[key]));
  return cache.get(key);
}

/** Replace a value and persist it. */
export function set(key, value) {
  cache.set(key, value);
  save(key, value);
  return value;
}

/** Mutate in place (or return a replacement) and persist. */
export function update(key, mutator) {
  const draft = get(key);
  const result = mutator(draft);
  return set(key, result === undefined ? draft : result);
}

/** Erase everything this app stored and forget the cache. */
export function resetAllData() {
  clearAll();
  cache.clear();
}

// ── Participant helpers ──────────────────────────────────────────
export const PARTICIPANTS = ["A", "B"];
export const otherParticipant = (p) => (p === "A" ? "B" : "A");

/** Display names with sensible fallbacks: { A: "Ada", B: "Ben" }. */
export function getNames() {
  const { nameA, nameB } = get("profile");
  return { A: nameA?.trim() || "Player A", B: nameB?.trim() || "Player B" };
}

// ── Room session ─────────────────────────────────────────────────────────────
// Persisted to localStorage so it survives page navigation and refresh.
// Set by room.js when a room is successfully created/joined.
const ROOM_KEY = "dtd:room";

export function setRoomSession(data) {
  try { localStorage.setItem(ROOM_KEY, JSON.stringify(data)); } catch (_) {}
}

export function getRoomSession() {
  try {
    const raw = localStorage.getItem(ROOM_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    // Expire sessions older than 4 hours so stale rooms don't block the gate
    if (data?.created && Date.now() - data.created > 4 * 60 * 60 * 1000) {
      localStorage.removeItem(ROOM_KEY);
      return null;
    }
    return data;
  } catch (_) { return null; }
}

export function clearRoomSession() {
  try { localStorage.removeItem(ROOM_KEY); } catch (_) {}
}

/** True when a room session exists in localStorage (survives page navigation). */
export function isRoomActive() { return !!getRoomSession(); }
