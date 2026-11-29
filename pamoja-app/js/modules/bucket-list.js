/**
 * Our List — the shared bucket list.
 *
 * Logic (exported, DOM-free):
 *   addToList(activityId, source)  → "added" | "restored" | "exists" | "invalid"
 *   setStatus(activityId, status)  → planned | completed | removed
 *   deleteFromList(activityId)     → permanent delete
 *   listSummary()                  → { saved, planned, completed, removed }
 *   getItems(filter)               → items joined with their activity data
 *   getUnlistedMatches()           → mutual matches not yet on the list
 *
 * Only activity IDs are stored in localStorage; titles, budgets etc. are
 * looked up from the dataset when rendering (no duplicated data).
 */
import { get, update } from "./state.js";
import { getActivityById, BUDGET_LABELS } from "../data/activities.js";
import { $, escapeHtml, formatDate } from "../utils/helpers.js";
import { refreshIcons, toast, confirmDialog, icon, toneOf } from "../utils/ui.js";
import { routeUrl } from "../utils/navigation.js";
import { roomGate } from "../utils/roomGate.js";

export const STATUSES = { planned: "Planned", completed: "Completed", removed: "Removed" };
export const SOURCE_LABELS = { match: "Mutual match", saved: "Saved by you", surprise: "Surprise Us" };

export const findItem = (activityId) => get("list").find((item) => item.activityId === activityId) ?? null;

export function addToList(activityId, source = "saved") {
  if (!getActivityById(activityId)) return "invalid";
  const now = new Date().toISOString();
  const existing = findItem(activityId);
  if (existing) {
    if (existing.status !== "removed") return "exists";
    update("list", (list) => {
      const item = list.find((entry) => entry.activityId === activityId);
      item.status = "planned";
      item.updatedAt = now;
    });
    return "restored";
  }
  update("list", (list) => {
    list.unshift({ activityId, status: "planned", source, addedAt: now, updatedAt: now, completedAt: null });
  });
  return "added";
}

export function setStatus(activityId, status) {
  if (!(status in STATUSES) || !findItem(activityId)) return false;
  const now = new Date().toISOString();
  update("list", (list) => {
    const item = list.find((entry) => entry.activityId === activityId);
    item.status = status;
    item.updatedAt = now;
    item.completedAt = status === "completed" ? now : null;
  });
  return true;
}

export function deleteFromList(activityId) {
  update("list", (list) => list.filter((item) => item.activityId !== activityId));
}

export function listSummary() {
  const counts = { planned: 0, completed: 0, removed: 0 };
  for (const item of get("list")) if (item.status in counts && getActivityById(item.activityId)) counts[item.status] += 1;
  return { saved: counts.planned + counts.completed, ...counts };
}

