// config.js — every constant of The Clockmaker's Vault: canvas size, the three
// chambers, the nine chained puzzles, the three locks and where each clue hides.

export const W = 1280;
export const H = 800;
export const HUD_H = 64;          // top bar: chamber, timer, score, buttons
export const INV_Y = 706;         // inventory bar starts here
export const TIME_LIMIT = 15 * 60; // seconds on the vault clock
export const MAX_HINTS = 3;
export const HINT_COST = 150;
export const WRONG_CODE_TIME_PENALTY = 15; // seconds shaved off per bad guess
export const WRONG_CODE_SCORE_PENALTY = 50;

// Lock 1 — the keypad safe in the Study. The code is hidden in plain sight:
// the grandfather clock stopped at 11:47 the night the vault was sealed, and
// the torn note on the desk says the safe was set to that very minute.
export const SAFE_CODE = '1147';
export const CLOCK_HOUR = 11;
export const CLOCK_MINUTE = 47;

// Lock 2 — the rotary symbol dials on the Workshop cabinet. The blueprint on
// the pegboard sketches the order: MOON, then GEAR, then KEY.
export const DIAL_SYMBOLS = ['SUN', 'MOON', 'GEAR', 'KEY', 'STAR', 'BELL'];
export const DIAL_SOLUTION = ['MOON', 'GEAR', 'KEY'];

// Lock 3 — the brass key in the Vault Door, then three turns of the great wheel.
export const WHEEL_TURNS_NEEDED = 3;

export const CHAMBERS = [
  { id: 'study',    name: 'CHAMBER I — THE STUDY',    sub: 'Where the house went quiet' },
  { id: 'workshop', name: 'CHAMBER II — THE WORKSHOP', sub: 'Gears, oil and patience' },
  { id: 'vault',    name: 'CHAMBER III — THE VAULT DOOR', sub: 'One key. Three turns.' },
];

// The nine puzzles, in the order the room teaches them. `stage` in state.js
// counts how many are done; hints and score key off this list.
export const PUZZLES = [
  'Search the desk drawer',          // 1 screwdriver
  'Read the torn note',              // 2 the clue
  'Take the oil can from the shelf', // 3 oil can
  'Open the keypad safe',            // 4 LOCK 1 -> iron key + brass gear
  'Unlock the workshop door',        // 5 chamber II
  'Unscrew the vent panel',          // 6 copper fuse
  'Oil, gear and fuse: wake the bench', // 7 power + light on the blueprint
  'Turn the symbol dials',           // 8 LOCK 2 -> brass vault key
  'Key and wheel: open the vault',   // 9 LOCK 3 -> escape
];

export const ITEMS = {
  screwdriver: { name: 'Screwdriver', hint: 'Flat-head, well loved. Fits the vent screws.' },
  note:        { name: 'Torn Note',   hint: 'Click to read it again.' },
  oilcan:      { name: 'Oil Can',     hint: 'For machinery that has forgotten how to move.' },
  ironkey:     { name: 'Iron Key',    hint: 'Heavy. Stamped with a tiny gear.' },
  gear:        { name: 'Brass Gear',  hint: 'Twelve teeth, one missing from the bench.' },
  fuse:        { name: 'Copper Fuse', hint: 'Warm to the touch. Still good.' },
  brasskey:    { name: 'Brass Key',   hint: 'The vault key. It hums faintly.' },
};

export const NOTE_TEXT = [
  '— torn from the clockmaker\'s ledger —',
  '',
  '"I set the safe to the minute the',
  'house went quiet. The old clock',
  'still remembers, even if I cannot.',
  '',
  'Workshop key and the spare gear',
  'are inside. Oil the crank before',
  'you force it. And mind the dials:',
  'the blueprint never lies."',
];

export const BLUEPRINT_TEXT = [
  'WORKSHOP BLUEPRINT — CABINET No.3',
  '',
  'Dial order, left to right:',
  '',
  '        MOON   ·   GEAR   ·   KEY',
  '',
  '"First the night, then the work,',
  'then the way out."',
];

