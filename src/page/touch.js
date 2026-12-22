// Thumbs on a phone held sideways. Left half: a stick that appears under the thumb. Right half: Fire, Jump and Parry.
// Reads raw touches, so both thumbs can work at once and the browser never turns them into clicks, scrolls or zooms.
export const canTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
export const touchOnly = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
export const upright = () => innerHeight > innerWidth;
const REACH = 46, DRAG = 18, LATCH = 150;             // px, px, ms: a tap shorter than one step still counts
const live = new Map(), tapped = {}; let el, parts = {}, spots = {}, showing = false, onPause = null;

export function initTouch(root, wake, pause) {
  onPause = pause; el = document.createElement('div'); el.id = 'touch'; el.hidden = true;
  el.innerHTML = '<div class="stick"><i></i></div><div class="pad fire">Fire</div><div class="pad jump">Jump</div><div class="pad parry">Parry</div><button class="hold" aria-label="Pause">II</button>'; root.append(el);
  for (const k of ['stick', 'fire', 'jump', 'parry', 'hold']) parts[k] = el.querySelector('.' + k);
  parts.hold.addEventListener('click', () => onPause());
  const on = (n, f) => el.addEventListener(n, e => { if (e.target === parts.hold) return; if (e.cancelable) e.preventDefault(); f(e); }, { passive: false });
  on('touchstart', e => { wake(); for (const t of e.changedTouches) begin(t); paint(); });
  on('touchmove', e => { for (const t of e.changedTouches) { const h = live.get(t.identifier); if (h) move(h, t); else begin(t); } paint(); });
  const end = e => { for (const t of e.changedTouches) live.delete(t.identifier); paint(); }; on('touchend', end); on('touchcancel', end);
  el.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', place);
}
export function showTouch(controls, pauseOnly) {
  const want = controls || pauseOnly; if (want === showing && el.classList.contains('bare') === !controls) return;
  showing = want; el.hidden = !want; el.classList.toggle('bare', !controls); if (want) place(); else clearTouch();
}
export function clearTouch() { live.clear(); for (const k in tapped) delete tapped[k]; if (el) paint(); }
function place() {                                    // sizes follow the shorter side, within what a thumb can hit
  const s = Math.max(0.86, Math.min(1.25, innerHeight / 390)), W = innerWidth, H = innerHeight;
  spots = { fire: [W - 76 * s, H - 82 * s, 46 * s], jump: [W - 180 * s, H - 54 * s, 38 * s], parry: [W - 66 * s, H - 186 * s, 35 * s], rest: [96 * s, H - 88 * s, REACH] };
  for (const k of ['fire', 'jump', 'parry']) { const [x, y, r] = spots[k]; parts[k].style.cssText = `left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px`; } paint();
}
const held = role => { for (const h of live.values()) if (h.role === role) return h; return null; };
function begin(t) {
  if (!showing || el.classList.contains('bare')) return; const x = t.clientX, y = t.clientY; let role = null, best = 1.35;
  for (const k of ['fire', 'jump', 'parry']) { const [a, b, r] = spots[k], d = Math.hypot(x - a, y - b) / r; if (d < best) { best = d; role = k; } }
  if (!role) role = x < innerWidth * 0.5 ? 'stick' : 'fire';
  if (held(role)) return; live.set(t.identifier, { role, ox: x, oy: y, x, y, up: false, low: false, aiming: false }); tapped[role] = performance.now();
}
function move(h, t) {
  h.x = t.clientX; h.y = t.clientY; const dx = h.x - h.ox, dy = h.y - h.oy, d = Math.hypot(dx, dy);
  if (h.role === 'fire') { h.aiming = d > (h.aiming ? DRAG * 0.6 : DRAG); return; }
  if (h.role !== 'stick') return;
  if (d > REACH * 1.2) { const k = 1 - REACH * 1.2 / d; h.ox += dx * k; h.oy += dy * k; }   // the stick follows the thumb, so turning back is quick
  const v = (h.y - h.oy) / REACH, w = Math.abs(h.x - h.ox) / REACH;
  h.up = -v > (h.up ? 0.4 : 0.66) && -v > w * 0.8; h.low = v > (h.low ? 0.45 : 0.66) && v > w;
}
// The same input object the keyboard and gamepads give. `assist` points the pistol at the opponent; dragging from Fire takes over.
export function readTouch(assist, steer) {
  const s = held('stick'), f = held('fire'), now = performance.now();
  const on = k => { const hit = !!held(k) || now - (tapped[k] || -1e9) < LATCH; delete tapped[k]; return hit; };
  const v = s ? (s.x - s.ox) / REACH : 0, mx = Math.abs(v) < 0.2 ? 0 : Math.max(-1, Math.min(1, v / 0.6));
  return { mx, jump: on('jump') || !!(s && s.up), down: !!(s && s.low), aim: f && f.aiming ? steer(Math.atan2(f.y - f.oy, f.x - f.ox)) : assist(), fire: on('fire'), parry: on('parry') };
}
function paint() {
  const s = held('stick'), [rx, ry] = spots.rest || [0, 0], x = s ? s.ox : rx, y = s ? s.oy : ry, dx = s ? s.x - s.ox : 0, dy = s ? s.y - s.oy : 0, d = Math.hypot(dx, dy) || 1, k = Math.min(1, REACH / d);
  parts.stick.style.transform = `translate(${x - 58}px,${y - 58}px)`; parts.stick.classList.toggle('on', !!s); parts.stick.firstChild.style.transform = `translate(${dx * k}px,${dy * k}px)`;
  for (const n of ['fire', 'jump', 'parry']) parts[n].classList.toggle('on', !!held(n));
}
// Fills the screen and holds it sideways where the browser allows it (Android). iPhones simply carry on.
export async function fillScreen() {
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch {}
}
export function leaveFull() { try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch {} }
