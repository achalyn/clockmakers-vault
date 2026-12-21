// scene.js — the room itself, drawn entirely in code: warm lamp light on wood
// and brass, three chambers (Study, Workshop, Vault Door), dust in the air.
// No image assets anywhere; every book, gear and candle is a canvas path.

import { W, H, HUD_H, INV_Y, PALETTE as P, CLOCK_HOUR, CLOCK_MINUTE, DIAL_SYMBOLS } from './config.js';
import { makeRng } from './state.js';

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function text(ctx, str, x, y, { size = 18, color = P.cream, font = 'Georgia, serif', align = 'center', weight = 'normal', spacing = 0 } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (spacing && 'letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(str, x, y);
  if (spacing && 'letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function glow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

export function drawGear(ctx, x, y, radius, teeth, angle, color, holeColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const r1 = radius;
    const r2 = radius * 0.82;
    ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
    ctx.lineTo(Math.cos(a + step * 0.28) * r1, Math.sin(a + step * 0.28) * r1);
    ctx.lineTo(Math.cos(a + step * 0.52) * r1, Math.sin(a + step * 0.52) * r1);
    ctx.lineTo(Math.cos(a + step * 0.8) * r2, Math.sin(a + step * 0.8) * r2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = holeColor;
  ctx.beginPath(); ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = radius * 0.13;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * radius * 0.3, Math.sin(a) * radius * 0.3);
    ctx.lineTo(Math.cos(a) * radius * 0.78, Math.sin(a) * radius * 0.78);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawSymbol(ctx, symbol, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.lineCap = 'round';
  if (symbol === 'SUN') {
    ctx.beginPath(); ctx.arc(x, y, size * 0.32, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * size * 0.44, y + Math.sin(a) * size * 0.44);
      ctx.lineTo(x + Math.cos(a) * size * 0.62, y + Math.sin(a) * size * 0.62);
      ctx.stroke();
    }
  } else if (symbol === 'MOON') {
    ctx.beginPath();
    ctx.arc(x, y, size * 0.5, Math.PI * 0.35, Math.PI * 1.65);
    ctx.arc(x + size * 0.34, y, size * 0.4, Math.PI * 1.5, Math.PI * 0.5, true);
    ctx.closePath(); ctx.fill();
  } else if (symbol === 'GEAR') {
    drawGear(ctx, x, y, size * 0.55, 8, 0.3, color, 'rgba(0,0,0,0.35)');
  } else if (symbol === 'KEY') {
    ctx.beginPath(); ctx.arc(x - size * 0.28, y, size * 0.26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - size * 0.05, y); ctx.lineTo(x + size * 0.55, y);
    ctx.moveTo(x + size * 0.34, y); ctx.lineTo(x + size * 0.34, y + size * 0.3);
    ctx.moveTo(x + size * 0.55, y); ctx.lineTo(x + size * 0.55, y + size * 0.36);
    ctx.stroke();
  } else if (symbol === 'STAR') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? size * 0.58 : size * 0.25;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  } else if (symbol === 'BELL') {
    ctx.beginPath();
    ctx.moveTo(x - size * 0.42, y + size * 0.34);
    ctx.quadraticCurveTo(x - size * 0.4, y - size * 0.42, x, y - size * 0.5);
    ctx.quadraticCurveTo(x + size * 0.4, y - size * 0.42, x + size * 0.42, y + size * 0.34);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + size * 0.48, size * 0.13, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Inventory icons, drawn small and readable at a glance.
export function drawItemIcon(ctx, id, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const u = size / 40;
  ctx.lineCap = 'round';
  if (id === 'screwdriver') {
    ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 5 * u;
    ctx.beginPath(); ctx.moveTo(-4 * u, 4 * u); ctx.lineTo(15 * u, -15 * u); ctx.stroke();
    ctx.strokeStyle = P.red; ctx.lineWidth = 10 * u;
    ctx.beginPath(); ctx.moveTo(-15 * u, 15 * u); ctx.lineTo(-3 * u, 3 * u); ctx.stroke();
  } else if (id === 'note') {
    ctx.fillStyle = P.parchment;
    rr(ctx, -13 * u, -16 * u, 26 * u, 32 * u, 2 * u); ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,32,0.7)'; ctx.lineWidth = 1.6 * u;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-8 * u, (-8 + i * 6) * u);
      ctx.lineTo((8 - (i % 2) * 4) * u, (-8 + i * 6) * u);
      ctx.stroke();
    }
  } else if (id === 'oilcan') {
    ctx.fillStyle = P.teal;
    rr(ctx, -12 * u, -4 * u, 24 * u, 20 * u, 4 * u); ctx.fill();
    ctx.strokeStyle = P.brassBright; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.moveTo(2 * u, -4 * u); ctx.lineTo(14 * u, -17 * u); ctx.stroke();
    ctx.fillStyle = P.brassBright;
    ctx.beginPath(); ctx.arc(-6 * u, -8 * u, 4 * u, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'ironkey' || id === 'brasskey') {
    const c = id === 'brasskey' ? P.brassBright : '#b9bec8';
    ctx.strokeStyle = c; ctx.lineWidth = 4.5 * u;
    ctx.beginPath(); ctx.arc(-10 * u, -8 * u, 8 * u, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4 * u, -2 * u); ctx.lineTo(14 * u, 16 * u);
    ctx.moveTo(8 * u, 10 * u); ctx.lineTo(15 * u, 6 * u);
    ctx.moveTo(13 * u, 15 * u); ctx.lineTo(18 * u, 10 * u);
    ctx.stroke();
  } else if (id === 'gear') {
    drawGear(ctx, 0, 0, 17 * u, 10, 0.4, P.brass, 'rgba(0,0,0,0.4)');
  } else if (id === 'fuse') {
    ctx.fillStyle = '#d98a4a';
    rr(ctx, -16 * u, -6 * u, 32 * u, 12 * u, 6 * u); ctx.fill();
    ctx.fillStyle = P.cream;
    rr(ctx, -6 * u, -6 * u, 12 * u, 12 * u, 2 * u); ctx.fill();
    ctx.strokeStyle = '#8a4a1e'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.moveTo(-14 * u, 0); ctx.lineTo(14 * u, 0); ctx.stroke();
  }
  ctx.restore();
}

function roomShell(ctx, s, wallA, wallB, floorA) {
  const wall = ctx.createLinearGradient(0, HUD_H, 0, 560);
  wall.addColorStop(0, wallA); wall.addColorStop(1, wallB);
  ctx.fillStyle = wall;
  ctx.fillRect(0, HUD_H, W, INV_Y - HUD_H);
  // wall panelling
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  for (let x = 40; x < W; x += 160) {
    ctx.strokeRect(x, HUD_H + 26, 128, 430);
  }
  ctx.fillStyle = 'rgba(255,190,110,0.05)';
  ctx.fillRect(0, HUD_H + 470, W, 8);
  // floor with perspective planks
  const floor = ctx.createLinearGradient(0, 560, 0, INV_Y);
  floor.addColorStop(0, floorA); floor.addColorStop(1, '#1d1108');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 560, W, INV_Y - 560);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * 90, 560);
    ctx.lineTo(W / 2 + i * 190, INV_Y);
    ctx.stroke();
  }
  for (let y = 588; y < INV_Y; y += 34) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // vignette
  const v = ctx.createRadialGradient(W / 2, 380, 320, W / 2, 400, 900);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, HUD_H, W, INV_Y - HUD_H);
}

