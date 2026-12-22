// Turns mouse, keyboard or gamepad into the one input object the rules understand.
import { save } from './save.js';
import { canTouch, readTouch, clearTouch } from './touch.js';
export const DEVICES = { mouse: 'Mouse + WASD', keysL: 'Keyboard, left side', keysR: 'Keyboard, right side', pad0: 'Gamepad 1', pad1: 'Gamepad 2' };
if (canTouch) DEVICES.touch = 'Touch screen';
export const DEFAULT_KEYS = {
  mouse: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS', parry: 'ShiftLeft' },
  keysL: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS', fire: 'KeyF', parry: 'KeyG', up: 'KeyR', low: 'KeyV' },
  keysR: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown', fire: 'KeyK', parry: 'KeyL', up: 'KeyO', low: 'KeyI' },
};
export const ACTIONS = { left: 'Move left', right: 'Move right', jump: 'Jump', down: 'Drop / fall fast', fire: 'Fire', parry: 'Parry', up: 'Aim higher', low: 'Aim lower' };
export const keysOf = d => ({ ...DEFAULT_KEYS[d], ...(save.keys[d] || {}) });
export const keyName = c => ({ ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', Space: 'Space', Period: '.', Comma: ',', Slash: '/', Semicolon: ';' }[c] || c.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num '));
export const down = new Set(); export const mouse = { x: 640, y: 360, l: false, r: false };
let view = (x, y) => [x, y]; export const setView = f => { view = f; };
let onKey = null; export const setKeyHandler = f => { onKey = f; };
export function attach(canvas) {
  addEventListener('keydown', e => { if (onKey && onKey(e)) { e.preventDefault(); return; } if (/^(Arrow|Space)/.test(e.code) && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)) e.preventDefault(); down.add(e.code); });
  addEventListener('keyup', e => down.delete(e.code));
  addEventListener('blur', () => { down.clear(); mouse.l = mouse.r = false; });
  const pos = e => { const r = canvas.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width * 1280; mouse.y = (e.clientY - r.top) / r.height * 720; };
  addEventListener('mousemove', pos);
  canvas.addEventListener('mousedown', e => { pos(e); if (e.button === 0) mouse.l = true; if (e.button === 2) mouse.r = true; e.preventDefault(); });
  addEventListener('mouseup', e => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
}
export const clearHeld = () => { down.clear(); mouse.l = mouse.r = false; };
const pads = () => (navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []);
export const padCount = () => pads().length;
const mem = [{ aim: null, tilt: 0 }, { aim: null, tilt: 0 }];
export const resetAim = () => mem.forEach(m => { m.aim = null; m.tilt = 0; });

// Keyboard-only players get their gun pointed at the opponent, with a little lag. Leading and arcing stay up to them.
function assisted(st, i, tilt) {
  const p = st.players[i], f = st.players[1 - i], m = mem[i], want = Math.atan2(f.y - p.y, f.x - p.x);
  if (m.aim === null) m.aim = p.aim;
  if (f.hidden <= 0) { let d = want - m.aim; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; m.aim += Math.max(-0.16, Math.min(0.16, d)); }
  m.tilt += (tilt * 0.62 - m.tilt) * 0.16;
  return m.aim - m.tilt * (Math.cos(m.aim) >= 0 ? 1 : -1);
}
export function read(device, st, i) {
  const p = st.players[i];
  if (device === 'touch') return readTouch(() => assisted(st, i, 0), a => (mem[i].aim = a));
  if (device === 'mouse') {
    const k = keysOf('mouse'), [ax, ay] = view(mouse.x, mouse.y);
    return { mx: (down.has(k.right) ? 1 : 0) - (down.has(k.left) ? 1 : 0), jump: down.has(k.jump) || down.has('Space'), down: down.has(k.down), aim: Math.atan2(ay - p.y + 4, ax - p.x), fire: mouse.l, parry: mouse.r || down.has(k.parry) };
  }
  if (device.startsWith('keys')) {
    const k = keysOf(device), h = a => down.has(k[a]);
    return { mx: (h('right') ? 1 : 0) - (h('left') ? 1 : 0), jump: h('jump'), down: h('down'), aim: assisted(st, i, (h('up') ? 1 : 0) - (h('low') ? 1 : 0)), fire: h('fire'), parry: h('parry') };
  }
  const g = pads()[+device.slice(3)]; if (!g) return { mx: 0, jump: false, down: false, aim: p.aim, fire: false, parry: false };
  const b = n => g.buttons[n] && g.buttons[n].value > 0.4, ax = n => g.axes[n] || 0, m = mem[i];
  if (Math.hypot(ax(2), ax(3)) > 0.35) m.aim = Math.atan2(ax(3), ax(2));
  return { mx: Math.abs(ax(0)) > 0.3 ? ax(0) : (b(15) ? 1 : 0) - (b(14) ? 1 : 0), jump: b(0), down: ax(1) > 0.6 || b(13), aim: m.aim ?? p.aim, fire: b(7) || b(5), parry: b(6) || b(4) };
}
// Menu presses from gamepads, edge-triggered
const was = {};
export function padMenu() {
  const out = []; pads().forEach((g, n) => { const v = { left: g.buttons[14]?.pressed || g.axes[0] < -0.6, right: g.buttons[15]?.pressed || g.axes[0] > 0.6, ok: g.buttons[0]?.pressed, start: g.buttons[9]?.pressed }; for (const k in v) { const id = n + k; if (v[k] && !was[id]) out.push({ n, k }); was[id] = v[k]; } });
  return out;
}
