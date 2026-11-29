/**
 * Filtering logic (pure) + the reusable filter-chip UI.
 *
 * applyFilters(activities, filters) → activities that satisfy ALL active filters.
 * A filter value of "all" means "no restriction", so filters combine with AND.
 */
import { escapeHtml } from "../utils/helpers.js";

export const FILTER_LABELS = { mode: "Location", energy: "Energy", budget: "Budget", stage: "Stage" };

export const FILTER_OPTIONS = {
  mode: [
    { value: "all", label: "All" },
    { value: "virtual", label: "Virtual" },
    { value: "in-person", label: "In-person" },
  ],
  energy: [
    { value: "all", label: "All" },
    { value: "chill", label: "Chill" },
    { value: "moderate", label: "Moderate" },
    { value: "adventurous", label: "Adventurous" },
  ],
  budget: [
    { value: "all", label: "All" },
    { value: "free", label: "Free" },
    { value: "budget", label: "Budget-friendly" },
    { value: "moderate", label: "Moderate" },
    { value: "splurge", label: "Splurge" },
  ],
  stage: [
    { value: "all", label: "All" },
    { value: "icebreaker", label: "Icebreaker" },
    { value: "deeper", label: "Getting deeper" },
    { value: "meaningful", label: "Meaningful connection" },
  ],
};

export const DEFAULT_FILTERS = Object.freeze({ mode: "all", energy: "all", budget: "all", stage: "all" });

/** Keep only activities matching every non-"all" filter. */
export function applyFilters(activities, filters = DEFAULT_FILTERS) {
  return activities.filter((activity) =>
    Object.keys(FILTER_OPTIONS).every((key) => {
      const wanted = filters[key] ?? "all";
      return wanted === "all" || activity[key] === wanted;
    }),
  );
}

/** How many filters are currently restricting the results. */
export function countActiveFilters(filters) {
  return Object.keys(FILTER_OPTIONS).filter((key) => (filters[key] ?? "all") !== "all").length;
}

// ───────────── UI ─────────────

/**
 * Draw filter groups (button chips) into `container`.
 * onChange(group, value) fires when a chip is pressed — the caller updates
 * state and then calls syncFilterGroups() so focus is not lost by re-rendering.
 */
export function renderFilterGroups(container, { filters, groups = Object.keys(FILTER_OPTIONS), onChange }) {
  container.innerHTML = groups
    .map(
      (group) => `
      <fieldset class="filter-group">
        <legend>${escapeHtml(FILTER_LABELS[group])}</legend>
        <div class="chip-row">
          ${FILTER_OPTIONS[group]
            .map(
              (option) => `<button type="button" class="chip" data-group="${group}" data-value="${option.value}"
                aria-pressed="${(filters[group] ?? "all") === option.value}">${escapeHtml(option.label)}</button>`,
            )
            .join("")}
        </div>
      </fieldset>`,
    )
    .join("");

  container.onclick = (event) => {
    const button = event.target.closest("button[data-group]");
    if (button) onChange(button.dataset.group, button.dataset.value);
  };
}

/** Update pressed states in place after the filters changed. */
export function syncFilterGroups(container, filters) {
  container.querySelectorAll("button[data-group]").forEach((button) => {
    const active = (filters[button.dataset.group] ?? "all") === button.dataset.value;
    button.setAttribute("aria-pressed", String(active));
  });
}
