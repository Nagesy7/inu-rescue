import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../src/engine.js'; import { botInput } from '../src/bot.js'; import * as P from '../src/progress.js'; import * as M from '../src/worldmap.js';
const run = (stage, seed) => { const g = E.createGame({ seed, stage, lives: 9 }); let n = 0;
  while (g.mode !== 'clear' && g.mode !== 'over' && n++ < 60 * 240) E.step(g, botInput(g)); return { g, cleared: g.mode === 'clear' }; };
test('World 3: Night Market stages + Baron Snatchpaw boss are night-market World 3 stages; boss has 3 gongs and no exit van', () => {
  for (let s = 8; s < 12; s++) { assert.equal(E.STAGES[s].theme, 'market'); assert.equal(E.STAGES[s].world, 3); assert.ok(E.STAGES[s].night); assert.ok(E.STAGES[s].perches.length >= 3); }
  const B = E.STAGES[11]; assert.equal(B.name, 'BARON SNATCHPAW'); assert.ok(B.boss); assert.equal(B.bells.length, 3); assert.equal(B.exit, null); assert.equal(B.phases.length, 3);
  assert.deepEqual(E.STAGES.slice(8).map(s => s.name), ['LANTERN ROW', 'AWNING HOP', 'CRATE STACKS', 'BARON SNATCHPAW']);
});
test('World 3: bot clears every Night Market stage and the boss on 12 seeds each', () => {
  const res = []; for (let s = 8; s < 12; s++) for (let seed = 1; seed <= 12; seed++) res.push({ s, seed, c: run(s, seed * 77).cleared });
  assert.ok(res.every(r => r.c), JSON.stringify(res.filter(r => !r.c)));
});
test('Baron boss: 3 gongs, faster phases than Admiral Hiss, BONG! popup, stun, defeat on the third gong', () => {
  const g = E.createGame({ seed: 4, stage: 11 }); g.mode = 'play'; assert.equal(g.bossHp, 3);
  assert.ok(E.bossPhase(g).spawn <= E.BOSS_PHASES[0].spawn); assert.ok(E.bossPhase(g).hazards.includes('tin'), 'tins from phase 1');
  E.ringBell(g, 0); assert.equal(g.bossHp, 2); assert.ok(g.stun > 0); assert.ok(g.popups.some(p => p.text === 'BONG!')); assert.equal(g.hazards.length, 0);
  assert.ok(E.bossPhase(g).spawn < E.STAGES[11].phases[0].spawn); E.ringBell(g, 1); E.ringBell(g, 2); assert.equal(g.mode, 'clear');
});
test('Classic Run still loops World 1 only and World 3 is unranked map play; stage play wraps within its own world', () => {
  assert.equal(E.CLASSIC_STAGES, 4); const r = run(11, 77); assert.ok(r.cleared);
  let n = 0; while (r.g.mode === 'clear' && n++ < 600) E.step(r.g, {}); assert.equal(r.g.stage, 8, 'past the Baron wraps to Night Market 1, not World 1');
  const r2 = run(7, 77); n = 0; while (r2.g.mode === 'clear' && n++ < 600) E.step(r2.g, {}); assert.equal(r2.g.stage, 4, 'past Admiral Hiss stays in World 2');
});
test('saves: 8-stage v1 save (World 2 era) keeps everything and gains 4 locked Night Market slots; beating Hiss opens Market 1', () => {
  const st = Array.from({ length: 8 }, (_, i) => [true, i % 2 === 0, false]);
  const raw = JSON.stringify({ v: 1, unlocked: 8, stars: st, best: [1, 2, 3, 4, 5, 6, 7, 8].map(x => x * 10000), clears: [1, 1, 1, 1, 1, 1, 1, 1] });
  const p = P.loadProgress({ getItem: k => (k === P.PROG_KEY ? raw : null), setItem() {} }, []);
  assert.equal(p.v, 1); assert.equal(p.unlocked, 8); assert.equal(p.stars.length, 12); assert.deepEqual(p.stars.slice(0, 8), st.map(r => r.map(Boolean)));
  assert.deepEqual(p.best.slice(8), [null, null, null, null]); assert.equal(P.starCount(p), 12);
  assert.equal(P.recordClear(p, 7, { deaths: 0, ms: 1 }).unlockedStage, 8); assert.equal(P.legacyUnlocked([{ stage: 99 }]), 5, 'old classic runs never open World 3');
});
test('Night Market map: pars, labels, nodes, tab', () => {
  assert.deepEqual(P.PAR_MS.slice(8), [40000, 40000, 40000, 45000]); assert.equal(P.stageLabel(9), 'MARKET 2'); assert.equal(P.stageLabel(11), 'BOSS'); assert.equal(P.worldOf(10), 3);
  assert.equal(M.NODES.filter(n => n.world === 3).length, 4); for (const n of M.NODES) assert.equal(M.hitMap(n.x + 5, n.y - 5, n.world), n.stage);
  assert.equal(M.hitMap(M.TAB.x(2) + 10, M.TAB.y + 5, 1), 'tab2');
});
