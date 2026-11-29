/**
 * Play — three two-player games.
 *
 *  A. This or That   B. Two Truths and a Lie   C. Hot Takes
 *
 * Both players use the same device and answer in turn. Answers are hidden
 * until both have chosen ("pass the device" hand-off), then revealed.
 *
 * Logic (exported, DOM-free, unit-tested):
 *   pickUnseen(pool, seen)             → { item, seen }  (no repeats until pool exhausted)
 *   startRound(game, pool)             → picks the next question into game.current
 *   submitAnswer(game, who, value)     → { revealed, agreed }
 *   nextTurn(current)                  → "A" | "B" | null (null = both answered)
 *   validateStatements(list, lieIndex) → { ok, error }
 *   createTruthsRound / judgeGuess     → Two Truths helpers
 */
import { THIS_OR_THAT, HOT_TAKES, HOT_TAKE_CATEGORIES, HOT_TAKE_OPTIONS } from "../data/questions.js";
import { get, update, getNames, otherParticipant } from "./state.js";
import { $, $$, escapeHtml, pickRandom, initial } from "../utils/helpers.js";
import { roomGate } from "../utils/roomGate.js";
import { refreshIcons, icon, setMood } from "../utils/ui.js";

// ───────────── Logic ─────────────
export function pickUnseen(pool, seen = []) {
  if (pool.length === 0) return { item: null, seen };
  const poolIds = new Set(pool.map((q) => q.id));
  let unseen = pool.filter((q) => !seen.includes(q.id));
  let kept = seen;
  if (unseen.length === 0) {
    // Everything was played: start a fresh cycle for this pool.
    unseen = pool;
    kept = seen.filter((id) => !poolIds.has(id));
  }
  const item = pickRandom(unseen);
  return { item, seen: [...kept, item.id] };
}

export function startRound(game, pool) {
  const { item, seen } = pickUnseen(pool, game.seen);
  game.seen = seen;
  game.current = item ? { id: item.id, answers: { A: null, B: null } } : null;
  return item;
}

export function nextTurn(current) {
  if (!current) return null;
  if (current.answers.A === null) return "A";
  if (current.answers.B === null) return "B";
  return null;
}

export function submitAnswer(game, participant, value) {
  const current = game.current;
  if (!current || current.answers[participant] !== null) return { revealed: false, agreed: false };
  current.answers[participant] = value;
  const revealed = current.answers.A !== null && current.answers.B !== null;
  const agreed = revealed && current.answers.A === current.answers.B;
  if (revealed) {
    game.played += 1;
    if (agreed) game.agreed += 1;
  }
  return { revealed, agreed };
}

export function validateStatements(statements, lieIndex) {
  const cleaned = statements.map((s) => s.trim());
  if (cleaned.some((s) => s.length < 3)) return { ok: false, error: "Please write all three statements (at least 3 characters each)." };
  if (new Set(cleaned.map((s) => s.toLowerCase())).size !== 3) return { ok: false, error: "The three statements need to be different." };
  if (![0, 1, 2].includes(lieIndex)) return { ok: false, error: "Mark which statement is the lie." };
  return { ok: true, error: "" };
}

export const createTruthsRound = ({ author, statements, lieIndex }) => ({
  author,
  statements: statements.map((s) => s.trim()),
  lieIndex,
  guess: null,
});

export const judgeGuess = (round, guessIndex) => guessIndex === round.lieIndex;

// ───────────── UI ─────────────
const TABS = [
  { id: "this-or-that", label: "This or That", icon: "shuffle" },
  { id: "two-truths", label: "Two Truths & a Lie", icon: "drama" },
  { id: "hot-takes", label: "Hot Takes", icon: "flame" },
];

const TOT_BY_ID = new Map(THIS_OR_THAT.map((q) => [q.id, q]));
const HT_BY_ID = new Map(HOT_TAKES.map((q) => [q.id, q]));
const HT_LABEL = Object.fromEntries(HOT_TAKE_CATEGORIES.map((c) => [c.id, c.label]));
const HT_OPTION_LABEL = Object.fromEntries(HOT_TAKE_OPTIONS.map((o) => [o.value, o.label]));

