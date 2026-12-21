// hud.js — everything that frames the room: top HUD (chamber, countdown,
// score, hint/pause/mute/restart), the inventory bar, message toasts, and the
// overlays — title, how-to-play, clue notes, keypad, symbol dials, pause,
// win and lose screens. Button geometry lives here so input.js clicks exactly
// what is drawn.

import {
  W, H, HUD_H, INV_Y, CHAMBERS, ITEMS, NOTE_TEXT, BLUEPRINT_TEXT,
  DIAL_SYMBOLS, PALETTE as P,
} from './config.js';
import { formatClock, starRating } from './state.js';
import { rr, text, drawGear, drawSymbol, drawItemIcon } from './scene.js';

export const INV_SLOTS = 8;
export function invSlot(i) {
  const slotW = 112, gap = 10;
  const x0 = 196; // leaves the left strip free for the INVENTORY label
  return { x: x0 + i * (slotW + gap), y: INV_Y + 14, w: slotW, h: 66 };
}

function button(ctx, b, { active = false, danger = false } = {}) {
  ctx.fillStyle = active ? P.brass : 'rgba(38,26,16,0.92)';
  rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.fill();
  ctx.strokeStyle = danger ? '#c86a5a' : P.brass;
  ctx.lineWidth = 1.8; rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, {
    size: b.size || 16, color: active ? P.ink : P.cream, weight: 'bold',
  });
}

export function hudButtons(s) {
  return [
    { id: 'hint', x: 838, y: 13, w: 118, h: 38, label: `HINT ×${s.hintsLeft}` },
    { id: 'pause', x: 966, y: 13, w: 92, h: 38, label: s.paused ? '▶ RESUME' : '❚❚ PAUSE', size: 14 },
    { id: 'mute', x: 1068, y: 13, w: 92, h: 38, label: s.muted ? '🔇 MUTED' : '🔊 SOUND', size: 14 },
    { id: 'restart', x: 1170, y: 13, w: 96, h: 38, label: '↺ RESTART', size: 14 },
  ];
}

export function drawHud(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, HUD_H);
  g.addColorStop(0, '#2c1e10'); g.addColorStop(1, '#1a120a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = P.brass; ctx.fillRect(0, HUD_H - 2, W, 2);
  drawGear(ctx, 38, 32, 19, 10, s.animT * 0.5, P.brass, '#241812');
  text(ctx, CHAMBERS[s.chamber].name, 70, 25, { size: 19, color: P.brassBright, weight: 'bold', align: 'left', spacing: 1 });
  text(ctx, `${CHAMBERS[s.chamber].sub} · puzzles ${s.stage}/9 · locks ${locksOpened(s)}/3`, 70, 47,
    { size: 13.5, color: P.parchment, align: 'left' });
  // countdown — the vault clock
  const urgent = s.timeLeft < 60 && s.screen === 'play';
  const pulse = urgent ? 0.6 + 0.4 * Math.sin(s.animT * 8) : 1;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = urgent ? '#4a1710' : '#14100a';
  rr(ctx, 512, 8, 150, 48, 10); ctx.fill();
  ctx.strokeStyle = urgent ? '#e06a4a' : P.brass; ctx.lineWidth = 2;
  rr(ctx, 512, 8, 150, 48, 10); ctx.stroke();
  text(ctx, `⏳ ${formatClock(s.timeLeft)}`, 587, 33, {
    size: 29, color: urgent ? '#ffb09a' : P.cream, weight: 'bold', font: 'ui-monospace, Menlo, monospace',
  });
  ctx.restore();
  text(ctx, 'SCORE', 716, 20, { size: 12, color: P.parchment, spacing: 2 });
  text(ctx, String(s.score), 716, 44, { size: 24, color: P.brassBright, weight: 'bold' });
  for (const b of hudButtons(s)) button(ctx, b, { active: b.id === 'hint' && s.hintsLeft > 0 });
}

export function locksOpened(s) {
  return (s.flags.safeOpen ? 1 : 0) + (s.flags.cabinetOpen ? 1 : 0) + (s.flags.escaped ? 1 : 0);
}

