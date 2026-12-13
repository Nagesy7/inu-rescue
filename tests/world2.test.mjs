import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../src/engine.js'; import { botInput } from '../src/bot.js'; import * as P from '../src/progress.js';
const run = (stage, seed) => { const g = E.createGame({ seed, stage, lives: 9 }); let n = 0;
  while (g.mode !== 'clear' && g.mode !== 'over' && n++ < 60 * 240) E.step(g, botInput(g)); return { g, cleared: g.mode === 'clear', secs: n / 60 }; };
test('World 2: Boardwalk stages + Admiral Hiss boss are pier-themed World 2 stages; boss has 3 bells and no exit van', () => {
  for (let s = 4; s < 8; s++) { assert.equal(E.STAGES[s].theme, 'pier'); assert.equal(E.STAGES[s].world, 2); }
  const B = E.STAGES[7]; assert.ok(B.boss && E.isBoss(E.createGame({ seed: 1, stage: 7 }))); assert.equal(B.bells.length, 3); assert.equal(B.exit, null);
  assert.ok(!E.isBoss(E.createGame({ seed: 1, stage: 4 })));
});
test('World 2: bot clears every Boardwalk stage and the boss (several seeds)', () => {
  const res = []; for (let s = 4; s < 8; s++) for (const seed of [1, 2, 3, 4, 5]) { const r = run(s, seed * 77); res.push({ s, seed, c: r.cleared, t: Math.round(r.secs) }); }
  console.log(JSON.stringify(res)); assert.ok(res.every(r => r.c), JSON.stringify(res));
});
test('boss: each bell soaks Hiss (hp -1, stun, hazards cleared, faster phase); third bell defeats him', () => {
  const g = E.createGame({ seed: 3, stage: 7 }); g.mode = 'play';
  assert.equal(g.bossHp, 3); assert.equal(E.bossPhase(g).spawn, E.BOSS_PHASES[0].spawn);
  const sc = g.score; E.ringBell(g, 0);
  assert.equal(g.bossHp, 2); assert.ok(g.bells[0].rung); assert.ok(g.stun > 0); assert.equal(g.hazards.length, 0); assert.equal(g.score, sc + 1000);
  assert.ok(E.bossPhase(g).spawn < E.BOSS_PHASES[0].spawn, 'gets faster');
  E.ringBell(g, 0); assert.equal(g.bossHp, 2, 'a rung bell cannot be rung twice');
  E.ringBell(g, 1); assert.equal(g.bossHp, 1); assert.notEqual(g.mode, 'clear');
  E.ringBell(g, 2); assert.equal(g.bossHp, 0); assert.equal(g.mode, 'clear');
});
test('boss stun freezes Hiss: no throws while soaked', () => {
  const g = E.createGame({ seed: 5, stage: 7 }); g.mode = 'play'; E.ringBell(g, 0); const before = g.hazards.length;
  for (let i = 0; i < Math.floor(E.BOSS_STUN * 60) - 2; i++) E.step(g, {}); assert.equal(g.hazards.length, before);
});
test('Classic Run stays World 1 only: wraps after Dog Park and stage numbering is unchanged (fair leaderboard)', () => {
  assert.equal(E.CLASSIC_STAGES, 4);
  const g = E.createGame({ seed: 1, stage: 3 }); const r = run(3, 1); assert.ok(r.cleared);
  let n = 0; while (r.g.mode === 'clear' && n++ < 60 * 10) E.step(r.g, {}); assert.equal(r.g.stage, 0, 'back to Treehouse, not Boardwalk'); assert.equal(r.g.loop, 1);
  assert.equal(E.progress(r.g).stage, 5, 'L2-1 is still stage 5 on the leaderboard'); void g;
});
test('save migration: a v1 save from the 4-stage map keeps every star/best and gains locked World 2 + 3 slots (no version bump)', () => {
  const raw = JSON.stringify({ v: 1, unlocked: 4, stars: [[true, true, true], [true, false, true], [false, false, false], [true, true, false]], best: [21000, 33000, null, 30000], clears: [3, 1, 0, 2] });
  const s = { getItem: k => (k === P.PROG_KEY ? raw : null), setItem() {} }; const p = P.loadProgress(s, []);
  assert.equal(p.v, 1); assert.equal(p.unlocked, 4); assert.equal(p.stars.length, 12); assert.deepEqual(p.stars[1], [true, false, true]);
  assert.deepEqual(p.best.slice(0, 4), [21000, 33000, null, 30000]); assert.deepEqual(p.best.slice(4), [null, null, null, null, null, null, null, null]); assert.deepEqual(p.clears.slice(4), [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(P.starCount(p), 7); const r = P.recordClear(p, 3, { deaths: 0, ms: 1 }); assert.equal(r.unlockedStage, 4, 'clearing Dog Park opens Boardwalk 1');
});
test('stage labels', () => { assert.equal(P.stageLabel(0), 'STAGE 1'); assert.equal(P.stageLabel(5), 'BOARDWALK 2'); assert.equal(P.stageLabel(7), 'BOSS'); assert.equal(P.worldOf(6), 2); });