/** Per-game settings used by the shared "duel" renderer. */
const DUELS = {
  thisOrThat: {
    key: "thisOrThat",
    pool: () => THIS_OR_THAT,
    lookup: (id) => TOT_BY_ID.get(id),
    category: (q) => q.category,
    prompt: () => `<h3 class="duel-question">Which would you pick?</h3>`,
    options: (q) => [{ value: "a", label: q.a }, { value: "b", label: q.b }],
    answerLabel: (q, value) => (value === "a" ? q.a : q.b),
    extraTitle: "Conversation starter",
    extra: (q) => q.starter,
    agreedText: (q, value) => `You both chose ${value === "a" ? q.a : q.b}.`,
    optionClass: "option-row option-row--vs",
  },
  hotTakes: {
    key: "hotTakes",
    pool: () => {
      const category = get("games").hotTakes.category;
      return category === "all" ? HOT_TAKES : HOT_TAKES.filter((q) => q.category === category);
    },
    lookup: (id) => HT_BY_ID.get(id),
    category: (q) => HT_LABEL[q.category],
    prompt: (q) => `<h3 class="duel-question">“${escapeHtml(q.text)}”</h3>`,
    options: () => HOT_TAKE_OPTIONS,
    answerLabel: (q, value) => HT_OPTION_LABEL[value],
    extraTitle: "Follow-up question",
    extra: (q) => q.followUp,
    agreedText: (q, value) => `You both said “${HT_OPTION_LABEL[value]}”.`,
    optionClass: "option-row",
  },
};

