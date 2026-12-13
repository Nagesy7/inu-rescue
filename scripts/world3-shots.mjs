// World 3 Night Market screenshots (Playwright). Env: URL, OUT dir. 844x390 phone + 1280x800 desktop: World 2 map, Boardwalk stage, Ferry Hop, boss fight (telegraph), boss defeat.
import { chromium, devices } from 'playwright'; import { mkdirSync } from 'node:fs';
const URL = process.env.URL || 'http://localhost:8148/', OUT = process.env.OUT || 'proof/world3'; mkdirSync(OUT, { recursive: true });
const VIEWS = { phone: { ...devices['iPhone 13 landscape'], viewport: { width: 844, height: 390 } }, desktop: { viewport: { width: 1280, height: 800 } } };
const W = ms => new Promise(r => setTimeout(r, ms)); const b = await chromium.launch(); const errs = [];
for (const [name, dev] of Object.entries(VIEWS)) {
  const ctx = await b.newContext(dev), p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e));
  await p.goto(URL); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('inu-rescue.tutorial', '{"v":1,"done":true}'); localStorage.setItem('inu-rescue.progress', JSON.stringify({ v: 1, unlocked: 12, stars: [[1,1,1],[1,1,0],[1,0,1],[1,1,1],[1,1,0],[1,0,0],[1,1,1],[1,1,1],[1,1,0],[1,0,0],[0,0,0]].map(r => r.map(Boolean)) })); }); await p.reload(); await W(1200);
  await p.keyboard.press('Enter'); await W(500); await p.evaluate(() => { __inu.map.world = 3; __inu.map.sel = 8; }); await W(600); await p.screenshot({ path: OUT + '/' + name + '-world3-map.png' });
  const play = async st => { await p.evaluate(st => { __inu.map.sel = st; }, st); await W(200); await p.keyboard.press('Enter'); await p.evaluate(async () => { for (let i = 0; i < 60 && __inu.g?.mode !== 'play'; i++) await new Promise(r => setTimeout(r, 100)); }); };
  await play(8); await W(3500); await p.screenshot({ path: OUT + '/' + name + '-lantern-row.png' }); await p.goto(URL); await W(1000); await p.keyboard.press('Enter'); await W(400);
  await p.evaluate(() => { __inu.map.world = 3; }); await play(10); await W(3500); await p.screenshot({ path: OUT + '/' + name + '-crate-stacks.png' }); await p.goto(URL); await W(1000); await p.keyboard.press('Enter'); await W(400);
  await p.evaluate(() => { __inu.map.world = 3; }); await play(11); await W(1200);
  await p.evaluate(() => { const g = __inu.g; g.spawnT = 0.35; }); await W(120); await p.screenshot({ path: OUT + '/' + name + '-boss-fight.png' });
  await p.evaluate(async () => { const g = __inu.g; for (let i = 0; i < 3; i++) { const b = g.bells[i]; g.hazards = []; g.player.x = b.x; g.player.y = b.y; g.player.state = 'walk'; g.player.vy = 0; await new Promise(r => setTimeout(r, i < 2 ? 1900 : 300)); } });
  await W(500); await p.screenshot({ path: OUT + '/' + name + '-boss-defeat.png' });
  await p.evaluate(async () => { for (let i = 0; i < 60 && __inu.scene !== 'map'; i++) await new Promise(r => setTimeout(r, 100)); }); await W(300); await p.screenshot({ path: OUT + '/' + name + '-world3-complete.png' });
  await ctx.close();
}
await b.close(); console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'shots ok -> ' + OUT); process.exit(errs.length ? 1 : 0);
