// Phase 2 world map + stage select (Playwright). Env: URL (default http://localhost:8147/). Phone = 844x390 touch (real taps + CDP joystick), desktop = 1280x800 keyboard + mouse.
import { chromium, devices } from 'playwright';
const URL = process.env.URL || 'http://localhost:8147/';
const VIEWS = { 'phone 844x390': { ...devices['iPhone 13 landscape'], viewport: { width: 844, height: 390 } }, 'desktop 1280x800': { viewport: { width: 1280, height: 800 } } };
const b = await chromium.launch(); let fail = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) fail++; };
const W = ms => new Promise(r => setTimeout(r, ms));
for (const [name, dev] of Object.entries(VIEWS)) {
  const touch = !!dev.hasTouch, ctx = await b.newContext(dev), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  const cdp = touch ? await ctx.newCDPSession(p) : null; const tp = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const st = () => p.evaluate(() => ({ scene: __inu.scene, sel: __inu.map.sel, banner: __inu.map.banner?.kind || null, kind: __inu.runKind, stage: __inu.g?.stage, mode: __inu.g?.mode, tip: __inu.tutTip?.step || null, prog: __inu.progress() }));
  const ls = k => p.evaluate(k => localStorage.getItem(k), k);
  const cvTap = async (x, y) => { const bx = await p.locator('#screen').boundingBox(), px = bx.x + x * bx.width / 256, py = bx.y + y * bx.height / 240; if (touch) await p.touchscreen.tap(px, py); else await p.mouse.click(px, py); await W(150); };
  const go = async () => { if (touch) { const c = await p.locator('[data-k="jump"]').boundingBox(); await p.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2); } else await p.keyboard.press('Enter'); await W(200); };
  const nav = async d => { if (touch) { const sb = await p.locator('#stick').boundingBox(), cx = sb.x + sb.width / 2, cy = sb.y + sb.height / 2, o = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[d];
      await tp('touchStart', [{ x: cx, y: cy, id: 1 }]); await tp('touchMove', [{ x: cx + o[0] * sb.width * 0.4, y: cy + o[1] * sb.width * 0.4, id: 1 }]); await W(80); await tp('touchEnd', []); }
    else await p.keyboard.press({ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }[d]); await W(120); };
  const waitScene = async (s, n = 80) => { for (let i = 0; i < n && (await st()).scene !== s; i++) await W(100); };
  const quiet = () => p.evaluate(() => { const g = __inu.g; g.hazards = []; g.spawnT = 999; g.fleaT = 999; });
  const clearNow = () => p.evaluate(() => { const g = __inu.g; g.pups.forEach((q, i) => { if (!q.freed) { q.freed = true; g.freed[i] = true; } }); g.saved = (g.saved || 0) + g.pups.length; if (g.exit) { g.player.x = g.exit.x; g.player.y = g.exit.y; g.player.state = 'walk'; } else { const E = window.__E; } });
  await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload(); await W(1500);
  let s = await st(); ok(s.scene === 'title', name + ': boots to the title');
  if (touch) { const c = await p.locator('[data-k="start"]').boundingBox(); await p.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2); } else await p.keyboard.press('Enter');
  await W(500); s = await st(); ok(s.scene === 'map' && s.sel === 'classic', name + ': START opens the world map, cursor on CLASSIC RUN');
  ok(s.prog.unlocked === 1 && s.prog.stars.flat().every(v => !v), name + ': new player: stage 1 open, no stars');
  await nav('right'); s = await st(); ok(s.sel === 0, name + ': ' + (touch ? 'joystick' : 'arrow') + ' right picks stage 1');
  await nav('right'); s = await st(); ok(s.sel === 1, name + ': next node is stage 2');
  await go(); s = await st(); ok(s.scene === 'map' && s.banner === 'locked', name + ': stage 2 is locked (stays on map, LOCKED banner)');
  await nav('down'); s = await st(); ok(s.sel === 'classic', name + ': down jumps to CLASSIC RUN');
  await nav('up'); s = await st(); ok(s.sel === 0, name + ': up returns to stage 1');
  // tap a node to pick, tap again to play
  await cvTap(214, 76); s = await st(); ok(s.sel === 3 && s.scene === 'map', name + ': ' + (touch ? 'tap' : 'click') + ' on a node picks it');
  await cvTap(40, 118); s = await st(); ok(s.sel === 0, name + ': picks stage 1'); await cvTap(40, 118); s = await st();
  ok(s.scene === 'game' && s.kind === 'stage' && s.stage === 0, name + ': second tap enters STAGE PLAY stage 1');
  for (let i = 0; i < 40 && (await st()).mode !== 'play'; i++) await W(100); await W(150); s = await st();
  ok(s.tip === 'walk', name + ': stage-1 tutorial still runs for a new player (tip ' + s.tip + ')');
  await quiet(); await clearNow(); await W(300); s = await st(); ok(s.mode === 'clear', name + ': stage cleared');
  await waitScene('map'); s = await st();
  ok(s.scene === 'map' && s.banner === 'clear' && s.sel === 1, name + ': back on the map after the clear, cursor moved to newly opened stage 2');
  ok(s.prog.unlocked === 2 && s.prog.stars[0][0] && s.prog.stars[0][1], name + ': stars saved (all pups + no hits), stage 2 open');
  ok(JSON.parse(await ls('inu-rescue.progress')).v === 1, name + ': progress in its own versioned key');
  ok(await ls('inu-rescue.leaderboard.v2') === null && await ls('inu-rescue.bones') === null, name + ': stage play wrote no leaderboard entry and no Bones');
  ok(await ls('inu-rescue.tutorial') === '{"v":1,"done":true}', name + ': clearing stage 1 marks the tutorial done');
  // stage 2, run out of lives -> map, still nothing ranked
  await W(400); await go(); s = await st(); ok(s.scene === 'game' && s.kind === 'stage' && s.stage === 1, name + ': enter stage 2 from the map');
  await p.evaluate(async () => { for (let i = 0; i < 40 && __inu.g.mode !== 'play'; i++) await new Promise(r => setTimeout(r, 100)); const E = await import('./src/engine.js'); __inu.g.lives = 1; E.killPlayer(__inu.g, 'yarn'); });
  await waitScene('map'); s = await st(); ok(s.scene === 'map' && s.banner === 'out' && s.sel === 1, name + ': out of lives returns to the map (TRY AGAIN)');
  ok(await ls('inu-rescue.leaderboard.v2') === null, name + ': still no leaderboard entry from stage play');
  // classic run from the map behaves as before (name entry)
  await nav('down'); await W(400); await go(); s = await st(); ok(s.scene === 'game' && s.kind === 'classic' && s.stage === 0, name + ': CLASSIC RUN starts the original run at stage 1');
  await p.evaluate(async () => { for (let i = 0; i < 40 && __inu.g.mode !== 'play'; i++) await new Promise(r => setTimeout(r, 100)); const E = await import('./src/engine.js'); __inu.g.lives = 1; E.killPlayer(__inu.g, 'yarn'); });
  await waitScene('entry', 60); s = await st(); ok(s.scene === 'entry', name + ': classic game over still goes to initials / leaderboard');
  // back to title from the map
  await p.goto(URL); await W(1200); if (touch) await go(); else await p.keyboard.press('Enter'); await W(400);
  if (touch) { await cvTap(222, 213); } else await p.keyboard.press('Escape'); await W(200); s = await st(); ok(s.scene === 'title', name + ': ' + (touch ? '< TITLE tap' : 'Esc') + ' returns to the title');
  // old save
  const old = { 'inu-rescue.leaderboard.v2': '[{"name":"OLD","stage":3,"height":50,"timeMs":90000,"score":5000,"date":"2026-11-01"}]', 'inu-rescue.settings': '{"joystick":true,"muted":false,"volume":40}', 'inu-rescue.bones': '{"bones":7,"day":"2026-11-01"}' };
  await p.evaluate(o => { localStorage.clear(); for (const k in o) localStorage.setItem(k, o[k]); }, old); await p.reload(); await W(1200); await go(); s = await st();
  ok(s.scene === 'map' && s.prog.unlocked === 3, name + ': old save (reached stage 3) opens stages 1-3 on the map');
  ok(await p.evaluate(o => Object.keys(o).every(k => localStorage.getItem(k) === o[k]), old) && await ls('inu-rescue.progress') === null, name + ': old keys unchanged, nothing written just by opening the map');
  if (touch) { const cv = await p.locator('#screen').boundingBox(); ok(cv.width >= 380 && cv.height >= 360, name + ': map canvas fills the landscape height (' + Math.round(cv.width) + 'x' + Math.round(cv.height) + ')'); }
  ok(errs.length === 0, name + ': no page errors ' + errs.join('|').slice(0, 200)); await ctx.close();
}
await b.close(); console.log(fail ? fail + ' FAILED' : 'ALL PASS'); process.exit(fail ? 1 : 0);
