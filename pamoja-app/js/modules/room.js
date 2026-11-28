/**
 * room.js — Supabase Realtime multiplayer rooms
 *
 * Two players on separate devices create/join a room by sharing a
 * short alphanumeric code. State is synced via Supabase Realtime channels.
 *
 * To configure: replace SUPABASE_URL and SUPABASE_ANON_KEY below with
 * your free Supabase project credentials (Project Settings → API).
 */

// ── Supabase credentials ───────────────────────────────────────────────────────
const SUPABASE_URL      = "https://pgdjoapjroqgnxzcwzmg.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBnZGpvYXBqcm9xZ254emN3em1nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MTc2OTMsImV4cCI6MjExMTM5MzY5M30.WfrUnvLOkqnM7gZ_HG1dtFXhfhxxWufI3X_xNbQqPyw";

// ── Lazy Supabase client ───────────────────────────────────────────────────────
let _supabase = null;

async function getClient() {
  if (_supabase) return _supabase;
  if (!SUPABASE_URL || SUPABASE_URL === "YOUR_SUPABASE_URL") {
    throw new Error("NOT_CONFIGURED");
  }
  const { createClient } = await import(
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
  );
  _supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return _supabase;
}

// ── Room state ─────────────────────────────────────────────────────────────────
let _channel  = null;
let _roomCode = null;
let _role     = null; // "host" | "guest"
const _listeners = new Set();

function emit(event, payload) {
  _listeners.forEach((fn) => { try { fn(event, payload); } catch (_) {} });
}

export function onRoomEvent(fn) {
  _listeners.add(fn);
  return () => _listeners.delete(fn);
}

export function getRoomCode() { return _roomCode; }
export function getRoomRole() { return _role; }
export function isInRoom()    { return !!_channel; }

// ── Generate a 6-character room code (mixed case + digits, no look-alikes) ────
function generateCode() {
  // Pool: uppercase + lowercase letters (no O/0, l/1, I) + digits 2-9
  const upper  = "ABCDEFGHJKMNPQRSTUVWXYZ";
  const lower  = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const pool   = upper + lower + digits; // 70 chars → ~70^6 ≈ 118 billion combos
  return Array.from({ length: 6 }, () => pool[Math.floor(Math.random() * pool.length)]).join("");
}

// ── Create a room ──────────────────────────────────────────────────────────────
export async function createRoom(displayName) {
  const client = await getClient();
  const code   = generateCode();
  _roomCode    = code;
  _role        = "host";

  _channel = client.channel(`room:${code}`, {
    config: { presence: { key: "host" } },
  });

  _channel
    .on("presence", { event: "join" }, ({ key, newPresences }) => {
      if (key === "guest") {
        const name = newPresences[0]?.name ?? "Your partner";
        emit("guest_joined", { name });
      }
    })
    .on("presence", { event: "leave" }, ({ key }) => {
      if (key === "guest") emit("guest_left", {});
    })
    .on("broadcast", { event: "sync" }, ({ payload }) => {
      emit("sync", payload);
    })
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await _channel.track({ name: displayName ?? "Player 1" });
        emit("room_ready", { code, role: "host" });
      }
    });

  try { localStorage.setItem("dtd:room", JSON.stringify({ code, role: "host", created: Date.now() })); } catch (_) {}
  return code;
}

// ── Join a room ────────────────────────────────────────────────────────────────
export async function joinRoom(code, displayName) {
  const client = await getClient();
  code = code.trim();
  _roomCode = code;
  _role     = "guest";

  _channel = client.channel(`room:${code}`, {
    config: { presence: { key: "guest" } },
  });

  _channel
    .on("presence", { event: "leave" }, ({ key }) => {
      if (key === "host") emit("host_left", {});
    })
    .on("broadcast", { event: "sync" }, ({ payload }) => {
      emit("sync", payload);
    })
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await _channel.track({ name: displayName ?? "Player 2" });
        emit("room_ready", { code, role: "guest" });
      } else if (status === "CHANNEL_ERROR") {
        emit("room_error", { message: "Could not connect. Check the room code and try again." });
      }
    });

  try { localStorage.setItem("dtd:room", JSON.stringify({ code, role: "guest", created: Date.now() })); } catch (_) {}
}

// ── Broadcast state to other device ───────────────────────────────────────────
export async function broadcast(type, data) {
  if (!_channel) return;
  await _channel.send({ type: "broadcast", event: "sync", payload: { type, data } });
}

// ── Leave / clean up ──────────────────────────────────────────────────────────
export async function leaveRoom() {
  if (!_channel) return;
  await _channel.unsubscribe();
  _channel = null; _roomCode = null; _role = null;
  _listeners.clear();
  try { localStorage.removeItem("dtd:room"); } catch (_) {}
  emit("room_closed", {});
}

// ── UI renderer ───────────────────────────────────────────────────────────────
import { $, escapeHtml } from "../utils/helpers.js";
import { icon, toast, refreshIcons } from "../utils/ui.js";

