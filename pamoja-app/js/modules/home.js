/**
 * Home dashboard: welcome, four feature cards, Daily Duo challenge,
 * activity summary and a prompt to open a room.
 */
import { get, getNames, getRoomSession } from "./state.js";
import { listSummary }   from "./bucket-list.js";
import { renderDailyCard } from "./daily-challenge.js";
import { $, escapeHtml, initial } from "../utils/helpers.js";
import { icon, refreshIcons } from "../utils/ui.js";
import { routeUrl } from "../utils/navigation.js";

const FEATURES = [
  { id: "discover",  title: "Discover",    text: "Swipe through ideas and find what you both love.", icon: "compass",     tone: "lavender" },
  { id: "play",      title: "Play",        text: "Three games that spark real conversations.",       icon: "gamepad-2",   tone: "sky" },
  { id: "our-list",  title: "Our List",    text: "Plans, matches and memories in one place.",        icon: "list-checks", tone: "sage" },
  { id: "surprise",  title: "Surprise Us", text: "Can't decide? Spin the wheel and go.",            icon: "sparkles",    tone: "peach" },
];

export function initHome() {
  const root = $("#home-root");
  if (!root) return;
  render();

  function render() {
    const summary = listSummary();
    const matches = get("matches").length;

    root.innerHTML = `
      <section class="hero">
        <div class="hero__text">
          <p class="eyebrow">Make something happen today</p>
          <h1>Delaying the Dust</h1>
          <p class="lede">Less scrolling, more memories. For two people who refuse to let life pass them by.</p>
          <div class="btn-row">
            <a class="btn btn--primary btn--lg" href="${routeUrl("surprise")}">${icon("sparkles")}<span>Surprise Us</span></a>
            <a class="btn btn--ghost btn--lg"   href="${routeUrl("discover")}">${icon("compass")}<span>Start discovering</span></a>
          </div>
        </div>
      </section>

      <section aria-labelledby="features-title">
        <h2 class="section-title" id="features-title">What shall we do?</h2>
        <div class="feature-grid">
          ${FEATURES.map((f) => `
            <a class="feature-card tone-${f.tone}" href="${routeUrl(f.id)}">
              <span class="feature-card__icon">${icon(f.icon)}</span>
              <h3>${f.title}</h3>
              <p>${f.text}</p>
              <span class="feature-card__cta">Open ${icon("arrow-right")}</span>
            </a>`).join("")}
        </div>
      </section>

      <div class="home-grid">
        <div id="daily-root"></div>
        <section class="card" aria-labelledby="summary-title">
          <h2 class="card__title" id="summary-title">Activity summary</h2>
          <div class="stat-row stat-row--stack">
            ${[["Saved", summary.saved, "bookmark"], ["Completed", summary.completed, "circle-check"], ["Mutual matches", matches, "heart-handshake"]]
              .map(([label, value, name]) => `
                <div class="stat">
                  ${icon(name)}
                  <span class="stat__value">${value}</span>
                  <span class="stat__label">${label}</span>
                </div>`).join("")}
          </div>
        </section>
      </div>

      ${(() => {
        const session = getRoomSession();
        if (session) {
          return `<section class="card room-cta-card" aria-labelledby="room-cta-title">
            <div class="room-cta__inner">
              <span class="room-cta__icon">${icon("wifi")}</span>
              <div>
                <h2 class="card__title" id="room-cta-title">Room active — ${escapeHtml(session.code)}</h2>
                <p class="muted">You're connected as <strong>${escapeHtml(session.myName || session.role)}</strong>. Jump straight in.</p>
              </div>
              <a class="btn btn--primary" href="${routeUrl("discover")}">${icon("compass")}<span>Discover</span></a>
            </div>
          </section>`;
        }
        return `<section class="card room-cta-card" aria-labelledby="room-cta-title">
          <div class="room-cta__inner">
            <span class="room-cta__icon">${icon("wifi")}</span>
            <div>
              <h2 class="card__title" id="room-cta-title">Play together on two phones</h2>
              <p class="muted">Create a room, share the code with your partner, and both join from your own devices.</p>
            </div>
            <a class="btn btn--primary" href="${routeUrl("room")}">${icon("arrow-right")}<span>Open Room</span></a>
          </div>
        </section>`;
      })()}`;

    renderDailyCard($("#daily-root", root));
    refreshIcons();
  }
}
