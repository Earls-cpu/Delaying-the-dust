/**
 * Surprise Us — random activity generator + spinning wheel.
 *
 * Logic (exported, DOM-free, unit-tested):
 *   getEligible(prefs)            → activities matching the preferences
 *   pickSurprise(prefs, excludeId)→ one random eligible activity
 *   buildWheelOptions(eligible)   → up to 8 random options for the wheel
 *   spinWheel(options)            → { winnerIndex, winner }  (genuinely random)
 *   rotationToLand(...)           → the angle that makes the wheel stop on the winner
 *
 * The winner is chosen FIRST with an unbiased random number; the animation
 * is then rotated to land exactly on that winner. The wheel is not decorative.
 */
import { ACTIVITIES, getActivityById, BUDGET_LABELS } from "../data/activities.js";
import { get, update } from "./state.js";
import { applyFilters, DEFAULT_FILTERS, renderFilterGroups, syncFilterGroups } from "./filters.js";
import { addToList, findItem } from "./bucket-list.js";
import { $, escapeHtml, pickRandom, randomInt, sample } from "../utils/helpers.js";
import { activityVisual, activityChips, refreshIcons, toast, icon } from "../utils/ui.js";

// ───────────── Logic ─────────────
export const getEligible = (prefs) => applyFilters(ACTIVITIES, { ...DEFAULT_FILTERS, ...prefs, stage: "all" });

export function pickSurprise(prefs, excludeId = null) {
  const eligible = getEligible(prefs);
  const pool = excludeId && eligible.length > 1 ? eligible.filter((a) => a.id !== excludeId) : eligible;
  return pickRandom(pool);
}

export const buildWheelOptions = (eligible, max = 8) => sample(eligible, max);

export function spinWheel(options) {
  const winnerIndex = randomInt(options.length);
  return { winnerIndex, winner: options[winnerIndex] };
}

/**
 * Wheel geometry: segment i covers [i·seg, (i+1)·seg] degrees clockwise from
 * the top, and the pointer is fixed at the top (0°). Rotating the wheel by R
 * moves a point at angle θ to θ+R, so to put the segment centre under the
 * pointer we need R ≡ −centre (mod 360). `jitter` ∈ [−0.3, 0.3] moves the
 * stop point within the segment so it doesn't always land dead centre.
 */
export function rotationToLand(currentRotation, winnerIndex, count, jitter = 0, extraSpins = 5) {
  const seg = 360 / count;
  const centre = winnerIndex * seg + seg / 2 + jitter * seg;
  const target = (((360 - centre) % 360) + 360) % 360;
  const current = ((currentRotation % 360) + 360) % 360;
  const delta = (((target - current) % 360) + 360) % 360;
  return currentRotation + extraSpins * 360 + delta;
}

const polar = (cx, cy, r, deg) => {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.sin(rad), cy - r * Math.cos(rad)];
};

