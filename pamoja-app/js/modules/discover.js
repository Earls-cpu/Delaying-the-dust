/**
 * Discover — swipe through activities and find mutual matches.
 *
 * Swipe through activities. A and B take turns. A mutual match is created
 * when both have liked the same activity.
 *
 * Logic (exported, DOM-free):
 *   buildDeck(pool, filters, swipes, participant) → activities still to swipe
 *   registerSwipe(activityId, participant, decision) → { matched }
 *   clearSwipes(which)  → "A" | "B" | "all"
 */
import { ACTIVITIES, getActivityById } from "../data/activities.js";
import { get, set, update, getNames, otherParticipant } from "./state.js";
import { applyFilters, countActiveFilters, DEFAULT_FILTERS, renderFilterGroups, syncFilterGroups } from "./filters.js";
import { addToList, findItem } from "./bucket-list.js";
import { $, escapeHtml, shuffle, clamp } from "../utils/helpers.js";
import { activityVisual, activityChips, openModal, toast, refreshIcons, icon, setMood } from "../utils/ui.js";
import { routeUrl } from "../utils/navigation.js";
import { roomGate } from "../utils/roomGate.js";
import { getRoomSession } from "./state.js";
import { onRoomEvent, broadcast } from "./room.js";

// ───────────── Logic ─────────────
export function buildDeck(pool, filters, swipes, participant) {
  const seen = swipes?.[participant] ?? {};
  return applyFilters(pool, filters).filter((activity) => !(activity.id in seen));
}

export function registerSwipe(activityId, participant, decision) {
  if (!activityId || (participant !== "A" && participant !== "B") || (decision !== "like" && decision !== "pass")) {
    return { matched: false };
  }

  update("swipes", (swipes) => {
    swipes.A ??= {};
    swipes.B ??= {};
    swipes[participant][activityId] = decision;
  });
  if (decision !== "like") return { matched: false };

  const swipes = get("swipes");
  const alreadyMatched = get("matches").some((match) => match.activityId === activityId);
  if (swipes[otherParticipant(participant)][activityId] === "like" && !alreadyMatched) {
    update("matches", (matches) => {
      matches.push({ activityId, matchedAt: new Date().toISOString() });
    });
    return { matched: true };
  }
  return { matched: false };
}

export function clearSwipes(which) {
  if (which === "all") {
    set("swipes", { A: {}, B: {} });
    set("matches", []);
  } else {
    update("swipes", (swipes) => {
      swipes[which] = {};
    });
  }
}

const likedCount = (participant) => Object.values(get("swipes")[participant]).filter((v) => v === "like").length;

// ───────────── UI ─────────────
const SWIPE_THRESHOLD = 110;

