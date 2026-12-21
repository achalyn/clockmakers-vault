// main.js — The Clockmaker's Vault: game loop, puzzle logic and wiring.
// Three chambers, nine chained puzzles, three locks:
//   1. a keypad safe whose code is the stopped clock's minute (11:47),
//   2. rotary symbol dials ordered by the workshop blueprint (MOON·GEAR·KEY),
//   3. the brass key in the vault door, then three turns of the great wheel.
// Everything is drawn in code (scene.js/hud.js) and sounded in code
// (audio.js); there are no assets and no network requests.

import {
  W, H, HOTSPOTS, CHAMBERS, ITEMS, SAFE_CODE, DIAL_SYMBOLS, DIAL_SOLUTION,
  WHEEL_TURNS_NEEDED, SCORE, WRONG_CODE_TIME_PENALTY, WRONG_CODE_SCORE_PENALTY,
} from './config.js';
import {
  createState, resetState, say, hasItem, giveItem, takeItem, addScore,
  advanceStage, useHint, tickTimer, finishEscape,
} from './state.js';
import { drawScene, drawHotspotHighlight } from './scene.js';
import {
  drawHud, drawInventory, drawMessage, drawOverlay,
  hudButtons, overlayButtons, invSlot, INV_SLOTS,
} from './hud.js';
import { attachInput, fitCanvas, hit, hitButton } from './input.js';
import { initAudio, setMuted, sfx, startAmbientTick } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const s = createState();
let hoverSpot = null;
let view = fitCanvas(canvas);
window.addEventListener('resize', () => { view = fitCanvas(canvas); });

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function currentHotspots() {
  return HOTSPOTS[CHAMBERS[s.chamber].id];
}

function findHotspot(x, y) {
  const spots = currentHotspots();
  // Later entries are smaller targets drawn on top (note over desk,
  // keyhole and wheel over the vault door), so test them first.
  for (let i = spots.length - 1; i >= 0; i--) {
    if (hit(spots[i], x, y)) return spots[i];
  }
  return null;
}

function needSelected(itemId, verb) {
  if (s.selected === itemId) return true;
  if (hasItem(s, itemId)) {
    say(s, `Select the ${ITEMS[itemId].name} in your inventory first, then ${verb}.`);
  } else {
    say(s, `You need something you have not found yet to ${verb}.`);
  }
  sfx.locked();
  return false;
}

function checkBenchAwake() {
  const f = s.flags;
  if (!f.benchAwake && f.oiled && f.gearPlaced && f.fusePlaced) {
    f.benchAwake = true;
    advanceStage(s, 7);
    addScore(s, SCORE.wakeBench);
    sfx.power();
    setTimeout(() => sfx.chime(), 350);
    say(s, 'The bench wakes! Gears turn, the bulb flares — and the blueprint is lit.', 6);
    announce('Workbench powered. The blueprint is now readable.');
    return true;
  }
  return false;
}

function goChamber(index, message) {
  s.chamber = index;
  s.transition = 1;
  s.selected = null;
  sfx.creak();
  say(s, message, 5.5);
  announce(CHAMBERS[index].name);
}

function submitKeypad() {
  if (s.keypadEntry.length < 4) {
    say(s, 'Four digits. The clock, the painting and the note agree.');
    sfx.locked();
    return;
  }
  if (s.keypadEntry === SAFE_CODE) {
    s.flags.safeOpen = true;
    s.overlay = null;
    s.keypadEntry = '';
    giveItem(s, 'ironkey');
    giveItem(s, 'gear');
    advanceStage(s, 4);
    addScore(s, SCORE.openSafe);
    sfx.unlock();
    say(s, 'CLUNK. The safe opens: an Iron Key and a Brass Gear. Lock 1 of 3.', 6);
    announce('Safe open. Iron key and brass gear added to inventory.');
  } else {
    s.wrongCodes += 1;
    s.keypadEntry = '';
    s.keypadShake = 1;
    s.timeLeft -= WRONG_CODE_TIME_PENALTY;
    addScore(s, -WRONG_CODE_SCORE_PENALTY);
    sfx.wrong();
    say(s, `BZZT — wrong code. The vault clock steals ${WRONG_CODE_TIME_PENALTY} seconds.`, 5);
    if (s.timeLeft <= 0) { s.timeLeft = 0; s.screen = 'lose'; s.overlay = null; sfx.lose(); }
  }
}