export function initRoom() {
  const root = $("#room-root");
  if (!root) return;

  root.innerHTML = `
    <section class="page-head">
      <p class="eyebrow">Multiplayer Room</p>
      <h1>Play together</h1>
      <p class="lede">One person creates a room and shares the code — the other types it in and joins. That's it.</p>
    </section>

    <div class="room-panels">
      <section class="card room-panel" id="panel-create">
        <h2 class="card__title">${icon("plus-circle")} Create a room</h2>
        <p>Start a room and share the code with your partner.</p>
        <div class="btn-row">
          <button class="btn btn--primary" id="btn-create">
            ${icon("wifi")} Create room
          </button>
        </div>
        <div id="create-result" hidden></div>
      </section>

      <section class="card room-panel" id="panel-join">
        <h2 class="card__title">${icon("log-in")} Join a room</h2>
        <p>Enter the code the other person shared with you.</p>
        <form id="join-form" class="names-form">
          <div class="field">
            <label for="room-code-input">Room code</label>
            <input id="room-code-input" name="code" type="text" maxlength="6"
              placeholder="e.g. aB3kZ9" autocomplete="off"
              style="letter-spacing:0.15em;font-size:1.3rem;">
          </div>
          <button class="btn btn--ghost" type="submit">
            ${icon("arrow-right")} Join room
          </button>
        </form>
        <div id="join-result" hidden></div>
      </section>
    </div>

    <section class="card room-info-card" style="margin-top: var(--sp-5)">
      <h2 class="card__title">${icon("info")} How it works</h2>
      <ol class="how-steps">
        <li>${icon("plus-circle")} <span><strong>Create a room</strong> — tap the button above to get a unique 6-character code.</span></li>
        <li>${icon("share-2")}    <span><strong>Share the code</strong> — send it to your partner via WhatsApp, text, whatever.</span></li>
        <li>${icon("log-in")}     <span><strong>They join</strong> — your partner types the code on their device and taps Join.</span></li>
        <li>${icon("zap")}        <span><strong>You're connected</strong> — swipes, games and matches sync between your two phones in real time.</span></li>
      </ol>
    </section>`;

  refreshIcons();

  // Create room
  const btnCreate    = $("#btn-create", root);
  const createResult = $("#create-result", root);

  btnCreate?.addEventListener("click", async () => {
    btnCreate.disabled = true;
    btnCreate.innerHTML = `${icon("loader")} Creating…`;
    refreshIcons();
    try {
      const code = await createRoom("Player 1");
      createResult.hidden = false;
      createResult.innerHTML = `
        <div style="margin-top: var(--sp-4)">
          <p class="eyebrow" style="margin-bottom: var(--sp-2)">Your room code</p>
          <div class="room-code" id="display-code">${escapeHtml(code)}</div>
          <p class="muted small" style="margin-top: var(--sp-3)">
            Share this exact code with your partner. Codes are case-sensitive.
          </p>
          <div id="room-status" class="notice notice--inline" style="margin-top: var(--sp-3)">
            ${icon("loader")} Waiting for your partner to join…
          </div>
        </div>`;
      refreshIcons();
    } catch (err) {
      createResult.hidden = false;
      createResult.innerHTML = `
        <div class="notice notice--error" style="margin-top:var(--sp-3)">
          ${icon("triangle-alert")} Could not create a room right now. Please try again.
        </div>`;
      btnCreate.disabled = false;
      btnCreate.innerHTML = `${icon("wifi")} Create room`;
      refreshIcons();
    }
  });

  // Join room
  const joinForm   = $("#join-form", root);
  const joinResult = $("#join-result", root);

  joinForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = joinForm.elements.code.value.trim();
    if (code.length !== 6) {
      toast("Enter all 6 characters of the room code");
      return;
    }
    const btn = joinForm.querySelector("button");
    btn.disabled = true;
    btn.innerHTML = `${icon("loader")} Joining…`;
    refreshIcons();
    try {
      await joinRoom(code, "Player 2");
      joinResult.hidden = false;
      joinResult.innerHTML = `
        <div class="notice notice--success" style="margin-top:var(--sp-3)">
          ${icon("check")} Joined room <strong>${escapeHtml(code)}</strong>! Connecting…
        </div>`;
      refreshIcons();
    } catch (err) {
      joinResult.hidden = false;
      joinResult.innerHTML = `
        <div class="notice notice--error" style="margin-top:var(--sp-3)">
          ${icon("triangle-alert")} Could not join. Check the code and try again.
        </div>`;
      btn.disabled = false;
      btn.innerHTML = `${icon("arrow-right")} Join room`;
      refreshIcons();
    }
  });

  // Live room events
  onRoomEvent((event, payload) => {
    if (event === "guest_joined") {
      const statusEl = $("#room-status", root);
      if (statusEl) {
        statusEl.className = "notice notice--success";
        statusEl.innerHTML = `${icon("check")} Your partner joined! You are connected. 🎉`;
        refreshIcons();
      }
      toast("Your partner joined the room! 🎉");
    }
    if (event === "guest_left" || event === "host_left") {
      toast("Your partner left the room.");
    }
    if (event === "room_error") {
      toast(`Connection error: ${payload.message}`);
    }
  });
}