export function initDiscover() {
  const root = $("#discover-root");

  // Show gate if no room is active
  if (roomGate(root, {
    title: "Discover",
    description: "Find something to do together",
    iconName: "compass",
    bullets: [
      "Swipe through activity ideas on your own phone.",
      "When you both like the same thing, it's a match.",
      "Matches go straight into Our List.",
    ],
  })) return;

  const session = getRoomSession();
  // On this device: "A" is me, "B" is my partner
  const myParticipant = session?.role === "host" ? "A" : "B";
  set("activeParticipant", myParticipant);

  const pool = shuffle(ACTIVITIES); // new random order each visit; swipes themselves persist
  let busy = false;

  root.innerHTML = `
    <section class="page-head">
      <p class="eyebrow">Discover</p>
      <h1>Find something to do together</h1>
      <p class="lede">Like what sounds fun. When you both like the same thing, it’s a match.</p>
    </section>



    <details class="filters-panel" id="filters-panel">
      <summary>${icon("sliders-horizontal")}<span>Filters</span><span class="badge" id="filter-badge" hidden></span></summary>
      <div id="filter-groups"></div>
      <button type="button" class="btn btn--ghost btn--sm" id="reset-filters">${icon("rotate-ccw")}<span>Reset filters</span></button>
    </details>

    <section class="deck-section" aria-label="Activity deck">
      <p class="deck-counter" id="deck-counter" aria-live="polite"></p>
      <div class="deck" id="deck"></div>
      <div class="deck-actions">
        <button type="button" class="round-btn round-btn--pass" id="btn-pass" aria-label="Pass">${icon("x")}</button>
        <button type="button" class="round-btn round-btn--save" id="btn-save" aria-label="Save to Our List without matching">${icon("bookmark-plus")}</button>
        <button type="button" class="round-btn round-btn--like" id="btn-like" aria-label="Like">${icon("heart")}</button>
      </div>
      <p class="hint">Tip: drag the card, or use the ← and → arrow keys.</p>
    </section>
`;

  const deckEl = $("#deck", root);
  const filterGroupsEl = $("#filter-groups", root);
  const panel = $("#filters-panel", root);
  if (window.matchMedia?.("(min-width: 900px)").matches) panel.open = true;

  renderFilterGroups(filterGroupsEl, {
    filters: get("filters"),
    onChange: (group, value) => {
      update("filters", (f) => {
        f[group] = value;
      });
      syncFilterGroups(filterGroupsEl, get("filters"));
      render();
    },
  });

  const currentDeck = () => buildDeck(pool, get("filters"), get("swipes"), get("activeParticipant"));

  function cardHtml(activity, peek = false) {
    return `<article class="activity-card${peek ? " activity-card--peek" : ""}" ${peek ? 'aria-hidden="true"' : `data-id="${activity.id}" tabindex="0" aria-label="${escapeHtml(activity.title)}. ${escapeHtml(activity.description)}"`}>
      ${peek ? "" : '<span class="stamp stamp--like" aria-hidden="true">LIKE</span><span class="stamp stamp--pass" aria-hidden="true">PASS</span>'}
      ${activityVisual(activity)}
      <div class="activity-card__body">
        <p class="eyebrow">${escapeHtml(activity.category)}</p>
        <h2>${escapeHtml(activity.title)}</h2>
        <p>${escapeHtml(activity.description)}</p>
        ${activityChips(activity)}
      </div>
    </article>`;
  }

  function render() {
    const deck = currentDeck();

    const filterCount = countActiveFilters(get("filters"));
    const badge = $("#filter-badge", root);
    badge.hidden = filterCount === 0;
    badge.textContent = filterCount;

    const names = getNames();
    $("#deck-counter", root).textContent = deck.length
      ? `${deck.length} ${deck.length === 1 ? "activity" : "activities"} left — swiping as ${escapeHtml(names[myParticipant])}`
      : "";

    if (deck.length === 0) {
      const anyFilters = filterCount > 0;
      deckEl.innerHTML = `<div class="empty-state deck-empty">
        ${icon("party-popper", "empty-state__icon")}
        <h2>${anyFilters ? "No activities match these filters" : "You’ve seen them all!"}</h2>
        <p>${anyFilters ? "Try loosening a filter to see more ideas." : "Start a fresh round or check your matches."}</p>
        <div class="btn-row btn-row--center">
          ${anyFilters ? "<button type=\"button\" class=\"btn btn--primary\" data-empty=\"reset\">Reset filters</button>" : ""}
          <button type="button" class="btn btn--ghost" data-empty="restart">Restart deck</button>
          <a class="btn btn--ghost" href="${routeUrl("our-list")}">Open Our List</a>
        </div></div>`;
    } else {
      deckEl.innerHTML = (deck[1] ? cardHtml(deck[1], true) : "") + cardHtml(deck[0]);
      attachDrag($(".activity-card:not(.activity-card--peek)", deckEl));
    }
    ["pass", "save", "like"].forEach((id) => {
      $(`#btn-${id}`, root).disabled = deck.length === 0;
    });
    refreshIcons();
  }

  // ── Decisions ──
  function decide(decision) {
    const card = $(".activity-card:not(.activity-card--peek)", deckEl);
    if (busy || !card) return;
    busy = true;
    const id = card.dataset.id;
    card.classList.add(decision === "like" ? "fly-like" : "fly-pass");
    setTimeout(() => {
      const { matched } = registerSwipe(id, myParticipant, decision);
      // Broadcast swipe to partner's device
      broadcast("swipe", { activityId: id, participant: myParticipant, decision });
      busy = false;
      render();
      if (matched) showMatch(getActivityById(id));
    }, 260);
  }

  function saveForLater() {
    const card = $(".activity-card:not(.activity-card--peek)", deckEl);
    if (busy || !card) return;
    const activity = getActivityById(card.dataset.id);
    const result = addToList(activity.id, "saved");
    toast(result === "exists" ? "Already in Our List" : `Saved “${activity.title}” to Our List`);
  }

  function showMatch(activity) {
    const names = getNames();
    const inList = !!findItem(activity.id);
    setMood("connected");
    openModal({
      title: "It’s a match!",
      tone: "modal--celebrate",
      content: `${activityVisual(activity, "activity-visual--small")}
        <p class="match__names">${escapeHtml(names.A)} + ${escapeHtml(names.B)}</p>
        <h3 class="match__title">${escapeHtml(activity.title)}</h3>
        <p>${escapeHtml(activity.description)}</p>`,
      actions: [
        ...(inList
          ? []
          : [{
            label: "Add to Our List",
            variant: "primary",
            onClick: () => {
              addToList(activity.id, "match");
              toast("Added to Our List");
            },
          }]),
        { label: "Discover more", variant: "ghost" },
      ],
      onClose: () => setMood("curious"),
    });
  }

  // ── Drag / swipe gesture (pointer events: mouse + touch + pen) ──
  function attachDrag(card) {
    let startX = 0;
    let dx = 0;
    let dragging = false;
    card.addEventListener("pointerdown", (event) => {
      if (busy) return;
      dragging = true;
      startX = event.clientX;
      card.setPointerCapture?.(event.pointerId);
      card.classList.add("is-dragging");
    });
    card.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      dx = event.clientX - startX;
      card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
      card.style.setProperty("--like", clamp(dx / SWIPE_THRESHOLD, 0, 1));
      card.style.setProperty("--pass", clamp(-dx / SWIPE_THRESHOLD, 0, 1));
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      card.classList.remove("is-dragging");
      if (Math.abs(dx) > SWIPE_THRESHOLD) {
        decide(dx > 0 ? "like" : "pass"); // the fly-out class takes over from the inline drag transform
      } else {
        card.style.transform = "";
        card.style.setProperty("--like", 0);
        card.style.setProperty("--pass", 0);
      }
      dx = 0;
    };
    card.addEventListener("pointerup", end);
    card.addEventListener("pointercancel", end);
  }

  // ── Listen for partner’s swipes via Supabase broadcast ──
  onRoomEvent((event, payload) => {
    if (event === "sync" && payload.type === "swipe") {
      const { activityId, participant, decision } = payload.data;
      // Only apply if it’s the other participant (partner’s device)
      if (participant !== myParticipant) {
        const { matched } = registerSwipe(activityId, participant, decision);
        render();
        if (matched) showMatch(getActivityById(activityId));
      }
    }
  });

  // ── Wiring ──
  $("#btn-like", root).addEventListener("click", () => decide("like"));
  $("#btn-pass", root).addEventListener("click", () => decide("pass"));
  $("#btn-save", root).addEventListener("click", saveForLater);

  $("#reset-filters", root).addEventListener("click", () => {
    set("filters", { ...DEFAULT_FILTERS });
    syncFilterGroups(filterGroupsEl, get("filters"));
    render();
    toast("Filters reset");
  });

  deckEl.addEventListener("click", (event) => {
    const action = event.target.closest("[data-empty]")?.dataset.empty;
    if (action === "reset") $("#reset-filters", root).click();
    if (action === "restart") {
      clearSwipes(myParticipant);
      render();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (document.body.classList.contains("has-modal")) return;
    if (event.target.closest?.("input, textarea, select")) return;
    if (event.key === "ArrowRight") decide("like");
    if (event.key === "ArrowLeft") decide("pass");
  });

  render();
}
