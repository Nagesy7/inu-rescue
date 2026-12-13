import test from 'node:test'; import assert from 'node:assert/strict';
import * as P from '../src/progress.js';
import * as M from '../src/worldmap.js';
import * as E from '../src/engine.js';
import { loadLB, LB_KEY } from '../src/leaderboard.js';
import { loadSettings } from '../src/settings.js';
import { loadBones } from '../src/daily.js';
import { loadTutorial } from '../src/tutorial.js';
const mem = (o = {}) => { const m = { ...o }; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };

test('progress: brand-new device = stage 1 open, no stars, nothing written on load', () => {
  const s = mem(); const p = P.loadProgress(s, []);
  assert.equal(p.unlocked, 1); assert.equal(P.starCount(p), 0); assert.deepEqual(p.best, [null, null, null, null, null, null, null, null, null, null, null, null]);
  assert.deepEqual(Object.keys(s.m), [], 'loading never writes');
});
test('save migration: old keys load unchanged, old runs open the stages they reached, old keys never written', () => {
  const old = { [LB_KEY]: '[{"name":"OLD","stage":3,"height":50,"timeMs":90000,"score":5000,"date":"2026-11-01"}]', 'inu-rescue.settings': '{"joystick":false,"muted":false,"volume":40}',
    'inu-rescue.bones': '{"bones":7,"day":"2026-11-01","earnedToday":7,"runsToday":2}', 'inu-rescue.tutorial': '{"v":1,"done":true}', 'ir.equip': '{"collar":"collar-red"}' };
  const s = mem(old), lb = loadLB(s), p = P.loadProgress(s, lb);
  assert.equal(p.unlocked, 3, 'reached stage 3 in an old run -> stages 1-3 open');
  assert.equal(loadSettings(s).volume, 40); assert.equal(loadBones(s, '2026-11-01').bones, 7); assert.equal(loadTutorial(s).done, true);
  P.saveProgress(s, P.recordClear(p, 0, { deaths: 0, ms: 20000 }).progress);
  for (const k in old) assert.equal(s.m[k], old[k], k + ' untouched');
  assert.ok(s.m[P.PROG_KEY], 'new progress key written'); assert.equal(JSON.parse(s.m[P.PROG_KEY]).v, 1);
  assert.equal(P.legacyUnlocked([{ stage: 9 }]), 5, 'looped runs (stage 5+) open all of World 1 + Boardwalk 1');
  assert.equal(P.legacyUnlocked([{ stage: 4 }]), 4, 'stage 4 reached -> stages 1-4');
  assert.equal(P.legacyUnlocked([{ stage: 'x' }, null]), 1);
});
test('progress: corrupt or hostile saves normalise safely', () => {
  for (const raw of ['{bad json', '"str"', '[]', '{"unlocked":99,"stars":[[1,"y",true]],"best":[-5,"9",1234.4],"clears":[-1]}']) {
    const p = P.loadProgress(mem({ [P.PROG_KEY]: raw }), []);
    assert.ok(p.unlocked >= 1 && p.unlocked <= 12); assert.equal(p.stars.length, 12); assert.ok(p.stars.every(s => s.length === 3 && s.every(v => typeof v === 'boolean')));
  }
  const p = P.loadProgress(mem({ [P.PROG_KEY]: '{"unlocked":99,"stars":[[1,"y",true]],"best":[-5,"9",1234.4],"clears":[-1]}' }), []);
  assert.equal(p.unlocked, 12); assert.deepEqual(p.stars[0], [false, false, true]); assert.deepEqual(p.best, [null, null, 1234, null, null, null, null, null, null, null, null, null]); assert.equal(p.clears[0], 0);
});
test('stars: all pups (clear) / no hits / under par; stars are kept, best time only improves; clears open the next stage', () => {
  let p = P.blankProgress();
  let r = P.recordClear(p, 0, { deaths: 1, ms: P.PAR_MS[0] + 1 });
  assert.deepEqual(r.got, [true, false, false]); assert.equal(r.unlockedStage, 1); p = r.progress; assert.equal(p.unlocked, 2);
  r = P.recordClear(p, 0, { deaths: 0, ms: P.PAR_MS[0] }); assert.deepEqual(r.got, [true, true, true]); assert.deepEqual(r.fresh, [false, true, true]); assert.equal(r.unlockedStage, null); p = r.progress;
  r = P.recordClear(p, 0, { deaths: 3, ms: 99999 }); assert.deepEqual(r.progress.stars[0], [true, true, true], 'a worse run never removes stars'); assert.equal(r.progress.best[0], P.PAR_MS[0]);
  assert.equal(P.starCount(r.progress), 3); assert.equal(r.progress.clears[0], 3);
  r = P.recordClear(P.normalize({ unlocked: 4 }), 3, { deaths: 0, ms: 1 }); assert.equal(r.progress.unlocked, 5, 'clearing Dog Park opens World 2'); assert.equal(r.unlockedStage, 4);
  r = P.recordClear(P.normalize({ unlocked: 8 }), 7, { deaths: 0, ms: 1 }); assert.equal(r.progress.unlocked, 9, 'beating Admiral Hiss opens World 3'); assert.equal(r.unlockedStage, 8);
  r = P.recordClear(P.normalize({ unlocked: 12 }), 11, { deaths: 0, ms: 1 }); assert.equal(r.progress.unlocked, 12, 'never past the last stage'); assert.equal(r.unlockedStage, null);
  assert.equal(P.recordClear(p, 99, {}).unlockedStage, null, 'unknown stage ignored');
});
test('worlds: Neighbourhood (1-4), Boardwalk (5-8) and Night Market (9-12), each boss last, are all open', () => {
  assert.equal(P.WORLDS.length, 3); assert.deepEqual(P.WORLDS[0].stages, [0, 1, 2, 3]); assert.ok(P.WORLDS[0].open);
  assert.deepEqual(P.WORLDS[1].stages, [4, 5, 6, 7]); assert.ok(P.WORLDS[1].open); assert.ok(E.STAGES[7].boss);
  assert.deepEqual(P.WORLDS[2].stages, [8, 9, 10, 11]); assert.ok(P.WORLDS[2].open); assert.ok(E.STAGES[11].boss); assert.equal(P.PAR_MS.length, E.STAGES.length); assert.equal(P.STAGE_COUNT, E.STAGES.length); assert.equal(M.NODES.length, E.STAGES.length);
});
test('map nav: left/right walk CLASSIC -> 1..4 (clamped), down = CLASSIC, up = stage 1', () => {
  assert.equal(M.mapMove('classic', 'right'), 0); assert.equal(M.mapMove(0, 'left'), 'classic'); assert.equal(M.mapMove('classic', 'left'), 'classic');
  assert.equal(M.mapMove(2, 'right'), 3); assert.equal(M.mapMove(3, 'right'), 4, 'walks on into World 2'); assert.equal(M.mapMove(7, 'right'), 8, 'walks on into World 3'); assert.equal(M.mapMove(11, 'right'), 11); assert.equal(M.mapMove('classic', 'up', 3), 8); assert.equal(M.worldOfSel(9, 1), 3); assert.equal(M.mapMove(4, 'left'), 3);
  assert.equal(M.mapMove('classic', 'up', 2), 4); assert.equal(M.worldOfSel(5, 1), 2); assert.equal(M.worldOfSel('classic', 2), 2); assert.equal(M.mapMove(2, 'down'), 'classic'); assert.equal(M.mapMove('classic', 'up'), 0); assert.equal(M.mapMove(2, 'up'), 2);
});
test('map taps + enter: nodes, CLASSIC and TITLE hit; locked stages cannot be entered', () => {
  for (const n of M.NODES) assert.equal(M.hitMap(n.x + 5, n.y - 5, n.world), n.stage);
  assert.equal(M.hitMap(M.TAB.x(1) + 10, M.TAB.y + 5, 1), 'tab1'); assert.equal(M.hitMap(M.TAB.x(0) + 10, M.TAB.y + 5, 2), 'tab0');
  assert.equal(M.hitMap(M.CLASSIC_BTN.x + 10, M.CLASSIC_BTN.y + 10), 'classic'); assert.equal(M.hitMap(M.BACK_BTN.x + 10, M.BACK_BTN.y + 10), 'back'); assert.equal(M.hitMap(128, 5), null);
  const p = P.blankProgress();
  assert.deepEqual(M.mapEnter('classic', p), { action: 'classic' }); assert.deepEqual(M.mapEnter(0, p), { action: 'stage', stage: 0 }); assert.deepEqual(M.mapEnter(1, p), { action: 'locked', stage: 1 });
});
test('stars never touch scoring: engine progress / score identical whether or not progress is recorded', () => {
  const g = E.createGame({ seed: 9 }); const before = JSON.stringify(E.progress(g)); P.recordClear(P.blankProgress(), 0, { deaths: 0, ms: 1 }); assert.equal(JSON.stringify(E.progress(g)), before);
});