export function wheelSegmentPath(cx, cy, r, startDeg, endDeg) {
  const [x0, y0] = polar(cx, cy, r, startDeg);
  const [x1, y1] = polar(cx, cy, r, endDeg);
  return `M${cx} ${cy} L${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${endDeg - startDeg > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

// ───────────── UI ─────────────
export function initSurprise() {
  const root = $("#surprise-root");
  let wheelOptions = [];
  let wheelRotation = 0;
  let spinning = false;
  let lastMethod = "button";
  let currentId = get("surprise").lastId;

  root.innerHTML = `
    <section class="page-head">
      <p class="eyebrow">Surprise Us</p>
      <h1>Can’t decide? Let chance pick.</h1>
      <p class="lede">Choose your vibe, then press the button or spin the wheel.</p>
    </section>

    <div class="surprise-layout">
      <section class="card prefs-card" id="prefs" aria-labelledby="prefs-title" tabindex="-1">
        <h2 class="card__title" id="prefs-title">Your preferences</h2>
        <div id="pref-groups"></div>
        <p class="muted small" id="eligible-count" aria-live="polite"></p>
        <div class="btn-row">
          <button type="button" class="btn btn--primary" id="btn-surprise">${icon("sparkles")}<span>Surprise Us</span></button>
          <button type="button" class="btn btn--ghost" id="btn-spin">${icon("rotate-cw")}<span>Spin the wheel</span></button>
        </div>
      </section>

      <section class="card wheel-card" aria-label="Spinning wheel">
        <div class="wheel" id="wheel">
          <div class="wheel__pointer" aria-hidden="true"></div>
          <svg class="wheel__svg" id="wheel-svg" viewBox="0 0 300 300" role="img" aria-label="Wheel of activity options"></svg>
          <button type="button" class="wheel__hub" id="wheel-hub" aria-label="Spin the wheel">SPIN</button>
        </div>
      </section>
    </div>

    <section class="card result-card" id="result" aria-live="polite" tabindex="-1" hidden></section>`;

  const groupsEl = $("#pref-groups", root);
  const resultEl = $("#result", root);
  const svgEl = $("#wheel-svg", root);
  const hubEl = $("#wheel-hub", root);

  renderFilterGroups(groupsEl, {
    filters: get("surprise").prefs,
    groups: ["mode", "budget", "energy"],
    onChange: (group, value) => {
      update("surprise", (s) => {
        s.prefs[group] = value;
      });
      syncFilterGroups(groupsEl, get("surprise").prefs);
      refreshEligibility();
      drawWheel();
    },
  });

  function refreshEligibility() {
    const count = getEligible(get("surprise").prefs).length;
    $("#eligible-count", root).textContent = count
      ? `${count} ${count === 1 ? "activity matches" : "activities match"} your preferences.`
      : "Nothing matches that combination — try loosening a preference.";
    ["#btn-surprise", "#btn-spin", "#wheel-hub"].forEach((sel) => {
      $(sel, root).disabled = count === 0 || spinning;
    });
  }

  function drawWheel() {
    wheelOptions = buildWheelOptions(getEligible(get("surprise").prefs));
    wheelRotation = 0;
    svgEl.style.transition = "none";
    svgEl.style.transform = "rotate(0deg)";
    const n = wheelOptions.length;
    if (n < 2) {
      svgEl.innerHTML = `<circle cx="150" cy="150" r="140" class="seg seg-0"/><text x="150" y="155" text-anchor="middle" class="seg-label">${n ? "Only one match" : "No matches"}</text>`;
      return;
    }
    const seg = 360 / n;
    svgEl.innerHTML = wheelOptions
      .map((activity, i) => {
        const centre = i * seg + seg / 2;
        return `<g><path d="${wheelSegmentPath(150, 150, 146, i * seg, (i + 1) * seg)}" class="seg seg-${i % 4}"/>
          <text x="${150 + 128}" y="154" text-anchor="end" class="seg-label" transform="rotate(${(centre - 90).toFixed(1)} 150 150)">${escapeHtml(truncate(activity.title, 13))}</text></g>`;
      })
      .join("");
  }

  function showResult(activity, method) {
    currentId = activity.id;
    lastMethod = method;
    update("surprise", (s) => {
      s.lastId = activity.id;
    });
    const saved = !!findItem(activity.id) && findItem(activity.id).status !== "removed";
    resultEl.hidden = false;
    resultEl.innerHTML = `
      <div class="result-card__layout">
        ${activityVisual(activity, "activity-visual--small")}
        <div>
          <p class="eyebrow">Your surprise</p>
          <h2>${escapeHtml(activity.title)}</h2>
          <p>${escapeHtml(activity.description)}</p>
          ${activityChips(activity, { stage: false })}
          <p class="twist">${icon("flame")}<span><strong>Bonus challenge:</strong> ${escapeHtml(activity.twist)}</span></p>
          <p class="muted small">Estimated budget: ${BUDGET_LABELS[activity.budget]} · Suggested time: ${escapeHtml(activity.duration)}</p>
        </div>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn--primary" data-result="save" ${saved ? "disabled" : ""}>${icon(saved ? "check" : "bookmark-plus")}<span>${saved ? "In Our List" : "Save to Our List"}</span></button>
        <button type="button" class="btn btn--ghost" data-result="again">${icon("refresh-cw")}<span>Try again</span></button>
        <button type="button" class="btn btn--ghost" data-result="prefs">${icon("sliders-horizontal")}<span>Change preferences</span></button>
      </div>`;
    refreshIcons();
    resultEl.classList.remove("pop");
    void resultEl.offsetWidth; // restart the CSS animation
    resultEl.classList.add("pop");
    resultEl.scrollIntoView?.({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
  }

  function surpriseByButton() {
    if (spinning) return;
    const activity = pickSurprise(get("surprise").prefs, currentId);
    if (activity) showResult(activity, "button");
  }

  function spin() {
    if (spinning) return;
    drawWheel(); // fresh random sample of eligible options every spin
    if (wheelOptions.length === 0) return;
    if (wheelOptions.length === 1) return showResult(wheelOptions[0], "wheel");
    void svgEl.getBoundingClientRect(); // flush the reset before animating
    const { winnerIndex, winner } = spinWheel(wheelOptions);
    const jitter = (randomInt(61) - 30) / 100;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    wheelRotation = rotationToLand(0, winnerIndex, wheelOptions.length, jitter, reduce ? 1 : 5);
    spinning = true;
    refreshEligibility();
    resultEl.hidden = true;
    svgEl.style.transition = `transform ${reduce ? 0.6 : 4.2}s cubic-bezier(0.17, 0.67, 0.2, 1)`;
    svgEl.style.transform = `rotate(${wheelRotation}deg)`;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      spinning = false;
      refreshEligibility();
      showResult(winner, "wheel");
    };
    svgEl.addEventListener("transitionend", finish, { once: true });
    setTimeout(finish, (reduce ? 0.6 : 4.2) * 1000 + 300); // safety net if transitionend never fires
  }

  $("#btn-surprise", root).addEventListener("click", surpriseByButton);
  $("#btn-spin", root).addEventListener("click", spin);
  hubEl.addEventListener("click", spin);

  resultEl.addEventListener("click", (event) => {
    const action = event.target.closest("[data-result]")?.dataset.result;
    if (action === "save") {
      const outcome = addToList(currentId, "surprise");
      toast(outcome === "exists" ? "Already in Our List" : "Saved to Our List");
      showResult(getActivityById(currentId), lastMethod);
    } else if (action === "again") {
      lastMethod === "wheel" ? spin() : surpriseByButton();
    } else if (action === "prefs") {
      resultEl.hidden = true;
      const prefs = $("#prefs", root);
      prefs.scrollIntoView?.({ block: "start" });
      prefs.focus();
    }
  });

  refreshEligibility();
  drawWheel();
  // Show the last surprise (if any) so a refresh doesn't lose it.
  const last = getActivityById(currentId);
  if (last) showResult(last, "button");
}
