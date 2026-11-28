/**
 * Application entry point — loaded by every HTML page.
 *
 * 1. Reads <body data-page="…"> to learn which page this is.
 * 2. Draws the shared navigation.
 * 3. Dynamically imports ONLY the module that page needs.
 */
import { initNavigation } from "./utils/navigation.js";
import { refreshIcons } from "./utils/ui.js";

const PAGE_LOADERS = {
  home:      () => import("./modules/home.js").then((m) => m.initHome),
  discover:  () => import("./modules/discover.js").then((m) => m.initDiscover),
  play:      () => import("./modules/games.js").then((m) => m.initPlay),
  "our-list":() => import("./modules/bucket-list.js").then((m) => m.initOurList),
  surprise:  () => import("./modules/surprise.js").then((m) => m.initSurprise),
  room:      () => import("./modules/room.js").then((m) => m.initRoom),
};

async function boot() {
  const page = document.body.dataset.page;
  initNavigation(page);

  // Clear any placeholder content the HTML might have
  const placeholder = document.getElementById("boot-message");
  if (placeholder) placeholder.remove();

  try {
    const loader = PAGE_LOADERS[page];
    if (loader) {
      const initPage = await loader();
      initPage?.();
    }
  } catch (error) {
    console.error("Delaying the Dust — page error:", error);
    // Show a simple, user-friendly error without developer instructions
    const main = document.getElementById("main");
    if (main) {
      const errEl = document.createElement("p");
      errEl.className = "boot-message";
      errEl.textContent = "Something went wrong. Please refresh the page.";
      main.prepend(errEl);
    }
  }

  refreshIcons();
}

boot();
