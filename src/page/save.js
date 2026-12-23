const KEY = 'duel-draft:v1';
const fresh = () => ({ v: 1, sound: 0.7, mute: false, shake: true, follow: true, flash: true, target: 5, keys: {}, ladder: 0, cards: {}, record: { won: 0, lost: 0 }, help: false, tries: {}, learnt: {}, quick: { level: 1, device: 'mouse' }, two: ['keysL', 'keysR'], going: null });
export const save = load();
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === 'object') return { ...fresh(), ...d }; } catch {}
  return fresh();
}
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }
export function wipe() { const keep = { keys: save.keys, sound: save.sound, mute: save.mute }; for (const k in save) delete save[k]; Object.assign(save, fresh(), keep); store(); }