export function drawInventory(ctx, s) {
  const g = ctx.createLinearGradient(0, INV_Y, 0, H);
  g.addColorStop(0, '#241812'); g.addColorStop(1, '#120b06');
  ctx.fillStyle = g; ctx.fillRect(0, INV_Y, W, H - INV_Y);
  ctx.fillStyle = P.brass; ctx.fillRect(0, INV_Y, W, 2);
  text(ctx, '🎒 INVENTORY', 22, INV_Y + 26, { size: 15, color: P.brassBright, weight: 'bold', spacing: 1, align: 'left' });
  text(ctx, 'click item, then click', 22, INV_Y + 50, { size: 12.5, color: '#b09a7a', align: 'left' });
  text(ctx, 'where to use it · 1–8', 22, INV_Y + 68, { size: 12.5, color: '#b09a7a', align: 'left' });
  for (let i = 0; i < INV_SLOTS; i++) {
    const slot = invSlot(i);
    const id = s.inventory[i];
    const selected = id && s.selected === id;
    ctx.fillStyle = selected ? 'rgba(201,151,63,0.32)' : 'rgba(255,235,200,0.06)';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 10); ctx.fill();
    ctx.strokeStyle = selected ? P.brassBright : 'rgba(201,151,63,0.45)';
    ctx.lineWidth = selected ? 3 : 1.6;
    if (selected) { ctx.shadowColor = 'rgba(255,190,90,0.9)'; ctx.shadowBlur = 16; }
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 10); ctx.stroke();
    ctx.shadowBlur = 0;
    text(ctx, String(i + 1), slot.x + 13, slot.y + 13, { size: 12, color: '#b09a7a', weight: 'bold' });
    if (id) {
      drawItemIcon(ctx, id, slot.x + slot.w / 2, slot.y + 27, 42);
      text(ctx, ITEMS[id].name, slot.x + slot.w / 2, slot.y + 56, {
        size: 13.5, color: selected ? P.brassBright : P.cream, weight: 'bold',
      });
    }
  }
}

export function drawMessage(ctx, s) {
  if (!s.message || s.animT > s.messageUntil) return;
  ctx.font = '600 19px Georgia, serif';
  const tw = Math.min(1080, ctx.measureText(s.message).width + 48);
  const x = (W - tw) / 2, y = INV_Y - 52;
  ctx.fillStyle = 'rgba(20,13,7,0.93)';
  rr(ctx, x, y, tw, 42, 21); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 1.8; rr(ctx, x, y, tw, 42, 21); ctx.stroke();
  text(ctx, s.message, W / 2, y + 22, { size: 19, color: P.cream, weight: '600' });
}