const dust = (() => {
  const rng = makeRng(1234);
  return Array.from({ length: 70 }, () => ({ x: rng() * W, y: HUD_H + rng() * 600, r: 0.8 + rng() * 2, p: rng() * Math.PI * 2 }));
})();

function drawDust(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,220,170,0.35)';
  for (const d of dust) {
    const x = d.x + Math.sin(t * 0.24 + d.p) * 14;
    const y = d.y + Math.cos(t * 0.17 + d.p) * 9;
    ctx.globalAlpha = 0.12 + 0.16 * (0.5 + 0.5 * Math.sin(t * 0.8 + d.p));
    ctx.beginPath(); ctx.arc(x, y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function shadow(ctx, x, y, w, alpha = 0.35) {
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath(); ctx.ellipse(x, y, w / 2, w * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawClock(ctx, s) {
  const x = 66, y = 150, w = 118, h = 430;
  shadow(ctx, x + w / 2, y + h + 14, 150);
  ctx.fillStyle = P.woodDark; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.fillStyle = P.wood; rr(ctx, x + 8, y + 8, w - 16, h - 16, 8); ctx.fill();
  // face
  const cx = x + w / 2, cy = y + 78, r = 46;
  ctx.fillStyle = P.brass; ctx.beginPath(); ctx.arc(cx, cy, r + 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.cream; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.ink;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.sin(a) * (r - 10), cy - Math.cos(a) * (r - 10));
    ctx.fillRect(-1.6, -5, 3.2, i % 3 === 0 ? 11 : 7);
    ctx.restore();
  }
  const hourA = ((CLOCK_HOUR % 12) + CLOCK_MINUTE / 60) / 12 * Math.PI * 2;
  const minA = CLOCK_MINUTE / 60 * Math.PI * 2;
  ctx.strokeStyle = P.ink; ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(hourA) * 24, cy - Math.cos(hourA) * 24); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(minA) * 36, cy - Math.cos(minA) * 36); ctx.stroke();
  ctx.fillStyle = P.red; ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, '11:47', cx, cy + r + 22, { size: 17, color: P.brassBright, weight: 'bold' });
  // glass pendulum case — pendulum frozen mid-swing: the house went quiet
  ctx.fillStyle = 'rgba(20,26,34,0.75)'; rr(ctx, x + 24, y + 190, w - 48, 200, 8); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 2; rr(ctx, x + 24, y + 190, w - 48, 200, 8); ctx.stroke();
  const px = cx + 16, py = y + 350;
  ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, y + 196); ctx.lineTo(px, py); ctx.stroke();
  ctx.fillStyle = P.brassBright; ctx.beginPath(); ctx.arc(px, py, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.brass; ctx.beginPath(); ctx.arc(px - 4, py - 4, 6, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'EST. 1893', cx, y + h - 22, { size: 13, color: P.parchment, spacing: 2 });
}

