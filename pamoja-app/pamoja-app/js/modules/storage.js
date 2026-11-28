/**
 * Storage utilities — the ONLY file that talks to localStorage.
 *
 * Why isolate it? In Version 2.0 you can replace these few functions with
 * Supabase calls and nothing else in the app has to change.
 *
 * Safety rules implemented here:
 *  - check that data exists before reading it
 *  - survive corrupted JSON (falls back to defaults and clears the bad entry)
 *  - survive missing/blocked localStorage (private mode, quota) via an in-memory fallback
 *  - merge stored data with defaults so newly added fields never come back undefined
 */

const NAMESPACE = "pamoja:v1:";
const memoryFallback = new Map();

function getStore() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // access can throw when storage is blocked
  }
}

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

/**
 * Merge stored data into a defaults template.
 *  - arrays and primitives: use stored value only if it has the right type
 *  - objects with known keys: merge key by key (recursively)
 *  - empty-object defaults ({}) act as dictionaries: keep whatever was stored
 *  - null defaults accept any stored value
 */
export function mergeDefaults(defaults, stored) {
  if (defaults === null || defaults === undefined) return stored === undefined ? defaults : stored;
  if (Array.isArray(defaults)) return Array.isArray(stored) ? stored : defaults;
  if (isPlainObject(defaults)) {
    if (!isPlainObject(stored)) return defaults;
    const keys = Object.keys(defaults);
    if (keys.length === 0) return stored;
    const merged = {};
    for (const key of keys) merged[key] = mergeDefaults(defaults[key], stored[key]);
    return merged;
  }
  return typeof stored === typeof defaults ? stored : defaults;
}

function readRaw(key) {
  const fullKey = NAMESPACE + key;
  const store = getStore();
  try {
    const value = store?.getItem(fullKey);
    if (value !== null && value !== undefined) return value;
  } catch {
    /* fall through to memory */
  }
  return memoryFallback.get(fullKey) ?? null;
}

/** Load a value; always returns something usable (a clone of `defaults` on any problem). */
export function load(key, defaults) {
  const raw = readRaw(key);
  if (raw === null) return clone(defaults);
  try {
    return mergeDefaults(clone(defaults), JSON.parse(raw));
  } catch (error) {
    console.warn(`Pamoja: corrupted data for "${key}" was reset.`, error);
    remove(key);
    return clone(defaults);
  }
}

/** Save a value. Returns true when persisted to localStorage, false when only kept in memory. */
export function save(key, value) {
  const fullKey = NAMESPACE + key;
  const json = JSON.stringify(value);
  try {
    const store = getStore();
    if (!store) throw new Error("no storage");
    store.setItem(fullKey, json);
    memoryFallback.delete(fullKey);
    return true;
  } catch {
    memoryFallback.set(fullKey, json);
    return false;
  }
}

export function remove(key) {
  const fullKey = NAMESPACE + key;
  memoryFallback.delete(fullKey);
  try {
    getStore()?.removeItem(fullKey);
  } catch {
    /* ignore */
  }
}

/** Remove every Pamoja key (used by "Reset all data"). */
export function clearAll() {
  memoryFallback.clear();
  const store = getStore();
  if (!store) return;
  try {
    const keys = [];
    for (let i = 0; i < store.length; i += 1) keys.push(store.key(i));
    keys.filter((k) => k?.startsWith(NAMESPACE)).forEach((k) => store.removeItem(k));
  } catch {
    /* ignore */
  }
}