function submitDials() {
  const current = s.dials.map((i) => DIAL_SYMBOLS[i]);
  if (current.join() === DIAL_SOLUTION.join()) {
    s.flags.cabinetOpen = true;
    s.overlay = null;
    giveItem(s, 'brasskey');
    advanceStage(s, 8);
    addScore(s, SCORE.openCabinet);
    sfx.unlock();
    say(s, 'MOON · GEAR · KEY — the cabinet sighs open. The Brass Vault Key! Lock 2 of 3.', 6.5);
    announce('Cabinet open. Brass key added to inventory.');
  } else {
    addScore(s, -25);
    sfx.wrong();
    say(s, `${current.join(' · ')} — the dials grind and refuse. (−25 score)`, 5);
  }
}

function turnWheel() {
  if (!s.flags.keyInserted) {
    sfx.locked();
    say(s, 'The great wheel will not budge. The keyhole is empty — it wants the Brass Key.');
    return;
  }
  s.flags.wheelTurns += 1;
  sfx.wheel();
  if (s.flags.wheelTurns >= WHEEL_TURNS_NEEDED) {
    finishEscape(s);
    advanceStage(s, 9);
    sfx.clunk();
    setTimeout(() => sfx.fanfare(), 300);
    announce('You escaped the Clockmaker\'s Vault.');
  } else {
    sfx.clunk();
    say(s, `Tumbler ${s.flags.wheelTurns} of 3 falls with a deep clunk. Turn again!`, 4.5);
  }
}

function clickStudy(id) {
  const f = s.flags;
  if (id === 'clock') {
    f.clockSeen = true;
    sfx.chime();
    say(s, 'The grandfather clock stopped at 11:47 — the minute the house went quiet.', 5.5);
  } else if (id === 'painting') {
    f.paintingSeen = true;
    sfx.click();
    say(s, 'A tower at night, one window lit. Plaque: "VII · XI · XLVII" — 7, 11, 47.', 5.5);
  } else if (id === 'shelf') {
    if (!f.oilTaken) {
      f.oilTaken = true;
      giveItem(s, 'oilcan');
      advanceStage(s, 3);
      addScore(s, SCORE.findItem);
      sfx.pickup();
      say(s, 'Between the atlases: an Oil Can. Machinery somewhere is thirsty. (+100)');
    } else {
      sfx.paper();
      say(s, 'Atlases, ledgers, a book titled "On Escaping Rooms". Nothing else useful.');
    }
  } else if (id === 'desk') {
    if (!f.drawerOpen) {
      f.drawerOpen = true;
      giveItem(s, 'screwdriver');
      advanceStage(s, 1);
      addScore(s, SCORE.findItem);
      sfx.drawer();
      setTimeout(() => sfx.pickup(), 200);
      say(s, 'The drawer slides open: a trusty Screwdriver. (+100)');
    } else {
      sfx.click();
      say(s, f.noteRead ? 'Ink, ledgers, dust. The desk has given what it can.' : 'The torn note on the desk begs to be read.');
    }
  } else if (id === 'note') {
    if (!hasItem(s, 'note')) giveItem(s, 'note');
    if (!f.noteRead) {
      f.noteRead = true;
      advanceStage(s, 2);
      addScore(s, SCORE.readNote);
    }
    sfx.paper();
    s.overlay = 'note';
  } else if (id === 'safe') {
    if (f.safeOpen) {
      sfx.click();
      say(s, 'The safe stands open and empty. Lock 1 of 3, done.');
    } else {
      sfx.keypad();
      s.keypadEntry = '';
      s.overlay = 'keypad';
    }
  } else if (id === 'door') {
    if (f.workshopOpen) {
      goChamber(1, 'Chamber II — the Workshop. Gears, oil and patience.');
    } else if (needSelected('ironkey', 'unlock the workshop door')) {
      f.workshopOpen = true;
      takeItem(s, 'ironkey');
      advanceStage(s, 5);
      addScore(s, SCORE.enterWorkshop);
      sfx.unlock();
      goChamber(1, 'The Iron Key turns. Chamber II — the Workshop. (+150)');
    }
  } else if (id === 'lamp') {
    f.lampLit = !f.lampLit;
    sfx.click();
    say(s, f.lampLit ? 'The lamp flares back to life. Better.' : 'Darkness, briefly. The clock still says 11:47 in your memory.');
  }
}

