// Takes one picture of a bot fight in each arena (muted). Usage: node tests/gallery.mjs [url] [arena,arena]
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const url = process.argv[2] || 'http://localhost:4178/'; fs.mkdirSync('.shots/g', { recursive: true });
const br = await chromium.launch({ args: ['--mute-audio'] });
try { const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => console.log('ERR', e.message)); await pg.goto(url);
  const ids = process.argv[3] ? process.argv[3].split(',') : ['main_stage', 'catwalks', 'lifts', 'prop_room', 'trolley', 'the_well', 'rope_bridge', 'royal_boxes', 'carousel', 'backstage', 'furnace', 'crows_nest', 'fly_loft', 'staircase'];
  await pg.evaluate(() => { __duel.setTesting(true); __duel.save.mute = true; __duel.save.help = true; __duel.acts.startQuick(); });
  for (const id of ids) { await pg.evaluate(id => { __duel.G.m.builds = [['twin_barrel'], ['cannonball']]; __duel.arena(id); __duel.auto(4); }, id); await pg.waitForTimeout(3600); await pg.screenshot({ path: `.shots/g/${id}.jpg`, type: 'jpeg', quality: 80 }); }
  const ms = await pg.evaluate(async () => { const t = performance.now(); let n = 0; while (performance.now() - t < 1500) { await new Promise(requestAnimationFrame); n++; } return n / 1.5; }); console.log('frames a second, software drawing', ms.toFixed(0));
} finally { await br.close(); }