/** filter: "all" (planned + completed) | "planned" | "completed" | "removed". Newest first. */
export function getItems(filter = "all") {
  return get("list")
    .map((item) => ({ ...item, activity: getActivityById(item.activityId) }))
    .filter((item) => item.activity)
    .filter((item) => (filter === "all" ? item.status !== "removed" : item.status === filter))
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

export function getUnlistedMatches() {
  return get("matches")
    .filter((match) => !findItem(match.activityId))
    .map((match) => ({ ...match, activity: getActivityById(match.activityId) }))
    .filter((match) => match.activity);
}

// ───────────── UI ─────────────
const TABS = [
  ["all", "All"],
  ["planned", "Planned"],
  ["completed", "Completed"],
  ["removed", "Removed"],
];

export function initOurList() {
  const root = $("#list-root");

  // Show gate if no room is active
  if (roomGate(root, {
    title: "Our List",
    description: "Your shared plans and memories",
    iconName: "list-checks",
    bullets: [
      "Activities you both liked in Discover become matches here.",
      "Plan what to do next — mark things as planned or completed.",
      "Save anything from Discover directly to this list.",
    ],
  })) return;

  let filter = "all";

  root.innerHTML = `
    <section class="page-head">
      <p class="eyebrow">Our List</p>
      <h1>Things we want to do</h1>
      <p class="lede">Matches, saves and surprises land here. Tick them off as you make memories.</p>
    </section>
    <div class="stat-row" id="list-stats"></div>
    <section id="waiting" class="card waiting-card" hidden></section>
    <div class="tabs tabs--pill" role="group" aria-label="Filter list by status" id="list-tabs"></div>
    <ul class="list" id="list-items" aria-live="polite"></ul>`;

  const statsEl = $("#list-stats", root);
  const waitingEl = $("#waiting", root);
  const tabsEl = $("#list-tabs", root);
  const itemsEl = $("#list-items", root);

  function render() {
    const summary = listSummary();
    statsEl.innerHTML = [
      ["Total saved", summary.saved, "bookmark"],
      ["Planned", summary.planned, "calendar-clock"],
      ["Completed", summary.completed, "circle-check"],
    ]
      .map(([label, value, name]) => `<div class="stat">${icon(name)}<span class="stat__value">${value}</span><span class="stat__label">${label}</span></div>`)
      .join("");

    const waiting = getUnlistedMatches();
    waitingEl.hidden = waiting.length === 0;
    waitingEl.innerHTML = waiting.length
      ? `<h2 class="card__title">Matches waiting for you</h2>
         <p class="muted">You both liked these — add them when you're ready.</p>
         <ul class="waiting-list">${waiting
           .map(
             (m) => `<li><span>${escapeHtml(m.activity.title)}</span>
               <button class="btn btn--primary btn--sm" data-action="add-match" data-id="${m.activityId}">Add to list</button></li>`,
           )
           .join("")}</ul>`
      : "";

    tabsEl.innerHTML = TABS.map(([id, label]) => {
      const count = id === "all" ? summary.saved : summary[id];
      return `<button type="button" class="chip" data-filter="${id}" aria-pressed="${filter === id}">${label} <span class="chip__count">${count}</span></button>`;
    }).join("");

    const items = getItems(filter);
    if (items.length === 0) {
      itemsEl.innerHTML = `<li class="empty-state">
        ${icon("sparkles", "empty-state__icon")}
        <h2>${filter === "all" ? "Nothing here yet" : `No ${filter} activities`}</h2>
        <p>${filter === "all" ? "Swipe through activities, or let Surprise Us pick one." : "Move activities between statuses to see them here."}</p>
        <div class="btn-row btn-row--center">
          <a class="btn btn--primary" href="${routeUrl("discover")}">Discover</a>
          <a class="btn btn--ghost" href="${routeUrl("surprise")}">Surprise Us</a>
        </div></li>`;
    } else {
      itemsEl.innerHTML = items.map(itemHtml).join("");
    }
    refreshIcons();
  }

  function itemHtml(item) {
    const { activity: a, status } = item;
    const actions = [];
    if (status === "planned") actions.push(["complete", "circle-check", "Mark completed", "btn--primary"]);
    if (status !== "planned") actions.push(["plan", "undo-2", status === "removed" ? "Restore" : "Move to planned", "btn--ghost"]);
    if (status !== "removed") actions.push(["remove", "archive", "Remove", "btn--ghost"]);
    actions.push(["delete", "trash-2", "Delete", "btn--ghost btn--danger-text"]);
    const when = status === "completed" && item.completedAt ? `Completed ${formatDate(item.completedAt)}` : `Added ${formatDate(item.addedAt)}`;
    return `<li class="list-item status-${status}">
      <div class="list-item__icon tone-${toneOf(a)}" aria-hidden="true">${icon(a.icon)}</div>
      <div class="list-item__main">
        <h3>${escapeHtml(a.title)}</h3>
        <p class="list-item__meta">${escapeHtml(a.category)} · ${BUDGET_LABELS[a.budget]} · ${when} · ${SOURCE_LABELS[item.source] ?? "Saved"}</p>
      </div>
      <span class="status-pill status-pill--${status}">${STATUSES[status]}</span>
      <div class="list-item__actions">${actions
        .map(([action, name, label, cls]) => `<button type="button" class="btn btn--sm ${cls}" data-action="${action}" data-id="${item.activityId}">${icon(name)}<span>${label}</span></button>`)
        .join("")}</div>
    </li>`;
  }

  tabsEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    filter = button.dataset.filter;
    render();
    $(`[data-filter="${filter}"]`, tabsEl)?.focus();
  });

  root.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    const title = getActivityById(id)?.title ?? "this activity";
    if (action === "add-match") {
      addToList(id, "match");
      toast(`Added “${title}” to Our List`);
    } else if (action === "complete") {
      setStatus(id, "completed");
      toast("Marked as completed — nice one!");
    } else if (action === "plan") {
      setStatus(id, "planned");
      toast("Moved to planned");
    } else if (action === "remove") {
      setStatus(id, "removed");
      toast("Moved to Removed");
    } else if (action === "delete") {
      const ok = await confirmDialog({
        title: "Delete this activity?",
        message: `“${title}” will be removed from your list permanently.`,
        confirmLabel: "Delete",
        danger: true,
      });
      if (!ok) return;
      deleteFromList(id);
      toast("Deleted");
    }
    render();
  });

  render();
}
