// Stage-1 tutorial behaviour (Playwright). Env: URL (default http://localhost:8137/). Real CDP touch for the phone view (joystick).
import { chromium, devices } from 'playwright';
const URL = process.env.URL || 'http://localhost:8137/';
const VIEWS = { 'phone 844x390': { ...devices['iPhone 13 landscape'], viewport: { width: 844, height: 390 } }, 'desktop 1280x800': { viewport: { width: 1280, height: 800 } } };
const b = await chromium.launch(); let fail = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) fail++; };
const W = ms => new Promise(r => setTimeout(r, ms));
for (const [name, dev] of Object.entries(VIEWS)) {
  const touch = !!dev.hasTouch;
  const ctx = await b.newContext(dev), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  const cdp = touch ? await ctx.newCDPSession(p) : null;
  const tp = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const st = () => p.evaluate(() => ({ scene: __inu.scene, mode: __inu.g?.mode, tip: __inu.tutTip?.step || null, hint: __inu.tutTip?.hint || null, x: __inu.g?.player.x, y: __inu.g?.player.y, ps: __inu.g?.player.state }));
  const start = async () => { if (touch) { const c = await p.locator('[data-k="start"]').boundingBox(); await p.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2); } else await p.keyboard.press('Enter'); for (let i = 0; i < 60 && (await st()).mode !== 'play'; i++) await W(100); await W(150); };
  const quiet = () => p.evaluate(() => { const g = __inu.g; g.hazards = []; g.spawnT = 999; g.fleaT = 999; g.lives = 5; });
  await p.goto(URL + '?stage=1'); await W(1200);
  // old save: existing keys must survive untouched, and a returning player (runs on file) gets no tips
  const old = { 'inu-rescue.leaderboard.v2': '[{"name":"OLD","stage":2,"height":50,"timeMs":90000,"score":5000,"saved":1}]', 'inu-rescue.settings': '{"joystick":false,"muted":false,"volume":40}', 'inu-rescue.bones': '{"bones":7,"day":"2026-11-01"}' };
  await p.evaluate(o => { for (const k in o) localStorage.setItem(k, o[k]); }, old); await p.reload(); await W(1200); await start();
  let s = await st(); ok(s.tip === null && !(await p.locator('#tut-skip').isVisible()), name + ': returning player (old save) sees no tips');
  ok(await p.evaluate(o => Object.keys(o).every(k => localStorage.getItem(k) === o[k]) && localStorage.getItem('inu-rescue.tutorial') === null, old), name + ': old save keys unchanged, no tutorial key written');
  // fresh player
  await p.evaluate(() => localStorage.clear()); await p.reload(); await W(1200);
  s = await st(); ok(s.scene === 'title' && s.tip === null, name + ': no tip on the title');
  await start(); s = await st(); ok(s.tip === 'walk', name + ': first tip is WALK (' + s.hint + ')');
  ok(touch ? /STICK/.test(s.hint) && !/D-?PAD/i.test(s.hint) : /LEFT/.test(s.hint), name + ': wording matches controls');
  ok(await p.locator('#tut-skip').isVisible(), name + ': SKIP TIPS chip visible');
  const cvb = await p.locator('canvas').boundingBox(), sk = await p.locator('#tut-skip').boundingBox();
  ok(sk.x >= cvb.x - 1 && sk.x + sk.width <= cvb.x + cvb.width + 1 && sk.y > cvb.y + cvb.height * 0.5 && sk.y + sk.height <= cvb.y + cvb.height + 1, name + ': chip sits inside the canvas, low on the right beside the tip banner');
  await quiet();
  if (touch) { const sb = await p.locator('#stick').boundingBox(), cx = sb.x + sb.width / 2, cy = sb.y + sb.height / 2;
    await tp('touchStart', [{ x: cx, y: cy, id: 0 }]); await tp('touchMove', [{ x: cx + sb.width * 0.4, y: cy, id: 0 }]); await W(600); await quiet(); s = await st();
    ok(s.tip === 'climb', name + ': joystick right walks the hero -> tip becomes CLIMB (x ' + s.x.toFixed(0) + ')');
    await tp('touchEnd', []); }
  else { await p.keyboard.down('ArrowRight'); await W(600); await p.keyboard.up('ArrowRight'); await quiet(); s = await st(); ok(s.tip === 'climb', name + ': keys walk the hero -> tip becomes CLIMB'); }
  // walk to the ladder x=110 and climb for real
  for (let i = 0; i < 80; i++) { s = await st(); if (Math.abs(s.x - 110) < 2.5) break; const k = s.x < 110 ? 'ArrowRight' : 'ArrowLeft'; await p.keyboard.down(k); await W(Math.max(17, Math.min(100, Math.abs(s.x - 110) / 54 * 1000))); await p.keyboard.up(k); await quiet(); }
  await p.keyboard.down('ArrowUp'); await W(1300); await p.keyboard.up('ArrowUp'); await quiet(); s = await st();
  ok(s.ps === 'climb' || s.y < 225, name + ': real climb works with tips on (y ' + s.y.toFixed(0) + ')'); ok(s.tip === 'jump', name + ': tip becomes JUMP after climbing (' + s.tip + ')');
  await p.keyboard.down('ArrowLeft'); await W(200); await p.keyboard.up('ArrowLeft'); await quiet(); await p.keyboard.press('Space'); await W(500); await quiet(); s = await st(); ok(s.tip === 'pup', name + ': tip becomes FREE THE PUP after a jump');
  await p.evaluate(() => { const g = __inu.g; g.player.x = g.pups[0].x; g.player.y = g.pups[0].y; g.player.state = 'walk'; }); await W(300); await quiet(); s = await st();
  ok(s.tip === 'van', name + ': tip becomes REACH THE VAN once the pup is freed');
  // skip: persists, hides, no tips on reload / next game
  await p.locator('#tut-skip').click(); await W(150); s = await st(); ok(s.tip === null && !(await p.locator('#tut-skip').isVisible()), name + ': SKIP TIPS hides tips');
  ok(await p.evaluate(() => localStorage.getItem('inu-rescue.tutorial')) === '{"v":1,"done":true}', name + ': done flag saved under its own key');
  await p.reload(); await W(1200); await start(); s = await st(); ok(s.tip === null, name + ': tips stay gone after reload');
  // forced replay + finishing stage 1 marks it done
  await p.evaluate(() => localStorage.clear()); await p.goto(URL + '?stage=1&tutorial=1'); await W(1200); await start(); await quiet(); s = await st(); ok(s.tip === 'walk', name + ': ?tutorial=1 replays the tips');
  await p.evaluate(() => { const g = __inu.g; g.pups.forEach((q, i) => { q.freed = true; g.freed[i] = true; }); g.player.x = g.exit.x; g.player.y = g.exit.y; }); await W(400);
  s = await st(); ok(s.mode === 'clear' && s.tip === null, name + ': clearing stage 1 ends the tips'); ok(await p.evaluate(() => localStorage.getItem('inu-rescue.tutorial')) === '{"v":1,"done":true}', name + ': clear saves done');
  // stage 2+ never shows tips; ?tutorial=0 never shows
  await p.evaluate(() => localStorage.clear()); await p.goto(URL + '?stage=2'); await W(1000); await start(); s = await st(); ok(s.tip === null, name + ': starting at stage 2 shows no tips');
  await p.goto(URL + '?stage=1&tutorial=0'); await W(1000); await start(); s = await st(); ok(s.tip === null, name + ': ?tutorial=0 shows no tips');
  ok(errs.length === 0, name + ': no page errors ' + errs.join('|').slice(0, 150)); await ctx.close();
}
await b.close(); console.log(fail ? fail + ' FAILED' : 'ALL PASS'); process.exit(fail ? 1 : 0);
