// Contact sheets for judging the art side by side. Usage: PLAYWRIGHT=... node tests/sheet.mjs [shots|fighters|cards|all] [url]. Muted, one browser.
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const what = process.argv[2] || 'all', url = process.argv[3] || 'http://localhost:4178/'; fs.mkdirSync('sheets', { recursive: true });
const br = await chromium.launch({ args: ['--mute-audio'] });
const page = async (w, h) => { const pg = await br.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => console.log('ERR', e.message)); await pg.goto(url); await pg.waitForTimeout(300); await pg.evaluate(() => { __duel.setTesting(true); __duel.save.mute = true; __duel.acts.pauseIdle?.(); }); return pg; };
const put = async (pg, name, type = 'png') => { const data = await pg.evaluate(t => window.__sheet.toDataURL('image/' + t, 0.9), type); fs.writeFileSync(`sheets/${name}.${type === 'png' ? 'png' : 'jpg'}`, Buffer.from(data.split(',')[1], 'base64')); console.log('sheets/' + name); };
try {
  const pg = await page(1280, 720);
  if (what === 'shots' || what === 'all') {
    await pg.evaluate(async () => {
      const A = await import(new URL('src/page/shots.js', location.href)), F = await import(new URL('src/page/fx.js', location.href)), { CARDS, CARD, buildStats } = await import(new URL('src/rules/cards.js', location.href)), { ARENA } = await import(new URL('src/rules/arenas.js', location.href)), E = await import(new URL('src/rules/engine.js', location.href));
      const one = CARDS.filter(c => c.kind === 'shots').map(c => [c.name, [c.id]]), M = [['No cards', []], ...one, ['Rubber x3', ['rubber_rounds', 'rubber_rounds', 'rubber_rounds']], ['Heavy x3', ['heavy_slug', 'heavy_slug', 'heavy_slug']], ['Slow Burn x3', ['slow_burn', 'slow_burn', 'slow_burn']], ['Keg x2', ['powder_keg', 'powder_keg']], ['Cannonball + Burn + Rubber', ['cannonball', 'slow_burn', 'rubber_rounds', 'rubber_rounds']], ['Snow + Cold + Splinter', ['snowball', 'cold_snap', 'splinter']], ['Hound + Firecracker + Leech', ['bloodhound', 'firecracker', 'blood_price']], ['Mortar + Keg + Burn', ['mortar', 'powder_keg', 'slow_burn']], ['Dead Level + Long View + One Good', ['dead_level', 'long_view', 'one_good_shot']], ['Corkscrew + Stage Door', ['corkscrew', 'stage_door']], ['Everything', ['cannonball', 'rubber_rounds', 'trick_angle', 'slow_burn', 'firecracker', 'splinter', 'stage_door', 'bloodhound', 'blood_price']]];
      const cols = 6, cw = 330, ch = 190, rows = Math.ceil(M.length / cols), o = window.__sheet = document.createElement('canvas'); o.width = cols * cw; o.height = rows * ch; const c = o.getContext('2d'); c.fillStyle = '#1c0a11'; c.fillRect(0, 0, o.width, o.height);
      M.forEach(([name, ids], i) => {
        F.clearFx(); const st = E.createRound({ arena: { id: 'x', solids: [], spawns: [[150, 300], [1240, 300]] }, builds: [ids, []] }), S = st.players[0].S; A.register(S, ids); const idle = { mx: 0, aim: 0 };
        const fire = () => { st.players[0].y = 300; st.players[0].x = 150; }; for (let k = 0; k < (S.patient ? 75 : 10); k++) { fire(); E.step(st, [idle, idle]); }
        const col = i % 2 ? '#5ec8ff' : '#ff7a5c', x = (i % cols) * cw, y = ((i / cols) | 0) * ch, t = document.createElement('canvas'); t.width = 400; t.height = 300; const tc = t.getContext('2d');
        for (let k = 0; k < 15; k++) { fire(); st.ev.length = 0; E.step(st, [{ ...idle, fire: k === 0, aim: -0.08 }, idle]); for (const e of st.ev) if (e.k === 'shot') A.muzzle(e, col, st.players[0]); F.moveFx(1 / 60); tc.globalCompositeOperation = 'lighter'; for (const s of st.shots) A.drawTrail(tc, s, st.t, col, st.players[0], st.shots.length); tc.globalCompositeOperation = 'source-over'; }
        c.save(); c.beginPath(); c.rect(x + 3, y + 3, cw - 6, ch - 6); c.clip(); c.fillStyle = '#34131f'; c.fillRect(x, y, cw, ch); const f = st.shots.filter(s => s.vx > 0), fx = f.length ? f.reduce((a, s) => a + s.x, 0) / f.length : 250, z = 1.5; c.translate(x + cw * 0.64, y + ch * 0.46); c.scale(z, z); c.translate(-fx, -(f.length ? f.reduce((a, s) => a + s.y, 0) / f.length : 300));
        c.globalCompositeOperation = 'lighter'; for (const s of st.shots) A.drawTrail(c, s, st.t, col, st.players[0], st.shots.length); c.globalCompositeOperation = 'source-over'; F.drawFx(c, false); for (const s of st.shots) A.drawShot(c, s, st.t, col); F.drawFx(c, true); c.restore();
        c.fillStyle = '#fbeee2'; c.font = '600 17px system-ui'; c.textAlign = 'left'; c.fillText(name, x + 14, y + ch - 14);
      }); F.clearFx();
    }); await put(pg, 'shots', 'jpeg');
  }
  if (what === 'fighters' || what === 'all') {
    await pg.evaluate(async () => {
      const u = p => new URL(p, location.href), A = await import(u('src/page/shots.js')), Q = await import(u('src/page/fighters.js')), F = await import(u('src/page/fx.js')), { CARDS } = await import(u('src/rules/cards.js')), E = await import(u('src/rules/engine.js'));
      const M = [['No cards', []], ...CARDS.filter(c => c.kind !== 'shots').map(c => [c.name, [c.id]]), ['Fortress', ['big_presence', 'big_presence', 'thick_coat', 'thick_coat', 'barbed_cloak', 'stitches', 'stand_firm']], ['Skater', ['roller_skates', 'light_feet', 'running_shot', 'small_target', 'parasol']], ['Parry master', ['quick_wrist', 'riposte', 'riposte', 'long_guard', 'sleight_of_hand', 'glass_bell', 'watch_lantern']], ['Cannon', ['cannonball', 'heavy_slug', 'heavy_slug', 'one_good_shot', 'last_word', 'patient_shot']], ['Shotgun', ['grapeshot', 'close_quarters', 'fish_hook', 'slow_burn', 'deep_pockets']], ['Gadgets', ['twin_barrel', 'long_view', 'cold_snap', 'stage_door', 'blood_price', 'hair_trigger', 'deep_pockets', 'deep_pockets']], ['Bounce', ['rubber_rounds', 'rubber_rounds', 'trick_angle', 'splinter', 'twin_barrel', 'firecracker']]];
      const cols = 8, cw = 240, ch = 270, rows = Math.ceil(M.length / cols), o = window.__sheet = document.createElement('canvas'); o.width = cols * cw; o.height = rows * ch; const c = o.getContext('2d'); c.fillStyle = '#1c0a11'; c.fillRect(0, 0, o.width, o.height);
      M.forEach(([name, ids], i) => {
        F.clearFx(); Q.resetFighters(); const st = E.createRound({ arena: { id: 'x', solids: [{ x: 0, y: 400, w: 1280, h: 40 }], spawns: [[300, 376], [1200, 376]] }, builds: [ids, []] }), p = st.players[0]; p.ids = ids; A.register(p.S, ids); const looks = [{ mask: ['plain', 'cat', 'moon', 'fox', 'owl', 'ram', 'bird', 'jester', 'crown', 'bone'][i % 10], color: i % 2 ? '#5ec8ff' : '#ff7a5c' }, {}];
        const t = document.createElement('canvas').getContext('2d'); for (let k = 0; k < 60; k++) { E.step(st, [{ mx: 0, aim: -0.12, parry: k === 54 && /Riposte|Long Guard|Quick Wrist/.test(name) }, { mx: 0, aim: 3 }]); Q.duelist(t, p, 0, st.t, looks); }
        const x = (i % cols) * cw, y = ((i / cols) | 0) * ch; c.save(); c.beginPath(); c.rect(x + 3, y + 3, cw - 6, ch - 6); c.clip(); c.fillStyle = '#4a1f2c'; c.fillRect(x, y, cw, ch); c.fillStyle = '#7a3a36'; c.fillRect(x, y + 222, cw, 60); c.translate(x + cw * 0.46, y + 222); c.scale(2.1, 2.1); c.translate(-p.x, -400); Q.duelist(c, p, 0, st.t, looks); c.restore(); c.fillStyle = '#fbeee2'; c.font = '600 17px system-ui'; c.fillText(name, x + 14, y + ch - 14);
      });
    }); await put(pg, 'fighters', 'jpeg');
  }
  if (what === 'cards' || what === 'all') {
    await pg.evaluate(async () => {
      const u = p => new URL(p, location.href), P = await import(u('src/page/art.js')), { CARDS } = await import(u('src/rules/cards.js')), L = CARDS;
      const cols = 9, k = 1, cw = 320 * k + 8, ch = 200 * k + 34, o = window.__sheet = document.createElement('canvas'); o.width = cols * cw; o.height = Math.ceil(L.length / cols) * ch; const c = o.getContext('2d'); c.fillStyle = '#14060a'; c.fillRect(0, 0, o.width, o.height); c.font = '600 19px system-ui';
      L.forEach((q, i) => { const x = (i % cols) * cw + 4, y = ((i / cols) | 0) * ch + 4; if (P.hasArt(q.id)) c.drawImage(P.picture(q.id, 1), x, y, 320 * k, 200 * k); else { c.fillStyle = '#f0f'; c.fillRect(x, y, 100, 100); } c.fillStyle = '#fbeee2'; c.fillText(q.name, x + 6, y + 200 * k + 21); });
    }); await put(pg, 'cards', 'jpeg');
  }
} finally { await br.close(); }
