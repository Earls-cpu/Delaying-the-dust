/**
 * room.js — Supabase Realtime multiplayer rooms
 *
 * Two players on separate devices create/join a room by sharing a
 * short alphanumeric code. State is synced via Supabase Realtime channels.
 *
 * SETUP: Replace SUPABASE_URL and SUPABASE_ANON_KEY below with your
 * Supabase project credentials (Project Settings → API).
 */

// ── Supabase credentials — replace these two lines ────────────────────────────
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
    _supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    realtime: {
      params: { eventsPerSecond: 10 },
      timeout: 30000,
    },
    global: {
      headers: { "X-Client-Info": "delaying-the-dust" },
    },
  });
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
  const upper  = "ABCDEFGHJKMNPQRSTUVWXYZ";
  const lower  = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const pool   = upper + lower + digits;
  return Array.from({ length: 6 }, () => pool[Math.floor(Math.random() * pool.length)]).join("");
}

// ── Create a room ──────────────────────────────────────────────────────────────
export async function createRoom(myName) {
  const client = await getClient();
  const code   = generateCode();
  _roomCode    = code;
  _role        = "host";

  _channel = client.channel(`room:${code}`, {
    config: { presence: { key: "host" } },
  });

  return new Promise((resolve, reject) => {
    _channel
      .on("presence", { event: "join" }, ({ key, newPresences }) => {
        if (key === "guest") {
          const partnerName = newPresences[0]?.name ?? "Your partner";
          emit("guest_joined", { name: partnerName });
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
          await _channel.track({ name: myName });
          setRoomSession({ code, role: "host", myName, created: Date.now() });
          emit("room_ready", { code, role: "host", myName });
          resolve(code);
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          _channel = null; _roomCode = null; _role = null;
          reject(new Error("Could not create room. Check your connection and try again."));
        }
      });
  });
}

// ── Join a room ────────────────────────────────────────────────────────────────
export async function joinRoom(code, myName) {
  const client = await getClient();
  code = code.trim();

  return new Promise((resolve, reject) => {
    _roomCode = code;
    _role     = "guest";

    _channel = client.channel(`room:${code}`, {
      config: { presence: { key: "guest" } },
    });

    _channel
      .on("presence", { event: "join" }, ({ key, newPresences }) => {
        if (key === "host") {
          const partnerName = newPresences[0]?.name ?? "Your partner";
          emit("host_seen", { name: partnerName });
        }
      })
      .on("presence", { event: "leave" }, ({ key }) => {
        if (key === "host") emit("host_left", {});
      })
      .on("broadcast", { event: "sync" }, ({ payload }) => {
        emit("sync", payload);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await _channel.track({ name: myName });
          setRoomSession({ code, role: "guest", myName, created: Date.now() });
          emit("room_ready", { code, role: "guest", myName });
          resolve(code);
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          _channel = null; _roomCode = null; _role = null;
          reject(new Error("Could not connect. Check the room code — it's case-sensitive — and try again."));
        }
      });
  });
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
  clearRoomSession();
  emit("room_closed", {});
}

// ── UI renderer ───────────────────────────────────────────────────────────────
import { $, escapeHtml } from "../utils/helpers.js";
import { icon, toast, refreshIcons } from "../utils/ui.js";
import { setRoomSession, clearRoomSession, getRoomSession, update, get } from "./state.js";