function clickWorkshop(id) {
  const f = s.flags;
  if (id === 'blueprint') {
    if (f.benchAwake) {
      sfx.paper();
      s.overlay = 'blueprint';
    } else {
      sfx.click();
      say(s, 'A blueprint, but the corner with the dial order is in shadow. It needs light — power.');
    }
  } else if (id === 'pegboard') {
    sfx.click();
    say(s, 'Wrenches, calipers, a hammer labelled "for stubborn gears". You take nothing.');
  } else if (id === 'vent') {
    if (!f.ventOpen) {
      if (needSelected('screwdriver', 'unscrew the vent panel')) {
        f.ventOpen = true;
        advanceStage(s, 6);
        addScore(s, SCORE.openVent);
        sfx.creak();
        say(s, 'Four screws later, the vent swings open. Something copper glints inside. (+150)');
      }
    } else if (!hasItem(s, 'fuse') && !f.fusePlaced) {
      giveItem(s, 'fuse');
      addScore(s, SCORE.findItem);
      sfx.pickup();
      say(s, 'A Copper Fuse, hidden in the vent. The bench will want this. (+100)');
    } else {
      sfx.click();
      say(s, 'The vent is empty now, save for dust bunnies with engineering degrees.');
    }
  } else if (id === 'bench') {
    if (s.selected === 'gear' && !f.gearPlaced) {
      f.gearPlaced = true;
      takeItem(s, 'gear');
      sfx.clunk();
      if (!checkBenchAwake()) say(s, 'The Brass Gear seats with a satisfying clunk. The bench still needs more.');
    } else if (s.selected === 'fuse' && !f.fusePlaced) {
      f.fusePlaced = true;
      takeItem(s, 'fuse');
      sfx.click();
      if (!checkBenchAwake()) say(s, 'The Copper Fuse clicks home. Almost a machine again.');
    } else if (s.selected === 'oilcan') {
      say(s, 'Oil belongs on the rusty crank, to the right of the bench.');
      sfx.click();
    } else {
      sfx.click();
      const missing = [
        !f.oiled && 'oil on the crank',
        !f.gearPlaced && 'the brass gear',
        !f.fusePlaced && 'the copper fuse',
      ].filter(Boolean);
      say(s, f.benchAwake
        ? 'The bench hums contentedly. The dials are lit, the blueprint readable.'
        : `The bench is dead. It needs: ${missing.join(', ')}.`);
    }
  } else if (id === 'crank') {
    if (f.oiled) {
      sfx.click();
      say(s, f.benchAwake ? 'The crank spins freely now, driving the whole bench.' : 'Oiled and ready. It still needs gear and fuse before it will turn.');
    } else if (needSelected('oilcan', 'oil the rusty crank')) {
      f.oiled = true;
      takeItem(s, 'oilcan');
      sfx.creak();
      if (!checkBenchAwake()) say(s, 'Oil seeps into the rust. The crank sighs — it can move again.');
    }
  } else if (id === 'cabinet') {
    if (f.cabinetOpen) {
      sfx.click();
      say(s, 'The cabinet stands open. The vault passage waits on the right.');
    } else if (!f.benchAwake) {
      sfx.locked();
      say(s, 'Three symbol dials, dark and stiff. Without power they will not turn true.');
    } else {
      sfx.dial();
      s.overlay = 'dial';
    }
  } else if (id === 'door') {
    if (f.cabinetOpen) {
      if (!f.vaultReached) {
        f.vaultReached = true;
        addScore(s, SCORE.enterVault);
      }
      goChamber(2, 'Chamber III — the Vault Door. One key. Three turns. (+150)');
    } else {
      sfx.locked();
      say(s, 'The vault passage is barred by the dial cabinet\'s lock. Open it first.');
    }
  } else if (id === 'bulb') {
    sfx.click();
    say(s, f.benchAwake ? 'The bulb burns bright and steady.' : 'A dead bulb. The bench generator feeds it — if the bench ever wakes.');
  }
}

function clickVault(id) {
  const f = s.flags;
  if (id === 'plaque') {
    sfx.chime();
    say(s, '"THE CLOCKMAKER\'S VAULT — wound nightly, opened rarely, escaped never. Yet."');
  } else if (id === 'candles') {
    sfx.click();
    say(s, 'Candlelight, patient as ever. The flames lean toward the door, as if listening.');
  } else if (id === 'gears') {
    sfx.creak();
    say(s, 'Wall gears, turning slow as years. They are counting something. Probably you.');
  } else if (id === 'keyhole') {
    if (f.keyInserted) {
      sfx.click();
      say(s, 'The Brass Key sits in the lock, humming. Now the great wheel — three turns.');
    } else if (needSelected('brasskey', 'unlock the vault door')) {
      f.keyInserted = true;
      takeItem(s, 'brasskey');
      sfx.unlock();
      say(s, 'The Brass Key slides in and turns itself a quarter-turn. Now the wheel!', 5.5);
      announce('Brass key inserted. Turn the great wheel three times.');
    }
  } else if (id === 'wheel' || id === 'vaultdoor') {
    turnWheel();
  }
}