export function initPlay() {
  const root = $("#play-root");

  // Show gate if no room is active
  if (roomGate(root, {
    title: "Play",
    description: "Three games to spark real conversations",
    iconName: "gamepad-2",
    bullets: [
      "This or That — pick your preference, see if you match.",
      "Hot Takes — agree or disagree on bold statements.",
      "Two Truths & a Lie — guess which one is false.",
    ],
  })) return;

  let guesserReady = false; // in-memory only: hides statements until the guesser is holding the device

  root.innerHTML = `
    <section class="page-head">
      <p class="eyebrow">Play</p>
      <h1>Play together</h1>
      <p class="lede">Three quick games to learn something new about each other.</p>
    </section>
    <div class="tabs" role="tablist" aria-label="Games">
      ${TABS.map((t) => `<button type="button" class="tab-btn" role="tab" id="tab-${t.id}" aria-controls="panel-${t.id}" data-tab="${t.id}">${icon(t.icon)}<span>${t.label}</span></button>`).join("")}
    </div>
    ${TABS.map((t) => `<section class="tab-panel" role="tabpanel" id="panel-${t.id}" aria-labelledby="tab-${t.id}" hidden></section>`).join("")}`;

  const panels = Object.fromEntries(TABS.map((t) => [t.id, $(`#panel-${t.id}`, root)]));
  let activeTab = TABS.some((t) => `#${t.id}` === location.hash) ? location.hash.slice(1) : TABS[0].id;

  const renderers = {
    "this-or-that": (panel, opts) => renderDuel(panel, DUELS.thisOrThat, opts),
    "hot-takes": (panel, opts) => renderDuel(panel, DUELS.hotTakes, opts),
    "two-truths": (panel, opts) => renderTwoTruths(panel, opts),
  };

  function show(id, { focus = false } = {}) {
    activeTab = id;
    $$("[data-tab]", root).forEach((tab) => {
      const on = tab.dataset.tab === id;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    Object.entries(panels).forEach(([panelId, el]) => {
      el.hidden = panelId !== id;
    });
    renderers[id](panels[id], { focus: false });
    try {
      history.replaceState(null, "", `#${id}`);
    } catch {
      /* ignore (e.g. sandboxed frames) */
    }
    if (focus) $(`[data-tab="${id}"]`, root).focus();
  }

  const tablist = $(".tabs", root);
  tablist.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-tab]");
    if (tab) show(tab.dataset.tab);
  });
  tablist.addEventListener("keydown", (event) => {
    const index = TABS.findIndex((t) => t.id === activeTab);
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step) {
      event.preventDefault();
      show(TABS[(index + step + TABS.length) % TABS.length].id, { focus: true });
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      show(TABS[event.key === "Home" ? 0 : TABS.length - 1].id, { focus: true });
    }
  });

  // ── Shared renderer for "both answer, then reveal" games ──
  function renderDuel(panel, cfg, { focus = false } = {}) {
    const rerender = (opts) => renderDuel(panel, cfg, opts);
    if (!get("games")[cfg.key].current || !cfg.lookup(get("games")[cfg.key].current.id)) {
      update("games", (g) => {
        startRound(g[cfg.key], cfg.pool());
      });
    }
    const game = get("games")[cfg.key];
    const item = cfg.lookup(game.current?.id);
    const names = getNames();

    const toolbar =
      cfg.key === "hotTakes"
        ? `<div class="chip-row chip-row--scroll" role="group" aria-label="Hot take category">
            ${[{ id: "all", label: "All" }, ...HOT_TAKE_CATEGORIES]
              .map((c) => `<button type="button" class="chip" data-category="${c.id}" aria-pressed="${game.category === c.id}">${escapeHtml(c.label)}</button>`)
              .join("")}</div>`
        : "";

    if (!item) {
      panel.innerHTML = `${toolbar}<div class="empty-state"><h2>No questions here</h2><p>Try another category.</p></div>`;
    } else {
      const turn = nextTurn(game.current);
      const { answers } = game.current;
      let body;
      if (turn) {
        const options = cfg.options(item);
        body = `<p class="turn-banner"><span class="avatar avatar--${turn}" aria-hidden="true">${escapeHtml(initial(names[turn]))}</span>
            <span><strong>${escapeHtml(names[turn])}</strong>, your turn${turn === "B" ? ` — ${escapeHtml(names.A)}’s answer is locked in. No peeking!` : ". Choose, then pass the device."}</span></p>
          <div class="${cfg.optionClass}">${options
            .map((o, i) => `${i === 1 && cfg.key === "thisOrThat" ? '<span class="or" aria-hidden="true">or</span>' : ""}<button type="button" class="option-btn" data-answer="${escapeHtml(o.value)}">${o.icon ? icon(o.icon) : ""}<span>${escapeHtml(o.label)}</span></button>`)
            .join("")}</div>`;
      } else {
        const agreed = answers.A === answers.B;
        body = `<div class="reveal ${agreed ? "reveal--agree" : "reveal--differ"}" data-focus tabindex="-1">
            <div class="reveal__answers">
              ${["A", "B"].map((p) => `<div class="reveal__answer"><span class="avatar avatar--${p}" aria-hidden="true">${escapeHtml(initial(names[p]))}</span>
                <span class="reveal__name">${escapeHtml(names[p])}</span><strong>${escapeHtml(cfg.answerLabel(item, answers[p]))}</strong></div>`).join("")}
            </div>
            <p class="reveal__verdict">${agreed ? `${icon("sparkles")} ${escapeHtml(cfg.agreedText(item, answers.A))}` : `${icon("shuffle")} Different picks — ask each other why!`}</p>
            <div class="starter"><p class="eyebrow">${cfg.extraTitle}</p><p>${escapeHtml(cfg.extra(item))}</p></div>
          </div>
          <div class="btn-row"><button type="button" class="btn btn--primary" data-next>${icon("arrow-right")}<span>Next question</span></button></div>`;
      }
      panel.innerHTML = `${toolbar}
        <article class="card duel-card">
          <p class="eyebrow">${escapeHtml(cfg.category(item))}</p>
          ${cfg.prompt(item)}
          ${body}
        </article>
        <p class="score-line">Agreed on <strong>${game.agreed}</strong> of <strong>${game.played}</strong> ${game.played === 1 ? "round" : "rounds"}</p>`;
    }

    // Mood: warm amber only while a "you both chose the same" reveal is on screen.
    const connected = !!item && !nextTurn(game.current) && game.current.answers.A === game.current.answers.B;
    setMood(connected ? "connected" : "curious");

    panel.onclick = (event) => {
      const answer = event.target.closest("[data-answer]");
      const category = event.target.closest("[data-category]");
      if (answer) {
        const turn = nextTurn(get("games")[cfg.key].current);
        update("games", (g) => {
          submitAnswer(g[cfg.key], turn, answer.dataset.answer);
        });
        rerender({ focus: true });
      } else if (event.target.closest("[data-next]")) {
        update("games", (g) => {
          startRound(g[cfg.key], cfg.pool());
        });
        rerender({ focus: true });
      } else if (category) {
        update("games", (g) => {
          g.hotTakes.category = category.dataset.category;
          startRound(g.hotTakes, cfg.pool());
        });
        rerender();
        $(`[data-category="${category.dataset.category}"]`, panel)?.focus();
      }
    };
    refreshIcons();
    if (focus) (panel.querySelector("[data-focus]") ?? panel.querySelector(".option-btn, [data-next]"))?.focus();
  }

  // ── Two Truths and a Lie ──
  function renderTwoTruths(panel, { focus = false } = {}) {
    const rerender = (opts) => renderTwoTruths(panel, opts);
    const game = get("games").twoTruths;
    const round = game.round;
    const names = getNames();
    const statsLine = `<p class="score-line">Lies spotted: <strong>${game.correct}</strong> of <strong>${game.rounds}</strong> ${game.rounds === 1 ? "round" : "rounds"}</p>`;

    if (!round) {
      // Phase 1 — the author writes the statements
      panel.innerHTML = `<article class="card duel-card">
        <p class="eyebrow">Round setup</p>
        <h3 class="duel-question">Write three statements — two true, one lie</h3>
        <form id="tt-form" class="stack" novalidate>
          <fieldset class="field-group"><legend>Who is writing?</legend>
            <div class="radio-row">${["A", "B"]
              .map((p) => `<label class="radio"><input type="radio" name="author" value="${p}" ${p === "A" ? "checked" : ""}><span>${escapeHtml(names[p])}</span></label>`)
              .join("")}</div></fieldset>
          ${[0, 1, 2]
            .map((i) => `<div class="statement">
              <label for="tt-s${i}">Statement ${i + 1}</label>
              <textarea id="tt-s${i}" name="s${i}" rows="2" maxlength="140" required></textarea>
              <label class="radio radio--lie"><input type="radio" name="lie" value="${i}"><span>This one is the lie</span></label></div>`)
            .join("")}
          <p class="form-error" id="tt-error" role="alert"></p>
          <button class="btn btn--primary" type="submit">${icon("lock")}<span>Lock in challenge</span></button>
        </form></article>${statsLine}`;
      panel.onclick = null;
      $("#tt-form", panel).addEventListener("submit", (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const statements = [0, 1, 2].map((i) => form.elements[`s${i}`].value);
        const lieValue = form.elements.lie.value;
        const lieIndex = lieValue === "" ? -1 : Number(lieValue);
        const result = validateStatements(statements, lieIndex);
        if (!result.ok) {
          $("#tt-error", panel).textContent = result.error;
          const short = statements.findIndex((s) => s.trim().length < 3);
          (short >= 0 ? form.elements[`s${short}`] : form.elements.lie[0]).focus();
          return;
        }
        update("games", (g) => {
          g.twoTruths.round = createTruthsRound({ author: form.elements.author.value, statements, lieIndex });
        });
        guesserReady = false;
        rerender({ focus: true });
      });
      refreshIcons();
      return;
    }

    const guesser = otherParticipant(round.author);

    if (round.guess === null && !guesserReady) {
      // Phase 2a — hand-off screen (statements stay hidden)
      panel.innerHTML = `<article class="card duel-card" data-focus tabindex="-1">
        <p class="eyebrow">Round locked in</p>
        <h3 class="duel-question">Pass the device to ${escapeHtml(names[guesser])}</h3>
        <p>${escapeHtml(names[round.author])} has hidden one lie among three statements. No peeking, ${escapeHtml(names[round.author])}!</p>
        <div class="btn-row"><button type="button" class="btn btn--primary" data-ready>${icon("eye")}<span>I’m ${escapeHtml(names[guesser])} — show the statements</span></button>
        <button type="button" class="btn btn--ghost" data-new>${icon("rotate-ccw")}<span>Cancel round</span></button></div></article>${statsLine}`;
      panel.onclick = (event) => {
        if (event.target.closest("[data-ready]")) {
          guesserReady = true;
          rerender({ focus: true });
        } else if (event.target.closest("[data-new]")) newRound();
      };
    } else if (round.guess === null) {
      // Phase 2b — guesser picks the lie (correct answer is NOT rendered)
      panel.innerHTML = `<form class="card duel-card" id="tt-guess" novalidate>
        <p class="eyebrow">${escapeHtml(names[guesser])}’s turn</p>
        <h3 class="duel-question" data-focus tabindex="-1">Which statement is the lie?</h3>
        <fieldset class="choice-list"><legend class="sr-only">Statements by ${escapeHtml(names[round.author])}</legend>
          ${round.statements.map((s, i) => `<label class="choice"><input type="radio" name="guess" value="${i}"><span class="choice__num">${i + 1}</span><span>${escapeHtml(s)}</span></label>`).join("")}
        </fieldset>
        <p class="form-error" id="tt-error" role="alert"></p>
        <div class="btn-row"><button class="btn btn--primary" type="submit">${icon("search")}<span>Lock in my guess</span></button></div></form>${statsLine}`;
      panel.onclick = null;
      $("#tt-guess", panel).addEventListener("submit", (event) => {
        event.preventDefault();
        const value = event.currentTarget.elements.guess.value;
        if (value === "") {
          $("#tt-error", panel).textContent = "Pick a statement first.";
          return;
        }
        update("games", (g) => {
          g.twoTruths.round.guess = Number(value);
          g.twoTruths.rounds += 1;
          if (judgeGuess(g.twoTruths.round, Number(value))) g.twoTruths.correct += 1;
        });
        rerender({ focus: true });
      });
    } else {
      // Phase 3 — reveal + feedback
      const correct = judgeGuess(round, round.guess);
      panel.innerHTML = `<article class="card duel-card">
        <p class="eyebrow">Reveal</p>
        <h3 class="duel-question" data-focus tabindex="-1">${correct ? `Nailed it! ${escapeHtml(names[guesser])} spotted the lie.` : `Fooled you! ${escapeHtml(names[round.author])} wins this round.`}</h3>
        <ul class="choice-list choice-list--reveal">${round.statements
          .map((s, i) => {
            const isLie = i === round.lieIndex;
            const picked = i === round.guess;
            return `<li class="choice choice--${isLie ? "lie" : "truth"}${picked ? " is-picked" : ""}"><span class="choice__num">${i + 1}</span><span>${escapeHtml(s)}</span>
              <span class="tag">${isLie ? "The lie" : "Truth"}${picked ? " · guessed" : ""}</span></li>`;
          })
          .join("")}</ul>
        <p class="muted">${correct ? "Great instincts — ask for the story behind the best truth." : `The lie was statement ${round.lieIndex + 1}. Ask ${escapeHtml(names[round.author])} how they came up with it!`}</p>
        <div class="btn-row"><button type="button" class="btn btn--primary" data-new>${icon("rotate-ccw")}<span>New round</span></button></div></article>${statsLine}`;
      panel.onclick = (event) => {
        if (event.target.closest("[data-new]")) newRound();
      };
    }
    refreshIcons();
    if (focus) panel.querySelector("[data-focus]")?.focus();
  }

  function newRound() {
    update("games", (g) => {
      g.twoTruths.round = null;
    });
    guesserReady = false;
    renderTwoTruths(panels["two-truths"], { focus: false });
    $("#tt-s0", panels["two-truths"])?.focus();
  }

  show(activeTab);
}
