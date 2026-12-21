// input.js — mouse and keyboard, translated into logical 1280x800 game
// coordinates. The canvas letterboxes to any window; clicks land where the
// player sees them, and hover reports the hotspot under the cursor.

import { W, H } from './config.js';

export function fitCanvas(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = Math.round(W * scale * dpr);
  canvas.height = Math.round(H * scale * dpr);
  canvas.style.width = `${Math.round(W * scale)}px`;
  canvas.style.height = `${Math.round(H * scale)}px`;
  return { scale, dpr };
}

export function toGameCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * W,
    y: ((clientY - rect.top) / rect.height) * H,
  };
}

export function attachInput(canvas, { onClick, onHover, onKey }) {
  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toGameCoords(canvas, event.clientX, event.clientY);
    onClick(x, y);
  });
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toGameCoords(canvas, event.clientX, event.clientY);
    onHover(x, y);
  });
  canvas.addEventListener('pointerleave', () => onHover(-1, -1));
  window.addEventListener('keydown', (event) => {
    if (event.repeat && !/^[0-9]$/.test(event.key)) return;
    onKey(event.key, event);
  });
}

export function hit(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function hitButton(buttons, x, y) {
  return buttons.find((b) => hit(b, x, y)) || null;
}
