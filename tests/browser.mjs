// Real-browser check. Needs Playwright: set PLAYWRIGHT to its folder. Always muted, one browser, closed at the end.
// Usage: node tests/browser.mjs [url]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const url = process.argv[2] || 'http://localhost:4178/', dir = path.resolve('.shots'); fs.mkdirSync(dir, { recursive: true });
const errs = []; let bad = 0; const ok = (n, v, x = '') => { console.log(`${v ? 'ok  ' : 'FAIL'} ${n} ${x}`); if (!v) bad++; };
const br = await chromium.launch({ args: ['--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.setDefaultTimeout(15000);
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const shot = n => pg.screenshot({ path: `${dir}/${n}.png` }), D = f => pg.evaluate(f), on = t => pg.getByRole('button', { name: t }).first().click();
  await pg.goto(url); await pg.waitForTimeout(500); await D(() => { __duel.setTesting(true); __duel.save.mute = true; }); await shot('home');
  await on('Quick duel'); await on('Veteran'); await on('Start duel'); await pg.getByRole('heading', { name: 'How to play' }).waitFor(); await shot('help'); await on('Start');
  await pg.locator('button.card').first().waitFor(); await shot('draft-opening'); await pg.waitForTimeout(300); ok('opening offer is 4 cards', await pg.locator('button.card').count() === 4);
  await pg.keyboard.press('2'); await pg.waitForTimeout(100); ok('rival drafts next', (await pg.locator('h2').textContent()).includes('drafts')); await shot('draft-rival'); await on('Fight');
  await pg.waitForTimeout(700); await shot('intro'); await pg.waitForTimeout(1300); ok('fight starts', await D(() => __duel.mode) === 'fight');
  // hands on: move, jump, fire and parry with real keys and mouse
  const x0 = await D(() => __duel.G.st.players[0].x); await pg.mouse.move(900, 300); await pg.keyboard.down('d'); await pg.waitForTimeout(350); await pg.keyboard.up('d'); await pg.keyboard.press('Space', { delay: 80 }); await pg.mouse.down(); await pg.waitForTimeout(500); await pg.mouse.up(); await pg.mouse.click(900, 300, { button: 'right', delay: 60 }); await pg.waitForTimeout(60);
  const s = await D(() => { const p = __duel.G.st.players[0]; return { x: p.x, shots: p.stats.shots, par: p.stats.parries, t: __duel.G.st.t }; }); ok('keys and mouse drive the duelist', s.x > x0 + 30 && s.shots > 0 && s.par > 0, JSON.stringify(s)); await shot('fight');
  await pg.keyboard.press('Escape'); ok('pause', await D(() => __duel.mode) === 'paused'); await shot('pause'); const t1 = await D(() => __duel.G.st.t); await pg.waitForTimeout(300); ok('clock stops while paused', t1 === await D(() => __duel.G.st.t)); await on('Resume');
  await D(() => __duel.auto(5)); await pg.waitForTimeout(1500); await shot('fight2');
  // play the rest of the match without drawing
  let n = 0, five = false; while (n++ < 80) { const m = await D(() => { const m = __duel.skip(); if (m === 'draft') { const k = __duel.G.offer.length; __duel.G.ready = 0; __duel.take(0); return 'draft' + k; } return m; }); if (m === 'draft5') five = true; if (m === 'end') break; if (n === 4) { await pg.waitForTimeout(2300); await shot('mid'); } }
  ok('match finishes', await D(() => __duel.mode) === 'end', `after ${n} steps`); await shot('end'); ok('finished match clears the continue slot', await D(() => __duel.save.going === null));
  await on('Rematch'); ok('rematch goes straight to a draft', await pg.locator('button.card').count() === 4); await pg.waitForTimeout(300); await pg.locator('button.card').first().click(); await on('Fight'); await pg.waitForTimeout(300);
  await pg.reload(); await pg.waitForTimeout(400); await D(() => __duel.setTesting(true)); ok('continue button after reload', await pg.getByRole('button', { name: /Continue duel/ }).count() === 1); await on(/Continue duel/); await pg.waitForTimeout(2000); ok('continued match runs with its cards', await D(() => __duel.G.m.builds[0].length === 1 && __duel.mode === 'fight')); await pg.keyboard.press('Escape'); await on('Leave duel');
  await on('Solo ladder'); await shot('ladder'); await on('Back'); await on('Card collection'); await shot('cards'); ok('all cards listed', await pg.locator('.card').count() >= 50, String(await pg.locator('.card').count())); await on('Back');
  await on('Card lab'); for (const c of ['grapeshot', 'splinter', 'rubber_rounds', 'firecracker', 'copycat', 'bloodhound']) await pg.locator(`[data-v="${c}"]`).click(); await shot('lab'); await on('Try it'); await D(() => __duel.auto(4)); await pg.waitForTimeout(4500); await shot('combo');
  await pg.keyboard.press('Escape'); await on('Leave duel'); await on('Back'); await on('Settings'); await shot('settings'); await on(/^Jump: W/); await pg.keyboard.press('i'); ok('rebinding a key', await pg.getByRole('button', { name: 'Jump: I' }).count() === 1); await on('Reset keys'); await on('Back');
  // two players on one keyboard
  await on('Two players'); await shot('two'); await on('Start duel'); await pg.waitForTimeout(300); await pg.keyboard.press('f'); await pg.waitForTimeout(350); await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('k'); await pg.waitForTimeout(1900);
  const a = await D(() => __duel.G.st.players.map(p => p.x)); await pg.keyboard.down('a'); await pg.keyboard.down('ArrowLeft'); await pg.keyboard.down('f'); await pg.keyboard.down('k'); await pg.waitForTimeout(400); const b = await D(() => __duel.G.st.players.map(p => [p.x, p.stats.shots])); for (const k of ['a', 'ArrowLeft', 'f', 'k']) await pg.keyboard.up(k);
  ok('both keyboard players move and fire at once', b[0][0] < a[0] && b[1][0] < a[1] && b[0][1] > 0 && b[1][1] > 0, JSON.stringify([a, b])); await shot('two-fight');
  // lost picture
  await D(() => document.querySelector('#view').dispatchEvent(new Event('contextlost', { cancelable: true }))); ok('lost picture pauses the duel', await D(() => __duel.mode) === 'lost'); await D(() => document.querySelector('#view').dispatchEvent(new Event('contextrestored'))); ok('and comes back paused', await D(() => __duel.mode) === 'paused');
  const rate = await D(async () => { __duel.acts.unpause(); const t = __duel.G.st.t; const n = performance.now(); await new Promise(r => setTimeout(r, 1500)); return (__duel.G.st.t - t) / ((performance.now() - n) / 1000); }); console.log('     game speed in this software-drawn browser', rate.toFixed(2));
  // phone
  const ph = await br.newPage({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true }); await ph.goto(url); await ph.waitForTimeout(500); await ph.screenshot({ path: `${dir}/phone.png` }); ok('phone has no sideways scroll', await ph.evaluate(() => document.documentElement.scrollWidth <= 375)); ok('phone starts with touch controls', await ph.evaluate(() => { __duel.acts.quick(); return document.querySelector('[data-ch=quickDevice]').value === 'touch'; }));
  ok('no page errors', !errs.length, errs.slice(0, 4).join(' | '));
} catch (e) { ok('run completed', false, e.message.slice(0, 400)); console.log(errs); } finally { await br.close(); }
process.exit(bad ? 1 : 0);
