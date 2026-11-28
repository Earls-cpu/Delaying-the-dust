/**
 * Shared UI building blocks: icons, toasts, accessible modal, activity visuals.
 */
import { escapeHtml } from "./helpers.js";
import { CATEGORY_META, BUDGET_LABELS, ENERGY_LABELS, MODE_LABELS, STAGE_LABELS } from "../data/activities.js";

// ───────── Icons (Lucide, loaded from CDN in each HTML page) ─────────
/** Turn every <i data-lucide="…"> into an inline SVG. Safe if the CDN failed. */
export function refreshIcons() {
  try {
    globalThis.lucide?.createIcons();
  } catch (error) {
    console.warn("Pamoja: icons unavailable", error);
  }
}

export const icon = (name, className = "") =>
  `<i data-lucide="${escapeHtml(name)}" class="${escapeHtml(className)}" aria-hidden="true"></i>`;

// ───────── Toast ─────────
let toastRegion = null;

/** Short, polite status message (announced by screen readers). */
export function toast(message) {
  if (!toastRegion) {
    toastRegion = document.createElement("div");
    toastRegion.className = "toast-region";
    toastRegion.setAttribute("role", "status");
    toastRegion.setAttribute("aria-live", "polite");
    document.body.append(toastRegion);
  }
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  toastRegion.append(el);
  setTimeout(() => {
    el.classList.add("toast--out");
    setTimeout(() => el.remove(), 250);
  }, 2800);
}

// ───────── Accessible modal ─────────
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
let modalSequence = 0;

/**
 * Open a modal dialog.
 *  - role="dialog" + aria-modal + aria-labelledby
 *  - focus moves in, Tab is trapped, Esc / backdrop click closes
 *  - focus returns to the element that opened it
 *
 * actions: [{ label, variant: "primary"|"danger"|"ghost", onClick?: () => void | false }]
 * Returning false from onClick keeps the modal open.
 */
/**
 * Set the ambient mood of the whole app. This only flips a data attribute;
 * the CSS (main.css → "Ambient glow") cross-fades the background light.
 *   "curious"   cool indigo  – default, unmatched / waiting
 *   "connected" warm amber   – a mutual match or a shared answer
 */
export function setMood(mood = "curious") {
  document.body.dataset.mood = mood === "connected" ? "connected" : "curious";
}

export function openModal({ title, content = "", actions = [], tone = "", onClose } = {}) {
  const opener = document.activeElement;
  const titleId = `modal-title-${++modalSequence}`;
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal ${escapeHtml(tone)}" role="dialog" aria-modal="true" aria-labelledby="${titleId}" tabindex="-1">
      <h2 class="modal__title" id="${titleId}">${escapeHtml(title)}</h2>
      <div class="modal__body"></div>
      <div class="modal__actions"></div>
    </div>`;
  const dialog = backdrop.firstElementChild;
  const body = dialog.querySelector(".modal__body");
  const actionsEl = dialog.querySelector(".modal__actions");
  if (typeof content === "string") body.innerHTML = content;
  else body.append(content);

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener("keydown", onKeydown);
    backdrop.remove();
    if (!document.querySelector(".modal-backdrop")) document.body.classList.remove("has-modal");
    if (opener && typeof opener.focus === "function") opener.focus();
    onClose?.();
  }

  function onKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      const items = [...dialog.querySelectorAll(FOCUSABLE)];
      if (items.length === 0) return event.preventDefault();
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  actions.forEach((action) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `btn btn--${action.variant ?? "ghost"}`;
    button.textContent = action.label;
    button.addEventListener("click", () => {
      if (action.onClick?.() !== false) close();
    });
    actionsEl.append(button);
  });

  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) close();
  });
  document.addEventListener("keydown", onKeydown);
  document.body.append(backdrop);
  document.body.classList.add("has-modal");
  refreshIcons();
  (actionsEl.querySelector(".btn--primary, .btn--danger") ?? actionsEl.querySelector("button") ?? dialog).focus();

  return { close, element: dialog, body };
}

/** Promise-based yes/no dialog. */
export function confirmDialog({ title, message, confirmLabel = "Confirm", danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    const answer = (value) => {
      answered = true;
      resolve(value);
    };
    openModal({
      title,
      content: `<p>${escapeHtml(message)}</p>`,
      actions: [
        { label: "Cancel", variant: "ghost", onClick: () => answer(false) },
        { label: confirmLabel, variant: danger ? "danger" : "primary", onClick: () => answer(true) },
      ],
      onClose: () => {
        if (!answered) resolve(false);
      },
    });
  });
}

// ───────── Activity presentation ─────────
export const toneOf = (activity) => CATEGORY_META[activity.category]?.tone ?? "lavender";

/** Illustrated header: soft gradient + big Lucide icon. */
export function activityVisual(activity, className = "") {
  return `<div class="activity-visual tone-${toneOf(activity)} ${className}" aria-hidden="true">
    <span class="activity-visual__blob"></span>
    ${icon(activity.icon, "activity-visual__icon")}
  </div>`;
}

/** Chips: location, budget, energy, duration (+ optional stage). */
export function activityChips(activity, { stage = true } = {}) {
  const chips = [
    [activity.mode === "virtual" ? "video" : "map-pin", MODE_LABELS[activity.mode]],
    ["wallet", BUDGET_LABELS[activity.budget]],
    ["zap", ENERGY_LABELS[activity.energy]],
    ["clock", activity.duration],
  ];
  if (stage) chips.push(["sprout", STAGE_LABELS[activity.stage]]);
  return `<ul class="meta-chips">${chips
    .map(([name, label]) => `<li class="meta-chip">${icon(name)}<span>${escapeHtml(label)}</span></li>`)
    .join("")}</ul>`;
}