// Contextual hints, one per puzzle stage. A hint costs score, never time.
export const HINTS = [
  'The desk drawer is not locked. Start there.',
  'Read the torn note on the desk — it names the safe\'s secret.',
  'Something on the bookshelf glints between the atlases.',
  'The clock stopped at 11:47. The note says the safe remembers that minute.',
  'Select the Iron Key, then click the door on the right.',
  'Select the Screwdriver, then click the vent panel above the bench.',
  'The bench needs three things: oil on the crank, the brass gear, the copper fuse.',
  'Read the blueprint, then set the cabinet dials: MOON · GEAR · KEY.',
  'Select the Brass Key, click the keyhole, then turn the great wheel three times.',
];

export const SCORE = {
  findItem: 100,
  readNote: 50,
  openSafe: 300,
  enterWorkshop: 150,
  openVent: 150,
  wakeBench: 250,
  openCabinet: 300,
  enterVault: 150,
  escape: 500,
  perSecondLeft: 2,
};

// Clickable rectangles per chamber, in logical 1280x800 coordinates.
// main.js decides what each id does; scene.js draws the furniture under them.
export const HOTSPOTS = {
  study: [
    { id: 'clock',    x: 66,   y: 150, w: 118, h: 430, label: 'Stopped Clock' },
    { id: 'painting', x: 268,  y: 128, w: 252, h: 196, label: 'Painting' },
    { id: 'shelf',    x: 566,  y: 120, w: 196, h: 330, label: 'Bookshelf' },
    { id: 'desk',     x: 238,  y: 452, w: 380, h: 190, label: 'Desk & Drawer' },
    { id: 'note',     x: 330,  y: 428, w: 96,  h: 58,  label: 'Torn Note' },
    { id: 'safe',     x: 800,  y: 408, w: 188, h: 196, label: 'Keypad Safe' },
    { id: 'door',     x: 1062, y: 168, w: 156, h: 440, label: 'Workshop Door' },
    { id: 'lamp',     x: 664,  y: 392, w: 74,  h: 120, label: 'Oil Lamp' },
  ],
  workshop: [
    { id: 'blueprint', x: 84,   y: 132, w: 238, h: 196, label: 'Blueprint' },
    { id: 'pegboard',  x: 356,  y: 128, w: 300, h: 210, label: 'Tool Pegboard' },
    { id: 'vent',      x: 716,  y: 140, w: 176, h: 150, label: 'Vent Panel' },
    { id: 'bench',     x: 120,  y: 430, w: 560, h: 196, label: 'Workbench' },
    { id: 'crank',     x: 700,  y: 420, w: 150, h: 170, label: 'Crank & Gearbox' },
    { id: 'cabinet',   x: 918,  y: 300, w: 210, h: 310, label: 'Dial Cabinet' },
    { id: 'door',      x: 1148, y: 220, w: 104, h: 390, label: 'Vault Passage' },
    { id: 'bulb',      x: 606,  y: 92,  w: 70,  h: 110, label: 'Hanging Bulb' },
  ],
  vault: [
    { id: 'vaultdoor', x: 390, y: 104, w: 500, h: 560, label: 'The Vault Door' },
    { id: 'keyhole',   x: 812, y: 372, w: 92,  h: 110, label: 'Keyhole' },
    { id: 'wheel',     x: 540, y: 300, w: 200, h: 200, label: 'Great Wheel' },
    { id: 'candles',   x: 150, y: 430, w: 150, h: 200, label: 'Candle Stand' },
    { id: 'gears',     x: 980, y: 400, w: 170, h: 220, label: 'Wall Gears' },
    { id: 'plaque',    x: 520, y: 96,  w: 240, h: 56,  label: 'Brass Plaque' },
  ],
};

export const PALETTE = {
  ink: '#1a120b',
  wallTop: '#3d2c1e',
  wallBottom: '#241812',
  wood: '#6b4423',
  woodDark: '#4a2c14',
  woodLight: '#8a5a2e',
  brass: '#c9973f',
  brassBright: '#f0c46a',
  parchment: '#e8d5a8',
  cream: '#f4e7c8',
  glow: '#ffb85c',
  teal: '#2e5a55',
  red: '#9c3a2e',
  green: '#7fae5a',
};
