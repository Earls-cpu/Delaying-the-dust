/**
 * roomGate.js — renders a "room required" splash for pages that need
 * two connected players before they can be used.
 *
 * Usage:
 *   if (roomGate(root, { title, description })) return; // gate shown, stop
 */
import { isRoomActive } from "../modules/state.js";
import { icon, refreshIcons } from "./ui.js";
import { routeUrl } from "./navigation.js";

/**
 * @param {Element}  root     The page's root element
 * @param {object}   opts
 * @param {string}   opts.title        Section title  e.g. "Discover"
 * @param {string}   opts.description  One-line what this section does
 * @param {string}   opts.iconName     Lucide icon name
 * @param {string[]} opts.bullets      2-3 short bullet points explaining the section
 * @returns {boolean} true if the gate was rendered (caller should return early)
 */
export function roomGate(root, { title, description, iconName = "lock", bullets = [] }) {
  if (isRoomActive()) return false; // room is active — let the page render normally

  root.innerHTML = `
    <section class="page-head">
      <p class="eyebrow">${title}</p>
      <h1>${description}</h1>
    </section>

    <section class="card gate-card" aria-labelledby="gate-title">
      <div class="gate-icon">${icon(iconName)}</div>
      <h2 class="card__title" id="gate-title">Start a room first</h2>
      <p class="muted">This section works once you and your partner are both connected from your own phones.</p>

      ${bullets.length ? `<ul class="gate-bullets">
        ${bullets.map((b) => `<li>${icon("check-circle")} <span>${b}</span></li>`).join("")}
      </ul>` : ""}

      <div class="btn-row" style="margin-top:var(--sp-5)">
        <a class="btn btn--primary" href="${routeUrl("room")}">${icon("wifi")}<span>Go to Room</span></a>
      </div>
    </section>`;

  refreshIcons();
  return true; // gate was shown — caller should return early
}
