// Stage-1 tutorial screenshots (BEFORE/AFTER): same moments on live or local. Env: URL, OUT, VIEW=touch|desktop|both. Touch = 844x390 phone landscape.
// Moments that need a position (near ladder / climbing / near pup / near van) place the hero via the debug handle window.__inu (screenshots only).
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'fs';
const URL = process.env.URL || 'https://inu-rescue.vercel.app/', OUT = process.env.OUT || '/workspace/inu-rescue-audit/phase1-tutorial/shots', VIEW = process.env.VIEW || 'both';
mkdirSync(OUT, { recursive: true });
const VIEWS = { touch: { ...devices['iPhone 13 landscape'], viewport: { width: 844, height: 390 } }, desktop: { viewport: { width: 1280, height: 800 } } };
const b = await chromium.launch(); let fail = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) fail++; };
const W = ms => new Promise(r => setTimeout(r, ms));
for (const tag of Object.keys(VIEWS).filter(v => VIEW === 'both' || VIEW === v)) {
  const ctx = await b.newContext(VIEWS[tag]), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(URL + (URL.includes('?') ? '&' : '?') + 'stage=1'); await W(1800);
  const shot = async n => { await p.screenshot({ path: OUT + '/' + tag + '-' + n + '.png' }); };
  const st = () => p.evaluate(() => ({ scene: __inu.scene, mode: __inu.g?.mode, tip: __inu.tutTip?.step || null, x: __inu.g?.player.x, y: __inu.g?.player.y }));
  await shot('01-title');
  if (tag === 'touch') { const c = await p.locator('[data-k="start"]').boundingBox(); await p.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2); } else await p.keyboard.press('Enter');
  await W(500); await shot('02-stage1-intro');
  for (let i = 0; i < 40 && (await st()).mode !== 'play'; i++) await W(100);
  await W(1200); await shot('03-play-start');
  const quiet = () => p.evaluate(() => { const g = __inu.g; g.hazards = []; g.spawnT = 999; g.fleaT = 999; g.lives = 5; });
  const put = (x, plat, state = 'walk', dy = 0) => p.evaluate(([x, plat, state, dy]) => { const g = __inu.g, pl = g.plats[plat]; Object.assign(g.player, { x, y: pl.y1 + dy, state, vx: 0, vy: 0, lad: state === 'climb' ? g.S.ladders.find(L => L.x === x) : null }); g.hazards = []; }, [x, plat, state, dy]);
  await quiet(); await p.keyboard.down('ArrowRight'); await W(500); await p.keyboard.up('ArrowRight'); await quiet(); await W(250); await shot('04-walked-ladder-tip');
  await put(110, 1, 'climb', 18); await W(300); await quiet(); await shot('05-climbing');
  await put(60, 1); await quiet(); await p.keyboard.press('Space'); await W(900); await quiet(); await shot('06-after-jump-pup-tip');
  await put(110, 3); await quiet(); await W(300); await shot('07-near-pup');
  await p.evaluate(() => { const g = __inu.g; g.player.x = g.pups[0].x; g.player.y = g.pups[0].y; }); await W(300); await quiet(); await shot('08-pup-freed-van-tip');
  await put(120, 7); await quiet(); await W(300); await shot('09-near-van');
  ok(errs.length === 0, tag + ': no page errors ' + errs.join('|').slice(0, 120)); await ctx.close();
}
await b.close(); process.exit(fail ? 1 : 0);
