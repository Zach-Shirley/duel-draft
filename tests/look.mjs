// Pictures of real fights for looking at. Usage: node tests/look.mjs <name> [arena] [builds JSON] [level] [seconds,seconds]. Muted, one browser.
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const [, , name, arena = 'main_stage', builds = '[[],[]]', level = '4', at = '1.5,2.5,3.5'] = process.argv; fs.mkdirSync('.shots/look', { recursive: true });
const br = await chromium.launch({ args: ['--mute-audio'] });
try { const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => console.log('ERR', e.message)); await pg.goto('http://localhost:4178/'); await pg.waitForTimeout(300);
  await pg.evaluate(([a, b, l]) => { __duel.setTesting(true); Object.assign(__duel.save, { mute: true, help: true, learnt: { done: 1 } }); __duel.save.quick.level = l; __duel.acts.startQuick(); __duel.G.m.builds = b; __duel.arena(a); __duel.auto(l); }, [arena, JSON.parse(builds), +level]);
  await pg.waitForFunction(() => __duel.mode === 'fight'); let last = 0, i = 0; for (const s of at.split(',').map(Number)) { await pg.waitForFunction(t => __duel.G.st.t >= t || __duel.mode !== 'fight', s); await pg.screenshot({ path: `.shots/look/${name}-${++i}.png` }); }
} finally { await br.close(); }
