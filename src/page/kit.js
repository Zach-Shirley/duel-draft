// Small drawing helpers and cached sprites shared by shots, fighters, stages and card pictures.
export const TAU = Math.PI * 2;
export const INK = '#1a0710';
export const canvas = (w, h) => { const o = document.createElement('canvas'); o.width = Math.max(1, Math.round(w)); o.height = Math.max(1, Math.round(h)); return o; };
export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); };
export const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
export const poly = (c, p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
const full = h => (h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h), hex = h => [1, 3, 5].map(i => parseInt(full(h).slice(i, i + 2), 16));
export const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const alpha = (h, a) => full(h) + Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, '0');
export function grad(c, x0, y0, x1, y1, ...stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
export function ball(c, x, y, r, ...stops) { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
export function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// Sprites are painted once and reused. Everything here is dropped if the browser loses its pictures.
const store = new Map();
export const forget = () => store.clear();
export function sprite(key, w, h, paint) { let o = store.get(key); if (!o) { if (store.size > 420) store.clear(); o = canvas(w, h); paint(o.getContext('2d'), w, h); store.set(key, o); } return o; }
export const orb = color => sprite('orb' + color, 96, 96, c => { const g = c.createRadialGradient(48, 48, 1, 48, 48, 48); g.addColorStop(0, color); g.addColorStop(0.22, alpha(color, 0.55)); g.addColorStop(0.55, alpha(color, 0.16)); g.addColorStop(1, alpha(color, 0)); c.fillStyle = g; c.fillRect(0, 0, 96, 96); });
export const puff = color => sprite('puff' + color, 96, 96, c => { const r = rng(9); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = 48 + Math.cos(a) * 17 * r(), y = 48 + Math.sin(a) * 17 * r(), R = 18 + r() * 12, g = c.createRadialGradient(x, y - 4, 1, x, y, R); g.addColorStop(0, alpha(color, 0.5)); g.addColorStop(0.6, alpha(color, 0.22)); g.addColorStop(1, alpha(color, 0)); c.fillStyle = g; c.fillRect(0, 0, 96, 96); } });
export const glow = (c, color, x, y, r, a = 1) => { const g = c.globalAlpha; c.globalAlpha = g * a; c.drawImage(orb(color), x - r, y - r, r * 2, r * 2); c.globalAlpha = g; };

// Big soft light is gathered on a small sheet and laid over the stage in one go: it has no sharp edges to lose,
// and many large pictures on top of each other are slow. Returns the sheet's pen, set up in the stage's own coordinates.
const sheets = new Map();
export function soft(c, name, div) {
  const w = Math.ceil(c.canvas.width / div), h = Math.ceil(c.canvas.height / div); let o = sheets.get(name); if (!o) sheets.set(name, o = canvas(w, h));
  if (o.width !== w || o.height !== h) { o.width = w; o.height = h; }
  const g = o.getContext('2d'), m = c.getTransform(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
  g.setTransform(m.a / div, m.b / div, m.c / div, m.d / div, m.e / div, m.f / div); return g;
}
export function laySoft(c, name, div) { const o = sheets.get(name); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(o, 0, 0, o.width * div, o.height * div); c.restore(); }

// One shared picture for all small particles: drawing hundreds of bits from the same source is far quicker than from many
const CELL = 64, SIDE = 16; let atlas = null, cells = new Map();
export function cell(key, paint) {
  let n = cells.get(key); if (n === undefined) { if (!atlas) atlas = canvas(CELL * SIDE, CELL * SIDE); if (cells.size >= SIDE * SIDE) { cells.clear(); atlas.getContext('2d').clearRect(0, 0, CELL * SIDE, CELL * SIDE); } n = cells.size; cells.set(key, n); const g = atlas.getContext('2d'); g.save(); g.beginPath(); g.rect((n % SIDE) * CELL + 1, ((n / SIDE) | 0) * CELL + 1, CELL - 2, CELL - 2); g.clip(); g.translate((n % SIDE) * CELL + CELL / 2, ((n / SIDE) | 0) * CELL + CELL / 2); paint(g); g.restore(); }
  return n;
}
const orbPic = col => cell('o' + col, g => g.drawImage(orb(col), -32, -32, 64, 64));
// The same glow for small ones, from the shared picture
export const glint = (c, color, x, y, r, a = 1) => { const g = c.globalAlpha; c.globalAlpha = g * a; drawCell(c, orbPic(color), x - r, y - r, r * 2, r * 2); c.globalAlpha = g; };
export const drawCell = (c, n, x, y, w, h) => c.drawImage(atlas, (n % SIDE) * CELL + 0.5, ((n / SIDE) | 0) * CELL + 0.5, CELL - 1, CELL - 1, x, y, w, h);
export const forgetCells = () => { atlas = null; sheets.clear(); cells.clear(); rims = null; rows.clear(); };
// Rings from a shared picture: outlines drawn one by one were the slowest thing in a crowded fight. Each colour and shape gets a row with every line width,
// painted once on first use, because painting between draws makes the browser copy the whole picture. False when the picture is full: draw an outline instead.
const RIM = 52, BOX = 128, WIDTHS = 16, ROWS = 24, THICK = 0.42, STEP = Math.log(1.3); let rims = null; const rows = new Map();
export function drawRing(c, col, x, y, r, w, flat, a) {
  if (w > r * THICK) return false; const f = flat ? Math.round(flat * 20) / 20 : 1, key = col + f; let n = rows.get(key);
  if (n === undefined) {
    if (rows.size >= ROWS) return false; if (!rims) rims = canvas(BOX * WIDTHS, BOX * ROWS); n = rows.size; rows.set(key, n); const g = rims.getContext('2d'); g.strokeStyle = col;
    for (let i = 0; i < WIDTHS; i++) { g.lineWidth = THICK * Math.exp(-i * STEP) * RIM; g.beginPath(); g.ellipse((i + 0.5) * BOX, (n + 0.5) * BOX, RIM, RIM * f, 0, 0, TAU); g.stroke(); }
  }
  const i = Math.min(WIDTHS - 1, Math.round(Math.log(THICK * r / w) / STEP)), R = r * 63.5 / RIM, sx = i * BOX + 0.5, sy = n * BOX + 0.5, b = BOX - 1;
  if (flat && a) { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(rims, sx, sy, b, b, -R, -R, R * 2, R * 2); c.restore(); } else c.drawImage(rims, sx, sy, b, b, x - R, y - R, R * 2, R * 2);
  return true;
}
