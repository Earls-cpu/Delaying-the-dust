/**
 * Navigation: one route table + one renderer for the sidebar (desktop),
 * the top bar and the bottom tab bar (mobile).
 */
import { icon } from "./ui.js";

export const ROUTES = [
  { id: "home",      label: "Home",       icon: "house",        path: "index.html" },
  { id: "discover",  label: "Discover",   icon: "compass",      path: "pages/discover.html" },
  { id: "play",      label: "Play",       icon: "gamepad-2",    path: "pages/play.html" },
  { id: "our-list",  label: "Our List",   icon: "list-checks",  path: "pages/our-list.html" },
  { id: "room",      label: "Room",       icon: "wifi",         path: "pages/room.html" },
  { id: "surprise",  label: "Surprise",   icon: "sparkles",     path: "pages/surprise.html", sideOnly: true },
];

export const rootPath  = () => document.body?.dataset.root ?? "";
export const routeUrl  = (id) => rootPath() + ROUTES.find((r) => r.id === id).path;

/* Floating hourglass logo */
const BRAND_MARK = `<svg class="brand__mark brand__mark--float" viewBox="0 0 40 40" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="bg-g" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#2a1a0e"/>
      <stop offset="100%" stop-color="#0e1015"/>
    </radialGradient>
    <linearGradient id="copper" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#e8956d"/>
      <stop offset="50%" stop-color="#d9825b"/>
      <stop offset="100%" stop-color="#b8623a"/>
    </linearGradient>
    <linearGradient id="sand" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#f5c97a"/>
      <stop offset="100%" stop-color="#e8a84a"/>
    </linearGradient>
    <filter id="glow">
      <feGaussianBlur stdDeviation="1.2" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <circle cx="20" cy="20" r="20" fill="url(#bg-g)"/>
  <rect x="7" y="7" width="16" height="26" rx="2" ry="2" fill="none" stroke="url(#copper)" stroke-width="2.5"/>
  <path d="M14 11 h12 L20 20 L26 29 H14 L20 20 Z" fill="none" stroke="url(#copper)" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M15.5 12.5 h9 L20 19 Z" fill="url(#sand)" opacity="0.6"/>
  <path d="M20 21 L23.5 27.5 h-7 Z" fill="url(#sand)" opacity="0.9"/>
  <circle cx="20" cy="20" r="1.5" fill="#f5c97a" filter="url(#glow)" opacity="0.9"/>
  <circle cx="27" cy="12" r="0.8" fill="#f5c97a" opacity="0.7"/>
  <circle cx="30" cy="17" r="0.5" fill="#e8956d" opacity="0.5"/>
  <circle cx="28" cy="25" r="0.6" fill="#f5c97a" opacity="0.6"/>
</svg>`;

export function initNavigation(activePage) {
  const mount = document.getElementById("nav-root");
  if (!mount) return;

  const link = (route, className) => {
    const active = route.id === activePage;
    return `<a class="${className}${active ? " is-active" : ""}" href="${routeUrl(route.id)}"${active ? ' aria-current="page"' : ""}>
      ${icon(route.icon)}<span>${route.label}</span></a>`;
  };

  // Mobile bottom nav: all routes except sideOnly ones
  const mobileRoutes = ROUTES.filter((r) => !r.sideOnly);
  // Sidebar: all routes
  const sideRoutes   = ROUTES.filter((r) => !r.sideOnly);
  const sideExtra    = ROUTES.filter((r) => r.sideOnly);

  mount.innerHTML = `
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="topbar">
      <a class="brand" href="${routeUrl("home")}">${BRAND_MARK}<span class="brand__name">Delaying the Dust</span></a>
    </header>
    <nav class="sidenav" aria-label="Main">
      <a class="brand brand--side" href="${routeUrl("home")}">${BRAND_MARK}<span class="brand__name">Delaying the Dust</span></a>
      <div class="sidenav__links">
        ${sideRoutes.map((r) => link(r, "navlink")).join("")}
        ${sideExtra.length ? `<hr class="sidenav__divider">${sideExtra.map((r) => link(r, "navlink")).join("")}` : ""}
      </div>
      <p class="sidenav__note">Make something happen today</p>
    </nav>
    <nav class="bottomnav" aria-label="Main (mobile)">
      ${mobileRoutes.map((r) => link(r, "tab")).join("")}
    </nav>`;
}
