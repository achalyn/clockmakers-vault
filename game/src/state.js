// state.js — the whole game state in one object, plus the small pure helpers
// that mutate it: inventory, score, stage, hints, timer and win/lose checks.

import { TIME_LIMIT, MAX_HINTS, HINT_COST, HINTS, SCORE } from './config.js';

export function createState() {
  return {
    screen: 'title',        // title | play | win | lose
    chamber: 0,             // 0 study, 1 workshop, 2 vault
    stage: 0,               // puzzles solved, 0..9 (see PUZZLES in config.js)
    timeLeft: TIME_LIMIT,
    elapsed: 0,
    score: 0,
    hintsLeft: MAX_HINTS,
    hintsUsed: 0,
    paused: false,
    muted: false,
    overlay: null,          // null | note | blueprint | keypad | dial | help | pause
    inventory: [],          // item ids, in the order found
    selected: null,         // selected inventory item id, or null
    message: '',
    messageUntil: 0,
    keypadEntry: '',
    keypadShake: 0,
    dials: [0, 0, 0],       // indices into DIAL_SYMBOLS; all SUN at first
    flags: {
      drawerOpen: false, noteRead: false, oilTaken: false,
      safeOpen: false, workshopOpen: false,
      ventOpen: false, oiled: false, gearPlaced: false, fusePlaced: false,
      benchAwake: false, cabinetOpen: false, vaultReached: false,
      keyInserted: false, wheelTurns: 0, escaped: false,
      lampLit: true, paintingSeen: false, clockSeen: false,
    },
    wrongCodes: 0,
    clicks: 0,
    animT: 0,               // seconds of animation time (frozen when paused)
    transition: 0,          // chamber-change fade, 1 -> 0
    winAt: 0,
  };
}

export function resetState(s) {
  const muted = s.muted;
  Object.assign(s, createState());
  s.muted = muted;
  s.screen = 'play';
  say(s, 'The door locks behind you. Fifteen minutes on the vault clock.');
  return s;
}

export function say(s, text, seconds = 4.5) {
  s.message = text;
  s.messageUntil = s.animT + seconds;
}

export function hasItem(s, id) {
  return s.inventory.includes(id);
}

export function giveItem(s, id) {
  if (!hasItem(s, id)) s.inventory.push(id);
}

export function takeItem(s, id) {
  s.inventory = s.inventory.filter((x) => x !== id);
  if (s.selected === id) s.selected = null;
}

export function addScore(s, points) {
  s.score = Math.max(0, s.score + points);
}

// Advance the puzzle stage, but never backwards: revisiting an old room
// after solving later puzzles must not rewind the hint pointer.
export function advanceStage(s, toStage) {
  if (toStage > s.stage) s.stage = toStage;
}

export function useHint(s) {
  if (s.screen !== 'play' || s.paused) return null;
  if (s.hintsLeft <= 0) {
    say(s, 'No hints left. The room believes in you now.');
    return null;
  }
  s.hintsLeft -= 1;
  s.hintsUsed += 1;
  addScore(s, -HINT_COST);
  const text = HINTS[Math.min(s.stage, HINTS.length - 1)];
  say(s, `Hint (-${HINT_COST}): ${text}`, 7);
  return text;
}

export function tickTimer(s, dt) {
  if (s.screen !== 'play' || s.paused || s.overlay === 'pause') return;
  s.timeLeft -= dt;
  s.elapsed += dt;
  if (s.timeLeft <= 0) {
    s.timeLeft = 0;
    s.screen = 'lose';
    s.overlay = null;
  }
}

export function finishEscape(s) {
  s.flags.escaped = true;
  s.screen = 'win';
  s.overlay = null;
  s.winAt = s.animT;
  addScore(s, SCORE.escape + Math.floor(s.timeLeft) * SCORE.perSecondLeft);
}

export function starRating(s) {
  // Three stars for a clean, quick escape; hints and dawdling cost stars.
  let stars = 1;
  if (s.timeLeft >= 300 && s.hintsUsed <= 2) stars = 2;
  if (s.timeLeft >= 540 && s.hintsUsed === 0 && s.wrongCodes === 0) stars = 3;
  return stars;
}

export function formatClock(seconds) {
  const t = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(t / 60);
  const sec = t % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

// Deterministic pseudo-random generator so ?seed= screenshots are stable.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