function clickHotspot(id) {
  if (s.chamber === 0) clickStudy(id);
  else if (s.chamber === 1) clickWorkshop(id);
  else clickVault(id);
}

function pressButton(id) {
  if (id === 'start') {
    resetState(s);
    sfx.unlock();
    announce('The Clockmaker\'s Vault. Chamber one, the Study.');
  } else if (id === 'help') {
    s.overlay = 'help';
    sfx.paper();
  } else if (id === 'close') {
    s.overlay = null;
    sfx.click();
  } else if (id === 'again') {
    resetState(s);
    sfx.unlock();
  } else if (id === 'hint') {
    if (useHint(s)) sfx.hint();
  } else if (id === 'pause') {
    if (s.screen === 'play') {
      s.paused = !s.paused;
      s.overlay = s.paused ? 'pause' : null;
      sfx.click();
    }
  } else if (id === 'resume') {
    s.paused = false;
    s.overlay = null;
    sfx.click();
  } else if (id === 'mute') {
    s.muted = !s.muted;
    setMuted(s.muted);
    if (!s.muted) sfx.click();
    say(s, s.muted ? 'Sound off. The ticking stops — or does it?' : 'Sound on. Tick. Tock.');
  } else if (id === 'restart') {
    resetState(s);
    sfx.creak();
  } else if (id.startsWith('key:')) {
    const k = id.slice(4);
    if (k === 'C') {
      s.keypadEntry = '';
      sfx.keypad();
    } else if (k === '⏎') {
      submitKeypad();
    } else if (s.keypadEntry.length < 4) {
      s.keypadEntry += k;
      sfx.keypad();
      if (s.keypadEntry.length === 4) setTimeout(submitKeypad, 260);
    }
  } else if (id.startsWith('dial:')) {
    const i = Number(id.slice(5));
    s.dials[i] = (s.dials[i] + 1) % DIAL_SYMBOLS.length;
    sfx.dial();
  } else if (id === 'dialopen') {
    submitDials();
  }
}

function onClick(x, y) {
  initAudio();
  s.clicks += 1;
  if (s.screen !== 'play' || s.overlay || s.paused) {
    const b = hitButton(overlayButtons(s), x, y);
    if (b) pressButton(b.id);
    return;
  }
  const hud = hitButton(hudButtons(s), x, y);
  if (hud) { pressButton(hud.id); return; }
  for (let i = 0; i < INV_SLOTS; i++) {
    if (hit(invSlot(i), x, y)) {
      const id = s.inventory[i];
      if (id) {
        s.selected = s.selected === id ? null : id;
        sfx.click();
        if (id === 'note' && s.selected) s.overlay = 'note';
        else if (s.selected) say(s, `${ITEMS[id].name} selected. ${ITEMS[id].hint}`);
      }
      return;
    }
  }
  const spot = findHotspot(x, y);
  if (spot) clickHotspot(spot.id);
  else {
    s.selected = null;
    sfx.click();
  }
}

function onHover(x, y) {
  if (s.screen !== 'play' || s.overlay || s.paused) { hoverSpot = null; return; }
  const spot = findHotspot(x, y);
  if (spot && spot !== hoverSpot) sfx.hover();
  hoverSpot = spot;
  canvas.style.cursor = spot ? 'pointer' : 'default';
}

function onKey(key, event) {
  initAudio();
  const k = key.toLowerCase();
  if (k === 'escape') {
    if (s.overlay && s.overlay !== 'pause') s.overlay = null;
    else if (s.paused) pressButton('resume');
    return;
  }
  if (s.screen === 'title' && (key === 'Enter' || key === ' ')) { pressButton('start'); return; }
  if ((s.screen === 'win' || s.screen === 'lose') && key === 'Enter') { pressButton('again'); return; }
  if (s.overlay === 'keypad') {
    if (/^[0-9]$/.test(key)) pressButton(`key:${key}`);
    else if (key === 'Enter') submitKeypad();
    else if (key === 'Backspace') { s.keypadEntry = s.keypadEntry.slice(0, -1); sfx.keypad(); }
    return;
  }
  if (k === 'h') pressButton('hint');
  else if (k === 'p') pressButton('pause');
  else if (k === 'm') pressButton('mute');
  else if (/^[1-8]$/.test(key) && s.screen === 'play' && !s.overlay) {
    const id = s.inventory[Number(key) - 1];
    if (id) {
      s.selected = s.selected === id ? null : id;
      sfx.click();
      if (id === 'note' && s.selected) s.overlay = 'note';
      else if (s.selected) say(s, `${ITEMS[id].name} selected. ${ITEMS[id].hint}`);
    }
  }
  if (key === ' ') event.preventDefault();
}