function dim(ctx, alpha = 0.62) {
  ctx.fillStyle = `rgba(8,5,3,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function panel(ctx, x, y, w, h, fill = '#2c1e10') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 10;
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 2.5; rr(ctx, x, y, w, h, 16); ctx.stroke();
}

export function overlayButtons(s) {
  if (s.screen === 'title') {
    return [
      { id: 'start', x: W / 2 - 170, y: 512, w: 340, h: 64, label: '▶  ENTER THE VAULT', size: 23 },
      { id: 'help', x: W / 2 - 170, y: 592, w: 340, h: 48, label: 'HOW TO PLAY', size: 18 },
    ];
  }
  if (s.screen === 'win' || s.screen === 'lose') {
    return [{ id: 'again', x: W / 2 - 160, y: 596, w: 320, h: 58, label: '↺  PLAY AGAIN', size: 21 }];
  }
  if (s.overlay === 'keypad') {
    const btns = [];
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'];
    keys.forEach((k, i) => {
      btns.push({
        id: `key:${k}`,
        x: W / 2 - 132 + (i % 3) * 92,
        y: 348 + Math.floor(i / 3) * 76,
        w: 80, h: 64, label: k, size: 27,
      });
    });
    btns.push({ id: 'close', x: W / 2 + 196, y: 168, w: 44, h: 44, label: '✕', size: 20 });
    return btns;
  }
  if (s.overlay === 'dial') {
    return [
      { id: 'dial:0', x: W / 2 - 252, y: 300, w: 148, h: 148, label: '' },
      { id: 'dial:1', x: W / 2 - 74, y: 300, w: 148, h: 148, label: '' },
      { id: 'dial:2', x: W / 2 + 104, y: 300, w: 148, h: 148, label: '' },
      { id: 'dialopen', x: W / 2 - 150, y: 508, w: 300, h: 58, label: 'TURN & OPEN', size: 21 },
      { id: 'close', x: W / 2 + 292, y: 176, w: 44, h: 44, label: '✕', size: 20 },
    ];
  }
  if (s.overlay === 'pause') {
    return [
      { id: 'resume', x: W / 2 - 150, y: 392, w: 300, h: 56, label: '▶ RESUME', size: 20 },
      { id: 'restart', x: W / 2 - 150, y: 464, w: 300, h: 56, label: '↺ RESTART', size: 20 },
    ];
  }
  if (s.overlay) {
    return [{ id: 'close', x: W / 2 - 110, y: 600, w: 220, h: 50, label: 'CLOSE  (Esc)', size: 17 }];
  }
  return [];
}

export function drawTitle(ctx, s) {
  dim(ctx, 0.52);
  drawGear(ctx, 118, 168, 58, 12, s.animT * 0.25, 'rgba(201,151,63,0.75)', 'rgba(20,13,7,0.6)');
  drawGear(ctx, 1168, 636, 72, 12, -s.animT * 0.2, 'rgba(201,151,63,0.6)', 'rgba(20,13,7,0.6)');
  drawGear(ctx, 1130, 150, 40, 10, s.animT * 0.4, 'rgba(240,196,106,0.7)', 'rgba(20,13,7,0.6)');
  // soft dark backdrop so the title reads over the busy room
  ctx.fillStyle = 'rgba(14,9,5,0.55)';
  rr(ctx, 150, 104, W - 300, 252, 24); ctx.fill();
  text(ctx, 'THE CLOCKMAKER\'S', W / 2, 168, { size: 64, color: P.cream, weight: 'bold', spacing: 3 });
  text(ctx, 'VAULT', W / 2, 246, { size: 96, color: P.brassBright, weight: 'bold', spacing: 22 });
  text(ctx, 'One room. Three locks. Fifteen minutes before the vault seals forever.', W / 2, 322,
    { size: 23, color: P.parchment });
  // scope numbers, readable at a glance
  const chips = ['3 CHAMBERS', '9 PUZZLES', '3 LOCKS', '15:00 ON THE CLOCK'];
  const chipW = 252, gap = 18, total = chips.length * chipW + (chips.length - 1) * gap;
  chips.forEach((chip, i) => {
    const x = (W - total) / 2 + i * (chipW + gap);
    ctx.fillStyle = 'rgba(24,16,8,0.9)'; rr(ctx, x, 368, chipW, 54, 27); ctx.fill();
    ctx.strokeStyle = P.brass; ctx.lineWidth = 2; rr(ctx, x, 368, chipW, 54, 27); ctx.stroke();
    text(ctx, chip, x + chipW / 2, 396, { size: 21, color: P.brassBright, weight: 'bold', spacing: 1 });
  });
  text(ctx, 'Study → Workshop → Vault Door · keypad safe · symbol dials · brass key', W / 2, 462,
    { size: 19, color: P.cream });
  for (const b of overlayButtons(s)) button(ctx, b, { active: b.id === 'start' });
  text(ctx, 'Mouse to explore · H hint · P pause · M mute · 1–8 inventory', W / 2, 692, { size: 16, color: '#cbb894' });
}

export function drawHelp(ctx, s) {
  dim(ctx, 0.72);
  panel(ctx, W / 2 - 420, 120, 840, 520);
  text(ctx, 'HOW TO PLAY', W / 2, 172, { size: 36, color: P.brassBright, weight: 'bold', spacing: 3 });
  const lines = [
    'You are locked in the clockmaker\'s house. Escape through',
    'three chambers before the 15:00 vault clock runs out.',
    '',
    '🖱  Click glowing hotspots to search, read and open.',
    '🎒  Found items go to your inventory. Click an item to',
    '     select it, then click where you want to use it.',
    '🔢  Lock 1: a keypad safe. Its code is hidden in plain sight.',
    '☾   Lock 2: rotary symbol dials, ordered by a blueprint.',
    '🗝  Lock 3: the brass key — then turn the great wheel 3×.',
    '',
    'Wrong codes cost 15 seconds. Hints (H) cost 150 score,',
    'and you only get three. P pauses, M mutes, Esc closes.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, W / 2 - 330, 226 + i * 30, { size: 20, color: P.cream, align: 'left' });
  });
  for (const b of overlayButtons(s)) button(ctx, b);
}

function drawNote(ctx, s, lines, title) {
  dim(ctx, 0.66);
  ctx.save();
  ctx.translate(W / 2, 386); ctx.rotate(-0.012);
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 30;
  ctx.fillStyle = P.parchment; rr(ctx, -330, -238, 660, 430, 8); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#a8843f'; ctx.lineWidth = 3; rr(ctx, -330, -238, 660, 430, 8); ctx.stroke();
  text(ctx, title, 0, -196, { size: 17, color: '#7a5a24', weight: 'bold', spacing: 2 });
  lines.forEach((line, i) => {
    text(ctx, line, 0, -148 + i * 36, {
      size: i === 0 ? 20 : 23, color: '#3a2a14', weight: i === 0 ? 'bold' : 'normal',
    });
  });
  ctx.restore();
  for (const b of overlayButtons(s)) button(ctx, b);
}

export function drawKeypad(ctx, s) {
  dim(ctx, 0.4);
  const shake = s.keypadShake > 0 ? Math.sin(s.animT * 60) * 7 * s.keypadShake : 0;
  ctx.save();
  ctx.translate(shake, 0);
  panel(ctx, W / 2 - 230, 150, 460, 520, '#232a30');
  text(ctx, '🔢 KEYPAD SAFE', W / 2, 196, { size: 30, color: P.brassBright, weight: 'bold', spacing: 2 });
  text(ctx, 'Four digits. The room already told you.', W / 2, 232, { size: 17, color: P.parchment });
  // display
  ctx.fillStyle = '#0e1a12'; rr(ctx, W / 2 - 150, 256, 300, 66, 10); ctx.fill();
  ctx.strokeStyle = '#7fae5a'; ctx.lineWidth = 2; rr(ctx, W / 2 - 150, 256, 300, 66, 10); ctx.stroke();
  const shown = (s.keypadEntry + '····').slice(0, 4).split('').join('  ');
  text(ctx, shown, W / 2, 290, {
    size: 42, color: '#a8e6a8', weight: 'bold', font: 'ui-monospace, Menlo, monospace',
  });
  for (const b of overlayButtons(s)) {
    if (b.id === 'close') { button(ctx, b); continue; }
    const isEnter = b.label === '⏎';
    button(ctx, b, { active: isEnter });
  }
  text(ctx, 'Wrong code: −15 seconds', W / 2, 648, { size: 15, color: '#e0a184' });
  ctx.restore();
}

export function drawDial(ctx, s) {
  dim(ctx, 0.4);
  panel(ctx, W / 2 - 360, 158, 720, 452, '#2c1e10');
  text(ctx, '☾  SYMBOL DIALS  ⚙', W / 2, 208, { size: 32, color: P.brassBright, weight: 'bold', spacing: 2 });
  text(ctx, 'Click each dial to turn it. The blueprint knows the order.', W / 2, 248, { size: 18, color: P.parchment });
  for (const b of overlayButtons(s)) {
    if (b.id.startsWith('dial:')) {
      const i = Number(b.id.slice(5));
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      ctx.fillStyle = '#1c1410'; ctx.beginPath(); ctx.arc(cx, cy, 70, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = P.brassBright; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 70, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < DIAL_SYMBOLS.length; k++) {
        const a = (k / DIAL_SYMBOLS.length) * Math.PI * 2 - Math.PI / 2;
        ctx.fillStyle = k === s.dials[i] ? P.brassBright : 'rgba(240,196,106,0.4)';
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58, 4, 0, Math.PI * 2); ctx.fill();
      }
      drawSymbol(ctx, DIAL_SYMBOLS[s.dials[i]], cx, cy - 8, 72, P.brassBright);
      text(ctx, DIAL_SYMBOLS[s.dials[i]], cx, cy + 48, { size: 18, color: P.cream, weight: 'bold', spacing: 2 });
      text(ctx, '↻', cx + 52, cy - 52, { size: 24, color: P.parchment });
    } else {
      button(ctx, b, { active: b.id === 'dialopen' });
    }
  }
}

export function drawPause(ctx, s) {
  dim(ctx, 0.7);
  panel(ctx, W / 2 - 260, 220, 520, 330);
  text(ctx, '❚❚ PAUSED', W / 2, 292, { size: 42, color: P.brassBright, weight: 'bold', spacing: 3 });
  text(ctx, `The vault clock holds at ${formatClock(s.timeLeft)}.`, W / 2, 342, { size: 20, color: P.cream });
  for (const b of overlayButtons(s)) button(ctx, b, { active: b.id === 'resume' });
}

export function drawWin(ctx, s) {
  dim(ctx, 0.2);
  panel(ctx, W / 2 - 340, 150, 680, 510, 'rgba(36,24,12,0.94)');
  text(ctx, '🗝  YOU ESCAPED!', W / 2, 222, { size: 52, color: P.brassBright, weight: 'bold', spacing: 2 });
  text(ctx, 'The vault door swings open on the dawn. The clockmaker tips his hat.', W / 2, 272, { size: 20, color: P.cream });
  const stars = starRating(s);
  for (let i = 0; i < 3; i++) {
    const x = W / 2 + (i - 1) * 104, y = 348;
    const lit = i < stars;
    ctx.save();
    if (lit) { ctx.shadowColor = 'rgba(255,205,110,0.95)'; ctx.shadowBlur = 26; }
    drawSymbol(ctx, 'STAR', x, y, 84, lit ? '#ffd166' : 'rgba(200,180,150,0.28)');
    ctx.restore();
  }
  const rows = [
    ['Time remaining', formatClock(s.timeLeft)],
    ['Hints used', `${s.hintsUsed} / 3`],
    ['Wrong codes', String(s.wrongCodes)],
    ['FINAL SCORE', String(s.score)],
  ];
  rows.forEach(([k, v], i) => {
    const y = 428 + i * 40;
    text(ctx, k, W / 2 - 190, y, { size: i === 3 ? 23 : 20, color: P.parchment, align: 'left', weight: i === 3 ? 'bold' : 'normal' });
    text(ctx, v, W / 2 + 190, y, { size: i === 3 ? 27 : 20, color: i === 3 ? P.brassBright : P.cream, align: 'right', weight: 'bold' });
  });
  for (const b of overlayButtons(s)) button(ctx, b, { active: true });
}

export function drawLose(ctx, s) {
  dim(ctx, 0.74);
  panel(ctx, W / 2 - 380, 170, 760, 490, 'rgba(30,16,12,0.97)');
  text(ctx, '⏳  SEALED IN', W / 2, 248, { size: 52, color: '#e08a6a', weight: 'bold', spacing: 2 });
  text(ctx, 'The vault clock runs out. Somewhere, a gear settles into silence.', W / 2, 302, { size: 20, color: P.cream });
  text(ctx, `You solved ${s.stage} of 9 puzzles and opened ${locksOpened(s)} of 3 locks.`, W / 2, 356, { size: 22, color: P.parchment });
  text(ctx, `Score ${s.score} · Chamber ${s.chamber + 1} of 3`, W / 2, 402, { size: 20, color: P.cream });
  text(ctx, 'The clues were all in plain sight. They still are.', W / 2, 466, { size: 19, color: P.brassBright });
  for (const b of overlayButtons(s)) button(ctx, b, { active: true });
}

export function drawOverlay(ctx, s) {
  if (s.screen === 'title') {
    if (s.overlay === 'help') drawHelp(ctx, s);
    else drawTitle(ctx, s);
    return;
  }
  if (s.screen === 'win') { drawWin(ctx, s); return; }
  if (s.screen === 'lose') { drawLose(ctx, s); return; }
  if (s.overlay === 'note') drawNote(ctx, s, NOTE_TEXT, 'CLUE — THE TORN NOTE');
  else if (s.overlay === 'blueprint') drawNote(ctx, s, BLUEPRINT_TEXT, 'CLUE — THE BLUEPRINT');
  else if (s.overlay === 'keypad') drawKeypad(ctx, s);
  else if (s.overlay === 'dial') drawDial(ctx, s);
  else if (s.overlay === 'help') drawHelp(ctx, s);
  else if (s.overlay === 'pause' || s.paused) drawPause(ctx, s);
}