function drawPainting(ctx) {
  const x = 268, y = 128, w = 252, h = 196;
  ctx.fillStyle = '#2c1a0c'; rr(ctx, x - 6, y - 6, w + 12, h + 12, 6); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 4; rr(ctx, x, y, w, h, 3); ctx.stroke();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#1d2c44'); sky.addColorStop(0.6, '#5a4a3a'); sky.addColorStop(1, '#2c2416');
  ctx.fillStyle = sky; ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
  // moon + tower silhouette with one lit window
  ctx.fillStyle = '#e9e2c8'; ctx.beginPath(); ctx.arc(x + 196, y + 48, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#141a26';
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h - 8); ctx.lineTo(x + 70, y + 92); ctx.lineTo(x + 128, y + 130);
  ctx.lineTo(x + 180, y + 84); ctx.lineTo(x + w - 8, y + h - 8); ctx.closePath(); ctx.fill();
  ctx.fillRect(x + 104, y + 52, 30, 96);
  ctx.beginPath(); ctx.moveTo(x + 98, y + 54); ctx.lineTo(x + 119, y + 26); ctx.lineTo(x + 140, y + 54); ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.glow; ctx.fillRect(x + 113, y + 76, 12, 16);
  glow(ctx, x + 119, y + 84, 42, 'rgba(255,184,92,0.8)', 0.5);
  // plaque with three numbers in plain sight
  ctx.fillStyle = P.brass; rr(ctx, x + 66, y + h + 12, 120, 24, 4); ctx.fill();
  text(ctx, 'VII · XI · XLVII', x + w / 2, y + h + 24, { size: 15, color: P.ink, weight: 'bold' });
}

const BOOK_COLORS = ['#7a3b2e', '#2e5a55', '#31456e', '#6e5a2a', '#53386e', '#7a5a30', '#40342a', '#8a4a3a'];
function drawBookshelf(ctx, s) {
  const x = 566, y = 120, w = 196, h = 330;
  shadow(ctx, x + w / 2, y + h + 12, 220);
  ctx.fillStyle = P.woodDark; rr(ctx, x, y, w, h, 6); ctx.fill();
  const rng = makeRng(42);
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = y + 14 + shelf * 80;
    ctx.fillStyle = '#1c1108'; ctx.fillRect(x + 10, sy, w - 20, 66);
    let bx = x + 16;
    while (bx < x + w - 30) {
      const bw = 12 + rng() * 12;
      const bh = 44 + rng() * 18;
      ctx.fillStyle = BOOK_COLORS[Math.floor(rng() * BOOK_COLORS.length)];
      ctx.fillRect(bx, sy + 66 - bh, bw, bh);
      ctx.fillStyle = 'rgba(240,196,106,0.55)';
      ctx.fillRect(bx + 2, sy + 66 - bh + 6, bw - 4, 2.5);
      bx += bw + 2.5;
    }
    ctx.fillStyle = P.wood; ctx.fillRect(x + 6, sy + 66, w - 12, 9);
  }
  if (!s.flags.oilTaken) {
    // the oil can glints between the atlases on the second shelf
    const ox = x + 150, oy = y + 14 + 80 + 40;
    glow(ctx, ox, oy, 46, 'rgba(255,200,110,0.9)', 0.35 + 0.15 * Math.sin(s.animT * 2.4));
    drawItemIcon(ctx, 'oilcan', ox, oy, 44);
  }
}

function drawDesk(ctx, s) {
  const x = 238, y = 452, w = 380;
  shadow(ctx, x + w / 2, 652, 430);
  // legs + body
  ctx.fillStyle = P.woodDark;
  ctx.fillRect(x + 16, y + 58, 22, 132); ctx.fillRect(x + w - 38, y + 58, 22, 132);
  ctx.fillStyle = P.wood; rr(ctx, x, y + 34, w, 118, 6); ctx.fill();
  ctx.fillStyle = P.woodLight; rr(ctx, x - 10, y + 18, w + 20, 26, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x, y + 24 + i * 5); ctx.lineTo(x + w, y + 24 + i * 5); ctx.stroke();
  }
  // drawer (opens)
  const open = s.flags.drawerOpen;
  ctx.fillStyle = open ? '#2a1a0e' : P.woodDark;
  rr(ctx, x + 118, y + 58, 190, 62, 5); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 2; rr(ctx, x + 118, y + 58, 190, 62, 5); ctx.stroke();
  if (open) {
    ctx.fillStyle = '#3d2812'; rr(ctx, x + 112, y + 104, 202, 26, 4); ctx.fill();
    if (!s.inventory.includes('screwdriver') && s.stage < 1) drawItemIcon(ctx, 'screwdriver', x + 213, y + 88, 40);
    text(ctx, 'drawer open', x + 213, y + 142, { size: 13, color: P.parchment });
  } else {
    ctx.fillStyle = P.brassBright; ctx.beginPath(); ctx.arc(x + 213, y + 89, 8, 0, Math.PI * 2); ctx.fill();
  }
  // side drawers
  for (const dx of [x + 22, x + w - 92]) {
    ctx.fillStyle = P.woodDark; rr(ctx, dx, y + 58, 70, 62, 5); ctx.fill();
    ctx.fillStyle = P.brass; ctx.beginPath(); ctx.arc(dx + 35, y + 89, 6, 0, Math.PI * 2); ctx.fill();
  }
  // inkwell, quill, stacked ledgers on top
  ctx.fillStyle = '#1c2432'; rr(ctx, x + 300, y - 2, 26, 20, 4); ctx.fill();
  ctx.strokeStyle = P.cream; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 313, y); ctx.quadraticCurveTo(x + 340, y - 34, x + 356, y - 40); ctx.stroke();
  const ledgerCols = ['#53386e', '#7a3b2e', '#2e5a55'];
  ledgerCols.forEach((c, i) => {
    ctx.fillStyle = c; rr(ctx, x + 24 + i * 4, y + 2 - i * 15, 86, 15, 3); ctx.fill();
    ctx.fillStyle = 'rgba(240,196,106,0.7)'; ctx.fillRect(x + 32 + i * 4, y + 7 - i * 15, 40, 3);
  });
  // the torn note
  if (!s.flags.noteRead || s.inventory.includes('note')) {
    ctx.save();
    ctx.translate(378, 457); ctx.rotate(-0.09);
    ctx.fillStyle = P.parchment; rr(ctx, -42, -27, 84, 54, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,32,0.65)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(-32, -14 + i * 10); ctx.lineTo(28 - (i % 2) * 12, -14 + i * 10); ctx.stroke();
    }
    ctx.restore();
    glow(ctx, 378, 457, 58, 'rgba(255,210,140,0.8)', 0.22 + 0.1 * Math.sin(s.animT * 2));
  }
}

