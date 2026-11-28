/**
 * Daily Duo Challenge.
 *
 * One challenge per calendar day, remembered in localStorage together with
 * its completion state. There are deliberately NO streaks and no claims that
 * the other person did anything — this is a local, single-device feature.
 *
 * Logic: ensureTodayChallenge, refreshChallenge, toggleCompleted, toggleSaved,
 *        getSavedChallenges
 * UI:    renderDailyCard(container)  (used by the Home dashboard)
 */
import { get, update } from "./state.js";
import { CHALLENGES, CHALLENGE_TYPES, getChallengeById } from "../data/challenges.js";
import { pickRandom, todayKey, escapeHtml } from "../utils/helpers.js";
import { icon, refreshIcons, toast } from "../utils/ui.js";

const pickDifferent = (currentId) => pickRandom(CHALLENGES.filter((c) => c.id !== currentId));

/** Return today's challenge state, choosing a new challenge when the day changed. */
export function ensureTodayChallenge(today = todayKey()) {
  const daily = get("daily");
  if (daily.date === today && getChallengeById(daily.challengeId)) return daily;
  return update("daily", (d) => {
    d.challengeId = pickDifferent(d.challengeId).id;
    d.date = today;
    d.completed = false;
  });
}

/** Swap to another random challenge (completion resets because it is a new one). */
export function refreshChallenge() {
  ensureTodayChallenge();
  return update("daily", (d) => {
    d.challengeId = pickDifferent(d.challengeId).id;
    d.completed = false;
  });
}

export function toggleCompleted() {
  ensureTodayChallenge();
  return update("daily", (d) => {
    d.completed = !d.completed;
  }).completed;
}

/** Save or unsave a challenge; returns true when it is now saved. */
export function toggleSaved(challengeId) {
  let saved = false;
  update("daily", (d) => {
    const index = d.saved.indexOf(challengeId);
    if (index >= 0) d.saved.splice(index, 1);
    else {
      d.saved.push(challengeId);
      saved = true;
    }
  });
  return saved;
}

export const getSavedChallenges = () => get("daily").saved.map(getChallengeById).filter(Boolean);

// ───────────── UI ─────────────
export function renderDailyCard(container) {
  const daily = ensureTodayChallenge();
  const challenge = getChallengeById(daily.challengeId);
  const type = CHALLENGE_TYPES[challenge.type];
  const isSaved = daily.saved.includes(challenge.id);
  const savedList = getSavedChallenges();
  const dateLabel = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });

  container.innerHTML = `
    <section class="card daily-card ${daily.completed ? "is-done" : ""}" aria-labelledby="daily-title">
      <div class="daily-card__head">
        <h2 class="eyebrow" id="daily-title">Daily Duo Challenge</h2>
        <span class="pill">${escapeHtml(dateLabel)}</span>
      </div>
      <p class="daily-card__text"><span class="daily-card__type" aria-hidden="true">${icon(type.icon)}</span>${escapeHtml(challenge.text)}</p>
      <p class="muted small">Saved on this device only — no streaks, and nothing is sent to anyone.</p>
      <div class="btn-row">
        <button type="button" class="btn ${daily.completed ? "btn--ghost" : "btn--primary"}" data-daily="complete" aria-pressed="${daily.completed}">
          ${icon(daily.completed ? "circle-check" : "circle")}<span>${daily.completed ? "Completed — undo" : "Mark as completed"}</span></button>
        <button type="button" class="btn btn--ghost" data-daily="refresh">${icon("refresh-cw")}<span>New challenge</span></button>
        <button type="button" class="btn btn--ghost" data-daily="save" aria-pressed="${isSaved}">
          ${icon("bookmark")}<span>${isSaved ? "Saved" : "Save"}</span></button>
      </div>
      <details class="saved-challenges">
        <summary>Saved challenges <span class="chip__count">${savedList.length}</span></summary>
        ${
          savedList.length
            ? `<ul class="saved-list">${savedList
                .map((c) => `<li><span>${escapeHtml(c.text)}</span>
                  <button type="button" class="btn btn--ghost btn--sm" data-daily="unsave" data-id="${c.id}" aria-label="Remove saved challenge: ${escapeHtml(c.text)}">${icon("x")}</button></li>`)
                .join("")}</ul>`
            : '<p class="muted small">Nothing saved yet. Tap Save on a challenge you like.</p>'
        }
      </details>
    </section>`;

  container.onclick = (event) => {
    const button = event.target.closest("[data-daily]");
    if (!button) return;
    const open = container.querySelector("details")?.open;
    const action = button.dataset.daily;
    if (action === "complete") toast(toggleCompleted() ? "Challenge completed 🎉" : "Marked as not done");
    else if (action === "refresh") {
      refreshChallenge();
      toast("Here’s a fresh challenge");
    } else if (action === "save") toast(toggleSaved(challenge.id) ? "Challenge saved" : "Removed from saved");
    else if (action === "unsave") toggleSaved(button.dataset.id);
    container.onclick = null;
    renderDailyCard(container);
    if (open) container.querySelector("details").open = true;
    container.querySelector(`[data-daily="${action === "unsave" ? "save" : action}"]`)?.focus();
    refreshIcons();
  };
  refreshIcons();
}
