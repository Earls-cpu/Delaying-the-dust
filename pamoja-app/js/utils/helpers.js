/**
 * Small, dependency-free helpers shared by every module.
 */

/** querySelector shortcut. */
export const $ = (selector, root = document) => root.querySelector(selector);
/** querySelectorAll → real array. */
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escape user-provided text before placing it inside an HTML string. */
export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

/**
 * Unbiased random integer in [0, maxExclusive).
 * Uses crypto.getRandomValues with rejection sampling so every value is
 * exactly equally likely (plain `% n` would slightly favour low numbers).
 */
export function randomInt(maxExclusive) {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError("randomInt needs a positive integer");
  }
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.getRandomValues) {
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    const buffer = new Uint32Array(1);
    do {
      cryptoApi.getRandomValues(buffer);
    } while (buffer[0] >= limit);
    return buffer[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

/** Random element of an array, or null when empty. */
export const pickRandom = (items) => (items.length ? items[randomInt(items.length)] : null);

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** n distinct random elements. */
export const sample = (items, n) => shuffle(items).slice(0, n);

/** Local calendar date as YYYY-MM-DD (used to detect "a new day"). */
export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Friendly date such as "12 Mar 2026". */
export function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/** First letter for avatar circles. */
export const initial = (name) => (String(name ?? "").trim().charAt(0) || "?").toUpperCase();