function drawLamp(ctx, s) {
  const x = 701, y = 470;
  ctx.fillStyle = P.woodDark; ctx.fillRect(x - 34, y + 42, 68, 10);
  ctx.fillRect(x - 6, y + 50, 12, 92);
  if (s.flags.lampLit) {
    const flicker = 0.85 + 0.15 * Math.sin(s.animT * 11) * Math.sin(s.animT * 5.3);
    glow(ctx, x, y - 18, 300, 'rgba(255,170,80,0.85)', 0.34 * flicker);
    glow(ctx, x, y - 18, 110, 'rgba(255,210,140,0.95)', 0.5 * flicker);
  }
  ctx.fillStyle = P.brass;
  ctx.beginPath(); ctx.moveTo(x - 26, y + 42); ctx.lineTo(x + 26, y + 42); ctx.lineTo(x + 13, y + 8); ctx.lineTo(x - 13, y + 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,230,180,0.28)';
  rr(ctx, x - 15, y - 44, 30, 54, 12); ctx.fill();
  if (s.flags.lampLit) {
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.ellipse(x, y - 16, 7, 15 + Math.sin(s.animT * 13) * 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath(); ctx.ellipse(x, y - 10, 3.5, 8, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSafe(ctx, s) {
  const x = 800, y = 408, w = 188, h = 196;
  shadow(ctx, x + w / 2, y + h + 12, 220);
  ctx.fillStyle = '#232a30'; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.fillStyle = '#2e383f'; rr(ctx, x + 10, y + 10, w - 20, h - 20, 10); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 3; rr(ctx, x + 10, y + 10, w - 20, h - 20, 10); ctx.stroke();
  for (const [bx, by] of [[x + 24, y + 24], [x + w - 24, y + 24], [x + 24, y + h - 24], [x + w - 24, y + h - 24]]) {
    ctx.fillStyle = P.brass; ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
  }
  if (s.flags.safeOpen) {
    ctx.fillStyle = '#0e1216'; rr(ctx, x + 34, y + 40, w - 68, h - 80, 8); ctx.fill();
    glow(ctx, x + w / 2, y + h / 2, 90, 'rgba(255,200,110,0.9)', 0.35);
    text(ctx, 'SAFE OPEN', x + w / 2, y + 30, { size: 15, color: P.green, weight: 'bold', spacing: 2 });
    drawItemIcon(ctx, 'ironkey', x + 66, y + 108, 46);
    drawItemIcon(ctx, 'gear', x + 126, y + 108, 46);
  } else {
    drawGear(ctx, x + 52, y + 66, 30, 10, s.animT * 0.15, P.brass, '#232a30');
    // keypad
    ctx.fillStyle = '#141a1f'; rr(ctx, x + 96, y + 34, 66, 92, 7); ctx.fill();
    ctx.fillStyle = '#9fd8a8'; rr(ctx, x + 104, y + 42, 50, 18, 3); ctx.fill();
    text(ctx, '· · · ·', x + 129, y + 51, { size: 14, color: '#17301c', weight: 'bold' });
    ctx.fillStyle = P.brassBright;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      ctx.beginPath(); ctx.arc(x + 112 + c * 17, y + 76 + r * 16, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, 'KEYPAD SAFE', x + w / 2, y + h - 26, { size: 15, color: P.parchment, weight: 'bold', spacing: 2 });
    ctx.fillStyle = P.red; ctx.beginPath(); ctx.arc(x + 52, y + 122, 7, 0, Math.PI * 2); ctx.fill();
    glow(ctx, x + 52, y + 122, 26, 'rgba(255,90,70,0.9)', 0.4 + 0.25 * Math.sin(s.animT * 3));
  }
}

function drawDoor(ctx, x, y, w, h, open, label) {
  shadow(ctx, x + w / 2, y + h + 12, w + 40);
  ctx.fillStyle = '#1c1108'; rr(ctx, x - 8, y - 10, w + 16, h + 10, 8); ctx.fill();
  if (open) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#0e1a22'); g.addColorStop(1, '#274b52');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    glow(ctx, x + w / 2, y + h * 0.45, 130, 'rgba(150,220,220,0.8)', 0.35);
    ctx.fillStyle = P.wood;
    ctx.save(); ctx.translate(x, y); ctx.transform(1, 0, -0.16, 1, 0, 0);
    ctx.fillRect(0, 0, 26, h); ctx.restore();
    text(ctx, 'OPEN →', x + w / 2, y + h / 2, { size: 20, color: '#cfeee8', weight: 'bold', spacing: 2 });
  } else {
    ctx.fillStyle = P.woodDark; rr(ctx, x, y, w, h, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + (w / 4) * i, y + 8); ctx.lineTo(x + (w / 4) * i, y + h - 8); ctx.stroke(); }
    ctx.strokeStyle = P.brass; ctx.lineWidth = 2;
    rr(ctx, x + 16, y + 30, w - 32, h * 0.34, 6); ctx.stroke();
    rr(ctx, x + 16, y + h * 0.52, w - 32, h * 0.36, 6); ctx.stroke();
    // padlock + handle
    ctx.fillStyle = P.brassBright; ctx.beginPath(); ctx.arc(x + 26, y + h * 0.5, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(x + w / 2, y + h * 0.46, 17, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#39424c'; rr(ctx, x + w / 2 - 24, y + h * 0.46, 48, 42, 6); ctx.fill();
    ctx.fillStyle = P.brassBright; ctx.beginPath(); ctx.arc(x + w / 2, y + h * 0.46 + 18, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x + w / 2 - 3, y + h * 0.46 + 18, 6, 13);
  }
  text(ctx, label, x + w / 2, y - 26, { size: 15, color: P.parchment, weight: 'bold', spacing: 2 });
}

function drawStudy(ctx, s) {
  roomShell(ctx, s, '#453322', '#261a10', '#4a2f18');
  // rug
  ctx.fillStyle = '#5e2a26';
  ctx.beginPath();
  ctx.moveTo(300, 640); ctx.lineTo(980, 640); ctx.lineTo(1060, 702); ctx.lineTo(220, 702); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(330, 648); ctx.lineTo(950, 648); ctx.lineTo(1018, 694); ctx.lineTo(262, 694); ctx.closePath(); ctx.stroke();
  drawClock(ctx, s);
  drawPainting(ctx);
  drawBookshelf(ctx, s);
  drawDesk(ctx, s);
  drawLamp(ctx, s);
  drawSafe(ctx, s);
  drawDoor(ctx, 1062, 168, 156, 440, s.flags.workshopOpen, 'WORKSHOP');
}

function drawWorkshop(ctx, s) {
  roomShell(ctx, s, '#2e3a38', '#1a2422', '#3a2a18');
  const awake = s.flags.benchAwake;
  // hanging bulb
  ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(641, HUD_H); ctx.lineTo(641, 150); ctx.stroke();
  if (awake) glow(ctx, 641, 172, 340, 'rgba(255,205,120,0.9)', 0.4);
  ctx.fillStyle = awake ? '#ffe2a0' : '#5a6068';
  ctx.beginPath(); ctx.arc(641, 172, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.brass; ctx.fillRect(632, 140, 18, 14);
  // blueprint
  ctx.fillStyle = '#1d3a5e'; rr(ctx, 84, 132, 238, 196, 6); ctx.fill();
  ctx.strokeStyle = '#7fb2d9'; ctx.lineWidth = 2; rr(ctx, 84, 132, 238, 196, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(160,205,240,0.8)';
  drawGear(ctx, 150, 205, 34, 10, 0.4, 'rgba(160,205,240,0.9)', '#1d3a5e');
  drawGear(ctx, 212, 240, 24, 8, 1.1, 'rgba(160,205,240,0.75)', '#1d3a5e');
  ctx.beginPath(); ctx.moveTo(104, 292); ctx.lineTo(302, 292); ctx.moveTo(104, 306); ctx.lineTo(262, 306); ctx.stroke();
  text(ctx, 'BLUEPRINT No.3', 203, 156, { size: 16, color: '#cfe6f7', weight: 'bold', spacing: 1 });
  if (awake) {
    glow(ctx, 203, 230, 150, 'rgba(140,200,255,0.8)', 0.3);
    text(ctx, 'MOON · GEAR · KEY', 203, 316, { size: 17, color: '#ffe2a0', weight: 'bold' });
  }
  // pegboard with tools
  ctx.fillStyle = '#4a3420'; rr(ctx, 356, 128, 300, 210, 6); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let px = 372; px < 646; px += 24) for (let py = 144; py < 328; py += 24) {
    ctx.beginPath(); ctx.arc(px, py, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  const toolCols = ['#c8ccd4', P.brassBright, '#d98a4a', '#c8ccd4', P.red];
  for (let i = 0; i < 5; i++) {
    const tx = 404 + i * 54;
    ctx.strokeStyle = toolCols[i]; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tx, 168); ctx.lineTo(tx, 238); ctx.stroke();
    ctx.fillStyle = toolCols[i];
    ctx.beginPath(); ctx.arc(tx, 158, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3420'; ctx.beginPath(); ctx.arc(tx, 158, 5, 0, Math.PI * 2); ctx.fill();
  }
  drawGear(ctx, 596, 282, 30, 10, awake ? s.animT * 0.9 : 0.5, P.brass, '#4a3420');
  text(ctx, 'TOOLS', 506, 316, { size: 14, color: P.parchment, spacing: 3 });
  // vent panel
  const vx = 716, vy = 140;
  ctx.fillStyle = '#39424c'; rr(ctx, vx, vy, 176, 150, 8); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 2; rr(ctx, vx, vy, 176, 150, 8); ctx.stroke();
  if (s.flags.ventOpen) {
    ctx.fillStyle = '#0c1014'; rr(ctx, vx + 14, vy + 14, 148, 104, 6); ctx.fill();
    if (!s.inventory.includes('fuse') && !s.flags.fusePlaced) drawItemIcon(ctx, 'fuse', vx + 88, vy + 66, 54);
    text(ctx, 'VENT OPEN', vx + 88, vy + 134, { size: 14, color: P.green, weight: 'bold' });
  } else {
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(vx + 24, vy + 34 + i * 20); ctx.lineTo(vx + 152, vy + 34 + i * 20); ctx.stroke();
    }
    for (const [sx, sy] of [[vx + 16, vy + 16], [vx + 160, vy + 16], [vx + 16, vy + 134], [vx + 160, vy + 134]]) {
      ctx.fillStyle = '#c8ccd4'; ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#39424c'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(sx - 4, sy); ctx.lineTo(sx + 4, sy); ctx.stroke();
    }
    text(ctx, 'VENT — SCREWED SHUT', vx + 88, vy + 134, { size: 13, color: P.parchment, weight: 'bold' });
  }
  // workbench
  shadow(ctx, 400, 640, 620);
  ctx.fillStyle = P.woodDark; ctx.fillRect(146, 520, 24, 112); ctx.fillRect(630, 520, 24, 112);
  ctx.fillStyle = P.wood; rr(ctx, 120, 470, 560, 56, 6); ctx.fill();
  ctx.fillStyle = P.woodLight; rr(ctx, 110, 452, 580, 26, 6); ctx.fill();
  // bench machine: gear slot, fuse slot, status lamps
  ctx.fillStyle = '#2b333b'; rr(ctx, 210, 348, 300, 108, 10); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 2.5; rr(ctx, 210, 348, 300, 108, 10); ctx.stroke();
  if (s.flags.gearPlaced) drawGear(ctx, 290, 402, 38, 12, awake ? s.animT * 1.6 : 0.4, P.brassBright, '#2b333b');
  else {
    ctx.strokeStyle = 'rgba(240,196,106,0.55)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(290, 402, 38, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, 'GEAR?', 290, 402, { size: 15, color: P.brassBright, weight: 'bold' });
  }
  if (s.flags.fusePlaced) drawItemIcon(ctx, 'fuse', 420, 402, 58);
  else {
    ctx.strokeStyle = 'rgba(240,196,106,0.55)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2.5;
    rr(ctx, 382, 382, 76, 40, 8); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, 'FUSE?', 420, 402, { size: 15, color: P.brassBright, weight: 'bold' });
  }
  const lamps = [s.flags.oiled, s.flags.gearPlaced, s.flags.fusePlaced];
  lamps.forEach((on, i) => {
    ctx.fillStyle = on ? P.green : '#5a2e28';
    ctx.beginPath(); ctx.arc(252 + i * 108, 366, 8, 0, Math.PI * 2); ctx.fill();
    if (on) glow(ctx, 252 + i * 108, 366, 30, 'rgba(140,230,140,0.9)', 0.5);
  });
  text(ctx, awake ? 'BENCH AWAKE — DIALS LIT' : 'OIL · GEAR · FUSE', 360, 442, { size: 15, color: awake ? P.green : P.parchment, weight: 'bold', spacing: 1 });
  // jars and parts on the bench
  const rng = makeRng(9);
  for (let i = 0; i < 4; i++) {
    const jx = 540 + i * 38;
    ctx.fillStyle = 'rgba(170,210,220,0.3)'; rr(ctx, jx, 402 + rng() * 8, 28, 48, 5); ctx.fill();
    ctx.fillStyle = BOOK_COLORS[i]; ctx.fillRect(jx + 3, 428, 22, 18);
    ctx.fillStyle = P.brass; ctx.fillRect(jx + 2, 398 + rng() * 8, 24, 7);
  }
  // crank & gearbox
  shadow(ctx, 775, 606, 190);
  ctx.fillStyle = '#2b333b'; rr(ctx, 706, 452, 138, 140, 12); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 2.5; rr(ctx, 706, 452, 138, 140, 12); ctx.stroke();
  drawGear(ctx, 752, 512, 34, 10, awake ? s.animT * 2.2 : 0.3, P.brass, '#2b333b');
  drawGear(ctx, 806, 548, 24, 8, awake ? -s.animT * 3 : 0.9, '#a87c34', '#2b333b');
  const crankA = awake ? s.animT * 2.2 : -0.7;
  ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(775, 470);
  ctx.lineTo(775 + Math.cos(crankA) * 44, 470 + Math.sin(crankA) * 44);
  ctx.stroke();
  ctx.fillStyle = P.red;
  ctx.beginPath(); ctx.arc(775 + Math.cos(crankA) * 52, 470 + Math.sin(crankA) * 52, 11, 0, Math.PI * 2); ctx.fill();
  text(ctx, s.flags.oiled ? 'CRANK OILED' : 'RUSTY CRANK', 775, 578, { size: 14, color: s.flags.oiled ? P.green : '#e0a184', weight: 'bold' });
  // dial cabinet
  const cx = 918, cy = 300;
  shadow(ctx, cx + 105, cy + 322, 250);
  ctx.fillStyle = P.woodDark; rr(ctx, cx, cy, 210, 310, 10); ctx.fill();
  ctx.fillStyle = P.wood; rr(ctx, cx + 10, cy + 10, 190, 290, 8); ctx.fill();
  if (s.flags.cabinetOpen) {
    ctx.fillStyle = '#160f08'; rr(ctx, cx + 26, cy + 60, 158, 190, 8); ctx.fill();
    glow(ctx, cx + 105, cy + 155, 110, 'rgba(255,205,120,0.95)', 0.45);
    drawItemIcon(ctx, 'brasskey', cx + 105, cy + 150, 84);
    text(ctx, 'CABINET OPEN', cx + 105, cy + 36, { size: 16, color: P.green, weight: 'bold', spacing: 1 });
  } else {
    text(ctx, 'SYMBOL DIALS', cx + 105, cy + 36, { size: 16, color: P.parchment, weight: 'bold', spacing: 1 });
    for (let i = 0; i < 3; i++) {
      const dx = cx + 48 + i * 57, dy = cy + 104;
      ctx.fillStyle = '#1c1410'; ctx.beginPath(); ctx.arc(dx, dy, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = awake ? P.brassBright : '#6a5a44'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(dx, dy, 26, 0, Math.PI * 2); ctx.stroke();
      drawSymbol(ctx, DIAL_SYMBOLS[s.dials[i]], dx, dy, 34, awake ? P.brassBright : '#9a8a70');
    }
    text(ctx, awake ? 'click to turn the dials' : 'dials dark — no power', cx + 105, cy + 158, { size: 14, color: awake ? P.cream : '#b09a7a' });
    ctx.fillStyle = '#39424c'; rr(ctx, cx + 55, cy + 196, 100, 44, 8); ctx.fill();
    ctx.strokeStyle = P.brass; ctx.lineWidth = 2; rr(ctx, cx + 55, cy + 196, 100, 44, 8); ctx.stroke();
    text(ctx, 'LOCKED', cx + 105, cy + 218, { size: 16, color: P.brassBright, weight: 'bold', spacing: 2 });
  }
  drawDoor(ctx, 1148, 220, 104, 390, s.flags.cabinetOpen, 'VAULT');
}

function drawVault(ctx, s) {
  roomShell(ctx, s, '#33261a', '#1a120c', '#33200f');
  // columns
  for (const cx of [96, 1140]) {
    ctx.fillStyle = '#241812'; ctx.fillRect(cx, 110, 64, 500);
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(cx - 8, 96, 80, 26); ctx.fillRect(cx - 8, 596, 80, 26);
    ctx.strokeStyle = 'rgba(201,151,63,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + 32, 130); ctx.lineTo(cx + 32, 590); ctx.stroke();
  }
  // candle stand
  glow(ctx, 225, 470, 220, 'rgba(255,170,80,0.85)', 0.32);
  ctx.strokeStyle = P.brass; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(225, 620); ctx.lineTo(225, 500); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(165, 540); ctx.quadraticCurveTo(225, 500, 285, 540); ctx.stroke();
  for (const [fx, fy] of [[165, 512], [225, 472], [285, 512]]) {
    ctx.fillStyle = P.cream; rr(ctx, fx - 8, fy, 16, 34, 3); ctx.fill();
    const fl = 1 + Math.sin(s.animT * 12 + fx) * 0.18;
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.ellipse(fx, fy - 10, 6, 12 * fl, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath(); ctx.ellipse(fx, fy - 6, 3, 6 * fl, 0, 0, Math.PI * 2); ctx.fill();
  }
  // wall gears
  drawGear(ctx, 1035, 470, 62, 12, s.animT * 0.35, '#8a6a34', '#241812');
  drawGear(ctx, 1108, 548, 42, 10, -s.animT * 0.5, P.brass, '#241812');
  drawGear(ctx, 985, 572, 34, 9, s.animT * 0.6, '#6e5226', '#241812');
  // the great vault door
  const cx = 640, cy = 384, r = 252;
  shadow(ctx, cx, 662, 560);
  ctx.fillStyle = '#171d22'; ctx.beginPath(); ctx.arc(cx, cy, r + 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r + 26, 0, Math.PI * 2); ctx.stroke();
  const doorGrad = ctx.createRadialGradient(cx - 70, cy - 90, 60, cx, cy, r);
  doorGrad.addColorStop(0, '#4a565f'); doorGrad.addColorStop(0.7, '#2e383f'); doorGrad.addColorStop(1, '#1d242a');
  ctx.fillStyle = doorGrad; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  if (s.flags.escaped) {
    // door swung open: dawn light spills out
    const open = ctx.createRadialGradient(cx, cy, 30, cx, cy, r);
    open.addColorStop(0, '#fff3d0'); open.addColorStop(0.55, '#ffcf7a'); open.addColorStop(1, '#b97e2e');
    ctx.fillStyle = open; ctx.beginPath(); ctx.arc(cx, cy, r - 14, 0, Math.PI * 2); ctx.fill();
    glow(ctx, cx, cy, 420, 'rgba(255,205,120,0.95)', 0.55);
    drawGear(ctx, cx, cy - 60, 66, 12, s.animT * 0.4, 'rgba(90,58,20,0.85)', 'rgba(255,220,150,0.9)');
    text(ctx, 'DAWN', cx, cy + 78, { size: 34, color: '#5e3c10', weight: 'bold', spacing: 8 });
  } else {
    // rivets + rings
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.fillStyle = P.brass;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r - 26), cy + Math.sin(a) * (r - 26), 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,0.6)';
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r - 26) - 3, cy + Math.sin(a) * (r - 26) - 3, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(201,151,63,0.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, r - 58, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 148, 0, Math.PI * 2); ctx.stroke();
    // tumbler lamps: one per wheel turn
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 0.62;
      const lx = cx + Math.cos(a) * 196, ly = cy + Math.sin(a) * 196;
      const on = s.flags.wheelTurns > i;
      ctx.fillStyle = on ? P.green : '#4a2e28';
      ctx.beginPath(); ctx.arc(lx, ly, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = P.brass; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(lx, ly, 13, 0, Math.PI * 2); ctx.stroke();
      if (on) glow(ctx, lx, ly, 44, 'rgba(140,230,140,0.9)', 0.55);
    }
    // great wheel
    const wheelA = s.flags.wheelTurns * (Math.PI * 2 / 3) + (s.flags.keyInserted ? Math.sin(s.animT * 1.4) * 0.03 : 0);
    ctx.strokeStyle = P.brassBright; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.arc(cx, cy, 92, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 10;
    for (let i = 0; i < 4; i++) {
      const a = wheelA + (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 104, cy + Math.sin(a) * 104);
      ctx.stroke();
      ctx.fillStyle = P.woodLight;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 104, cy + Math.sin(a) * 104, 13, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2b333b'; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.brass; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
    drawGear(ctx, cx, cy, 20, 8, wheelA, P.brassBright, '#2b333b');
    // keyhole escutcheon
    const kx = 858, ky = 427;
    ctx.fillStyle = P.brass; ctx.beginPath(); ctx.arc(kx, ky, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a87c34'; ctx.beginPath(); ctx.arc(kx, ky, 27, 0, Math.PI * 2); ctx.fill();
    if (s.flags.keyInserted) {
      drawItemIcon(ctx, 'brasskey', kx + 26, ky - 6, 64);
      glow(ctx, kx, ky, 70, 'rgba(255,210,130,0.9)', 0.4);
    } else {
      ctx.fillStyle = '#14100a';
      ctx.beginPath(); ctx.arc(kx, ky - 6, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(kx - 7, ky); ctx.lineTo(kx + 7, ky); ctx.lineTo(kx + 4, ky + 20); ctx.lineTo(kx - 4, ky + 20); ctx.closePath(); ctx.fill();
      glow(ctx, kx, ky, 56, 'rgba(255,200,110,0.85)', 0.25 + 0.12 * Math.sin(s.animT * 2.6));
    }
    text(ctx, s.flags.keyInserted ? `TURN THE WHEEL — ${s.flags.wheelTurns} / 3` : 'THE VAULT DOOR', cx, cy + r - 34,
      { size: 19, color: P.parchment, weight: 'bold', spacing: 3 });
  }
  // plaque
  ctx.fillStyle = P.brass; rr(ctx, 520, 96, 240, 44, 6); ctx.fill();
  text(ctx, '· THE CLOCKMAKER\'S VAULT ·', 640, 118, { size: 16, color: P.ink, weight: 'bold', spacing: 1 });
}

export function drawScene(ctx, s) {
  if (s.chamber === 0) drawStudy(ctx, s);
  else if (s.chamber === 1) drawWorkshop(ctx, s);
  else drawVault(ctx, s);
  drawDust(ctx, s.animT);
}

// Hover glow + label for the hotspot under the cursor.
export function drawHotspotHighlight(ctx, spot, s) {
  if (!spot) return;
  ctx.save();
  const pulse = 0.55 + 0.3 * Math.sin(s.animT * 5);
  ctx.strokeStyle = `rgba(255,205,120,${pulse})`;
  ctx.lineWidth = 3;
  ctx.shadowColor = 'rgba(255,180,90,0.9)';
  ctx.shadowBlur = 18;
  rr(ctx, spot.x, spot.y, spot.w, spot.h, 12);
  ctx.stroke();
  ctx.shadowBlur = 0;
  const label = spot.label;
  ctx.font = 'bold 17px Georgia, serif';
  const tw = ctx.measureText(label).width + 28;
  const lx = Math.max(8, Math.min(W - tw - 8, spot.x + spot.w / 2 - tw / 2));
  const ly = Math.max(HUD_H + 8, spot.y - 40);
  ctx.fillStyle = 'rgba(24,16,8,0.92)';
  rr(ctx, lx, ly, tw, 32, 16); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 1.6; rr(ctx, lx, ly, tw, 32, 16); ctx.stroke();
  text(ctx, label, lx + tw / 2, ly + 16, { size: 17, color: P.brassBright, weight: 'bold' });
  ctx.restore();
}