export function initRoom() {
  const root = $("#room-root");
  if (!root) return;

  // Check if we already have a saved session
  const existing = getRoomSession();
  if (existing) {
    // Show active session status with option to leave
    root.innerHTML = `
      <section class="page-head">
        <p class="eyebrow">Multiplayer Room</p>
        <h1>You're connected</h1>
        <p class="lede">Your room is active. Head to Discover, Play or Our List.</p>
      </section>
      <div class="card room-active-card">
        <div class="room-active__inner">
          <div>
            <p class="eyebrow" style="margin-bottom: var(--sp-2)">Active room code</p>
            <div class="room-code">${escapeHtml(existing.code)}</div>
            <p class="muted small" style="margin-top: var(--sp-2)">You joined as <strong>${escapeHtml(existing.role === "host" ? "host" : "guest")}</strong> · ${escapeHtml(existing.myName || "")}</p>
          </div>
          <div class="btn-row" style="margin-top: var(--sp-5)">
            <a class="btn btn--primary" href="discover.html">${icon("compass")}<span>Discover</span></a>
            <a class="btn btn--ghost" href="play.html">${icon("gamepad-2")}<span>Play</span></a>
          </div>
          <div style="margin-top: var(--sp-5); padding-top: var(--sp-4); border-top: 1px solid var(--border-subtle)">
            <p class="muted small" style="margin-bottom: var(--sp-3)">Done for now? Leaving clears your room session.</p>
            <button class="btn btn--ghost btn--sm" id="btn-leave">${icon("log-out")}<span>Leave room</span></button>
          </div>
        </div>
      </div>`;
    refreshIcons();
    $("#btn-leave", root)?.addEventListener("click", async () => {
      await leaveRoom();
      location.reload(); // reload to show the create/join UI
    });
    return;
  }

  root.innerHTML = `
    <section class="page-head">
      <p class="eyebrow">Multiplayer Room</p>
      <h1>Play together</h1>
      <p class="lede">One person creates a room and shares the code — the other types it in and joins.</p>
    </section>

    <div class="room-panels">
      <section class="card room-panel" id="panel-create">
        <h2 class="card__title">${icon("plus-circle")} Create a room</h2>
        <p>Start a room and share the code with your partner.</p>
        <form id="create-form" class="names-form" novalidate>
          <div class="field">
            <label for="create-name">Your name</label>
            <input id="create-name" name="myName" type="text" maxlength="20"
              autocomplete="off" placeholder="e.g. Aisha" required>
          </div>
          <button class="btn btn--primary" type="submit" id="btn-create">
            ${icon("wifi")} Create room
          </button>
        </form>
        <div id="create-result" hidden></div>
      </section>

      <section class="card room-panel" id="panel-join">
        <h2 class="card__title">${icon("log-in")} Join a room</h2>
        <p>Enter the code the other person shared with you.</p>
        <form id="join-form" class="names-form" novalidate>
          <div class="field">
            <label for="join-name">Your name</label>
            <input id="join-name" name="myName" type="text" maxlength="20"
              autocomplete="off" placeholder="e.g. Baraka" required>
          </div>
          <div class="field">
            <label for="room-code-input">Room code</label>
            <input id="room-code-input" name="code" type="text" maxlength="6"
              placeholder="e.g. aB3kZ9" autocomplete="off"
              style="letter-spacing:0.15em;font-size:1.3rem;" required>
          </div>
          <button class="btn btn--ghost" type="submit" id="btn-join">
            ${icon("arrow-right")} Join room
          </button>
        </form>
        <div id="join-result" hidden></div>
      </section>
    </div>

    <section class="card room-info-card" style="margin-top: var(--sp-5)">
      <h2 class="card__title">${icon("info")} How it works</h2>
      <ol class="how-steps">
        <li>${icon("plus-circle")} <span><strong>Create a room</strong> — enter your name and tap Create to get a unique 6-character code.</span></li>
        <li>${icon("share-2")}    <span><strong>Share the code</strong> — send it to your partner via WhatsApp, text, or just show them the screen.</span></li>
        <li>${icon("log-in")}     <span><strong>They join</strong> — your partner enters their name and the code on their own device.</span></li>
        <li>${icon("zap")}        <span><strong>You're connected</strong> — Discover, Play and Our List all unlock and sync between your two phones.</span></li>
      </ol>
    </section>`;

  refreshIcons();

  // ── Create room ──
  const createForm   = $("#create-form", root);
  const createResult = $("#create-result", root);

  createForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const myName = createForm.elements.myName.value.trim();
    if (!myName) { toast("Enter your name first"); return; }

    const btn = createForm.querySelector("button");
    btn.disabled = true;
    btn.innerHTML = `${icon("loader")} Creating…`;
    refreshIcons();

    try {
      const code = await createRoom(myName);
      // createRoom now saves session; also save name as Player A
      update("profile", (p) => { p.nameA = myName; p.configured = true; });

      createResult.hidden = false;
      createResult.innerHTML = `
        <div style="margin-top: var(--sp-4)">
          <p class="eyebrow" style="margin-bottom: var(--sp-2)">Your room code</p>
          <div class="room-code" id="display-code">${escapeHtml(code)}</div>
          <p class="muted small" style="margin-top: var(--sp-3)">
            Share this exact code with your partner. It is case-sensitive.
          </p>
          <div id="room-status" class="notice notice--inline" style="margin-top: var(--sp-3)">
            ${icon("loader")} Waiting for your partner to join…
          </div>
        </div>`;
      refreshIcons();
    } catch (err) {
      createResult.hidden = false;
      const isConfig = err.message === "NOT_CONFIGURED";
      createResult.innerHTML = `
        <div class="notice notice--error" style="margin-top:var(--sp-3)">
          ${icon("triangle-alert")} ${isConfig
            ? "The app is not connected to a server yet. Add your Supabase credentials to room.js."
            : escapeHtml(err.message)}
        </div>`;
      btn.disabled = false;
      btn.innerHTML = `${icon("wifi")} Create room`;
      refreshIcons();
    }
  });

  // ── Join room ──
  const joinForm   = $("#join-form", root);
  const joinResult = $("#join-result", root);

  joinForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const myName = joinForm.elements.myName.value.trim();
    const code   = joinForm.elements.code.value.trim();
    if (!myName) { toast("Enter your name first"); return; }
    if (code.length !== 6) { toast("Enter all 6 characters of the room code"); return; }

    const btn = joinForm.querySelector("button");
    btn.disabled = true;
    btn.innerHTML = `${icon("loader")} Joining…`;
    refreshIcons();

    // Show connecting state immediately
    joinResult.hidden = false;
    joinResult.innerHTML = `
      <div class="notice notice--inline" style="margin-top:var(--sp-3)">
        ${icon("loader")} Connecting to room…
      </div>`;
    refreshIcons();

    try {
      await joinRoom(code, myName);
      // Save name as guest (Player B)
      update("profile", (p) => { p.nameB = myName; p.configured = true; });

      joinResult.innerHTML = `
        <div class="notice notice--success" style="margin-top:var(--sp-3)">
          ${icon("check")} Connected to room <strong>${escapeHtml(code)}</strong>! 🎉<br>
          <small style="display:block;margin-top:4px">Head to <a href="discover.html">Discover</a>, <a href="play.html">Play</a> or <a href="our-list.html">Our List</a>.</small>
        </div>`;
      refreshIcons();
    } catch (err) {
      const isConfig = err.message === "NOT_CONFIGURED";
      joinResult.innerHTML = `
        <div class="notice notice--error" style="margin-top:var(--sp-3)">
          ${icon("triangle-alert")} ${isConfig
            ? "The app is not connected to a server yet. Add your Supabase credentials to room.js."
            : escapeHtml(err.message)}
        </div>`;
      btn.disabled = false;
      btn.innerHTML = `${icon("arrow-right")} Join room`;
      refreshIcons();
    }
  });

  // ── Live room events ──
  onRoomEvent((event, payload) => {
    if (event === "guest_joined") {
      // Host: partner joined — set their name as B, mark session active
      const partnerName = payload.name;
      update("profile", (p) => { p.nameB = partnerName; });
      setRoomSession({ code: _roomCode, role: "host",
        myName: get("profile").nameA, partnerName });

      const statusEl = $("#room-status", root);
      if (statusEl) {
        statusEl.className = "notice notice--success";
        statusEl.innerHTML = `
          ${icon("check")} <strong>${escapeHtml(partnerName)}</strong> joined! You're connected. 🎉
          <br><small style="display:block;margin-top:4px">Head to Discover, Play or Our List to get started.</small>`;
        refreshIcons();
      }
      toast(`${partnerName} joined the room! 🎉`);
    }

    if (event === "room_ready" && payload.role === "guest") {
      // Guest: successfully subscribed — mark session active
      setRoomSession({ code: _roomCode, role: "guest",
        myName: get("profile").nameB, partnerName: get("profile").nameA || "Partner" });

      const jResult = $("#join-result", root);
      if (jResult) {
        jResult.hidden = false;
        jResult.innerHTML = `
          <div class="notice notice--success" style="margin-top:var(--sp-3)">
            ${icon("check")} Connected! Head to <a href="discover.html">Discover</a>,
            <a href="play.html">Play</a> or <a href="our-list.html">Our List</a>.
          </div>`;
        refreshIcons();
      }
    }

    if (event === "host_seen") {
      // Guest sees host's presence — update partner name
      update("profile", (p) => { p.nameA = payload.name; });
    }

    if (event === "guest_left" || event === "host_left") {
      toast("Your partner left the room.");
    }

    if (event === "room_error") {
      toast(`Connection error: ${payload.message}`);
    }
  });
}
