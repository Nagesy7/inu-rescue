// Phase 2 paired screenshots. Env: URL, OUT, MODE=before|preview. 844x390 touch (iPhone 13 landscape) + 1280x800 desktop. Fresh device each view.
// BEFORE (live prod): title, then the flow after pressing START. PREVIEW: title, map, stage select, entering stage 1, back on the map after a clear.
// Hero / pup positions for the clear moment use the debug handle window.__inu (screenshots only).
import { chromium, devices } from 'playwright'; import { mkdirSync } from 'fs';
const URL = process.env.URL, OUT = process.env.OUT || '/workspace/inu-rescue-audit/phase2-world-map', MODE = process.env.MODE || 'preview';
mkdirSync(OUT, { recursive: true });
const VIEWS = { 'phone-844x390': { ...devices['iPhone 13 landscape'], viewport: { width: 844, height: 390 } }, 'desktop-1280x800': { viewport: { width: 1280, height: 800 } } };
const b = await chromium.launch(); const W = ms => new Promise(r => setTimeout(r, ms)); let fail = 0;
for (const [tag, dev] of Object.entries(VIEWS)) {
  const touch = !!dev.hasTouch, ctx = await b.newContext(dev), errs = [];
  // protected Vercel preview: run under `vc env run` and the short-lived OIDC token is added ONLY to requests for the preview origin (never logged)
  const tok = process.env.VERCEL_OIDC_TOKEN, origin = new globalThis.URL(URL).origin;
  if (process.env.PREVIEW_AUTH === '1' && tok) await ctx.route(u => u.origin === origin, r => r.continue({ headers: { ...r.request().headers(), 'x-vercel-trusted-oidc-idp-token': tok } }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  const shot = async n => { await p.screenshot({ path: OUT + '/' + MODE + '-' + tag + '-' + n + '.png' }); console.log('shot', MODE + '-' + tag + '-' + n); };
  const st = () => p.evaluate(() => ({ scene: __inu.scene, mode: __inu.g?.mode }));
  const press = async k => { if (touch) { const c = await p.locator('[data-k="' + k + '"]').boundingBox(); await p.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2); } else await p.keyboard.press('Enter'); };
  const nav = async d => { if (touch) { const cdp = await ctx.newCDPSession(p), sb = await p.locator('#stick').boundingBox(), cx = sb.x + sb.width / 2, cy = sb.y + sb.height / 2;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 1 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + (d === 'right' ? 1 : -1) * sb.width * 0.4, y: cy, id: 1 }] }); await W(80); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else await p.keyboard.press(d === 'right' ? 'ArrowRight' : 'ArrowLeft'); await W(200); };
  await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload(); await W(3000);
  await shot('01-title');
  await press('start'); await W(700);
  if (MODE === 'before') {
    await shot('02-after-start'); for (let i = 0; i < 40 && (await st()).mode !== 'play'; i++) await W(100); await W(1000); await shot('03-stage1-play');
  } else {
    await shot('02-map'); await nav('right'); await W(400); await shot('03-stage-select-stage1');
    await nav('right'); await W(300); await shot('04-stage-select-locked');
    await nav('left'); await W(300); await press('jump'); await W(600); await shot('05-entering-stage1');
    for (let i = 0; i < 40 && (await st()).mode !== 'play'; i++) await W(100); await W(900); await shot('06-stage1-play');
    await p.evaluate(() => { const g = __inu.g; g.hazards = []; g.spawnT = 999; g.pups.forEach((q, i) => { q.freed = true; g.freed[i] = true; }); g.player.x = g.exit.x; g.player.y = g.exit.y; });
    await W(500); await shot('07-stage-clear');
    for (let i = 0; i < 60 && (await st()).scene !== 'map'; i++) await W(100); await W(500); await shot('08-back-on-map-after-clear');
    await W(5000); await shot('09-map-progress');
  }
  if (errs.length) { fail++; console.log('ERR', tag, errs.join('|').slice(0, 200)); } await ctx.close();
}
await b.close(); process.exit(fail ? 1 : 0);