// Deterministic screenshot states: real renders of the game code, posed
// mid-action so the cover shows room, locks, inventory and HUD at once.
function applyShot(name) {
  s.animT = 2.4;
  if (name === 'title') {
    s.screen = 'title';
    s.chamber = 0;
  } else if (name === 'cover') {
    resetState(s);
    s.inventory = ['screwdriver', 'note', 'oilcan'];
    s.selected = 'note';
    s.flags.drawerOpen = true;
    s.flags.noteRead = true;
    s.flags.oilTaken = true;
    s.flags.clockSeen = true;
    s.stage = 3;
    s.score = 650;
    s.timeLeft = 11 * 60 + 47;
    s.overlay = 'keypad';
    s.keypadEntry = '11';
    s.animT = 2.4;
    s.message = '';
  } else if (name === 'play') {
    resetState(s);
    s.chamber = 1;
    s.inventory = ['screwdriver', 'note'];
    s.flags.drawerOpen = true;
    s.flags.noteRead = true;
    s.flags.oilTaken = true;
    s.flags.safeOpen = true;
    s.flags.workshopOpen = true;
    s.flags.ventOpen = true;
    s.flags.oiled = true;
    s.flags.gearPlaced = true;
    s.flags.fusePlaced = true;
    s.flags.benchAwake = true;
    s.dials = [1, 2, 0]; // MOON · GEAR · SUN — one turn from the answer
    s.stage = 7;
    s.score = 1450;
    s.timeLeft = 8 * 60 + 32;
    s.overlay = 'dial';
    s.animT = 2.4;
    say(s, 'MOON · GEAR · … the blueprint said KEY.', 60);
  } else if (name === 'win') {
    resetState(s);
    s.chamber = 2;
    s.inventory = ['screwdriver', 'note'];
    Object.assign(s.flags, {
      drawerOpen: true, noteRead: true, oilTaken: true, safeOpen: true,
      workshopOpen: true, ventOpen: true, oiled: true, gearPlaced: true,
      fusePlaced: true, benchAwake: true, cabinetOpen: true,
      vaultReached: true, keyInserted: true, wheelTurns: 3, escaped: true,
    });
    s.stage = 9;
    s.hintsUsed = 1;
    s.hintsLeft = 2;
    s.timeLeft = 6 * 60 + 24;
    s.score = 2380;
    s.screen = 'win';
    s.animT = 2.4;
    s.message = '';
  }
}

if (shotMode) applyShot(shotMode);
attachInput(canvas, { onClick, onHover, onKey });
startAmbientTick(() => (s.screen === 'play' && !s.paused && !shotMode ? s.timeLeft : null));

// Exposed for automated play-testing: real state, real click handler.
window.__vault = {
  state: s,
  clickAt: onClick,
  pressKey: (key) => onKey(key, { preventDefault() {} }),
  hotspots: () => currentHotspots(),
  buttons: () => [...hudButtons(s), ...overlayButtons(s)],
  invSlot,
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) {
    if (!s.paused) s.animT += dt;
    tickTimer(s, dt);
    if (s.keypadShake > 0) s.keypadShake = Math.max(0, s.keypadShake - dt * 2.4);
    if (s.transition > 0) s.transition = Math.max(0, s.transition - dt * 1.8);
  }
  ctx.setTransform(view.scale * view.dpr, 0, 0, view.scale * view.dpr, 0, 0);
  ctx.fillStyle = '#120b06';
  ctx.fillRect(0, 0, W, H);
  drawScene(ctx, s);
  if (s.screen !== 'title') {
    drawHud(ctx, s);
    drawInventory(ctx, s);
    if (!s.overlay && s.screen === 'play') drawHotspotHighlight(ctx, hoverSpot, s);
    if (s.screen === 'play') drawMessage(ctx, s);
  }
  drawOverlay(ctx, s);
  if (s.transition > 0) {
    ctx.fillStyle = `rgba(8,5,3,${s.transition * 0.85})`;
    ctx.fillRect(0, 0, W, H);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
