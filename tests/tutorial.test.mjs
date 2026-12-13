import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../src/engine.js';
import * as T from '../src/tutorial.js';
const mem = (o = {}) => { const m = { ...o }; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };
const play = (o = {}) => { const g = E.createGame({ seed: 5, ...o }); while (g.mode === 'intro') E.step(g, {}); g.spawnT = 999; g.fleaT = 999; return g; };
const run = (g, inp, n, tu) => { for (let i = 0; i < n; i++) { E.step(g, inp); if (tu) T.updateTutor(tu, g); } };

test('tutorial: brand-new player at stage 1 gets it; returning players (runs / Bones / done flag) do not', () => {
  assert.equal(T.tutorialWanted({ storage: mem(), lb: [], search: '', startStage: 0 }), true);
  assert.equal(T.tutorialWanted({ storage: mem(), lb: [{ name: 'AAA', stage: 1 }], search: '', startStage: 0 }), false, 'old leaderboard = returning');
  assert.equal(T.tutorialWanted({ storage: mem({ 'inu-rescue.bones': '{"bones":3}' }), lb: [], search: '', startStage: 0 }), false, 'old Bones = returning');
  assert.equal(T.tutorialWanted({ storage: mem({ [T.TUT_KEY]: '{"v":1,"done":true}' }), lb: [], search: '', startStage: 0 }), false, 'done flag');
  assert.equal(T.tutorialWanted({ storage: mem(), lb: [], search: '', startStage: 2 }), false, 'only when starting at stage 1');
  assert.equal(T.tutorialWanted({ storage: mem(), lb: [], search: '?tutorial=0', startStage: 0 }), false, '?tutorial=0 turns it off');
  assert.equal(T.tutorialWanted({ storage: mem({ [T.TUT_KEY]: '{"done":true}' }), lb: [{ name: 'A' }], search: '?tutorial=1', startStage: 0 }), true, '?tutorial=1 replays');
});
test('tutorial: storage is its own key, tolerant of junk, and never touches other keys', () => {
  const s = mem({ 'inu-rescue.leaderboard.v2': '[]', 'inu-rescue.settings': '{"joystick":false}' });
  assert.deepEqual(T.loadTutorial(s), { done: false }); T.saveTutorial(s, { done: true });
  assert.deepEqual(T.loadTutorial(s), { done: true }); assert.deepEqual(Object.keys(s.m).sort(), ['inu-rescue.leaderboard.v2', 'inu-rescue.settings', T.TUT_KEY]);
  assert.equal(s.m['inu-rescue.settings'], '{"joystick":false}');
  assert.deepEqual(T.loadTutorial(mem({ [T.TUT_KEY]: '{not json' })), { done: false }); assert.deepEqual(T.loadTutorial(null), { done: false });
  assert.equal(T.isReturning(mem({ 'inu-rescue.bones': 'zzz' }), []), false);
});
test('tutorial: steps go walk > climb > jump > pup > van and only observe the game', () => {
  const g = play(), tu = T.createTutor(); T.updateTutor(tu, g);
  assert.equal(T.currentStep(tu, g), 'walk'); assert.equal(T.tutPrompt(tu, g, 'joy').hint, 'PUSH THE STICK LEFT OR RIGHT');
  g.hazards = []; run(g, { right: true }, 30, tu); assert.equal(tu.moved, true); assert.equal(T.currentStep(tu, g), 'climb');
  const p = tu.moved && T.tutPrompt(tu, g, 'joy'); assert.equal(p.target.dir, 'up'); assert.ok([110, 220].includes(p.target.x), 'arrow on a ground-level ladder');
  g.player.x = 110; g.player.y = E.surfaceY(g.plats[1], 110) + 8; g.player.state = 'climb'; T.updateTutor(tu, g);
  assert.equal(tu.climbed, true); assert.equal(T.currentStep(tu, g), 'jump');
  g.player.state = 'walk'; g.player.y = E.surfaceY(g.plats[1], 110); g.hazards = []; run(g, { jump: true }, 1, tu); assert.equal(tu.jumped, true);
  assert.equal(T.currentStep(tu, g), 'pup'); const pp = T.tutPrompt(tu, g, 'kb'); assert.equal(pp.target.x, g.pups[0].x); assert.equal(pp.of, 5);
  g.pups.forEach(q => { q.freed = true; }); assert.equal(T.currentStep(tu, g), 'van'); const vp = T.tutPrompt(tu, g, 'dpad'); assert.ok(vp.target.x < g.exit.x && vp.target.dir === 'right');
});
test('tutorial: wording matches the control scheme (joystick, arrow buttons, keyboard, controller) and never says D-pad for touch', () => {
  const g = play(), tu = T.createTutor(); T.updateTutor(tu, g);
  const hints = ['joy', 'dpad', 'kb', 'pad'].map(c => T.tutPrompt(tu, g, c).hint); assert.equal(new Set(hints).size, 4);
  for (const step of T.STEPS) for (const c of ['joy', 'dpad', 'kb', 'pad']) { tu.moved = step !== 'walk'; tu.climbed = !['walk', 'climb'].includes(step); tu.jumped = !['walk', 'climb', 'jump'].includes(step);
    g.pups.forEach(q => { q.freed = step === 'van'; }); const p = T.tutPrompt(tu, g, c); assert.equal(p.step, step); assert.ok(p.hint.length <= 42, p.hint + ' fits the banner'); assert.ok(!/D-?PAD/i.test(p.hint)); }
  const g3 = play(), t3 = T.createTutor(); T.updateTutor(t3, g3); assert.match(T.tutPrompt(t3, g3, 'joy').hint, /STICK/);
});
test('tutorial: hidden outside live stage-1 play; finishing stage 1 ends it; latches survive a lost life', () => {
  const g = E.createGame({ seed: 5 }), tu = T.createTutor(); assert.equal(g.mode, 'intro'); assert.equal(T.tutPrompt(tu, g, 'kb'), null, 'not during the intro card');
  while (g.mode === 'intro') E.step(g, {}); T.updateTutor(tu, g); assert.ok(T.tutPrompt(tu, g, 'kb'));
  tu.moved = true; tu.climbed = true; E.killPlayer(g, 'x'); assert.equal(T.tutPrompt(tu, g, 'kb'), null, 'hidden while dying'); for (let i = 0; i < 200 && g.mode !== 'intro'; i++) E.step(g, {});
  while (g.mode === 'intro') E.step(g, {}); T.updateTutor(tu, g); assert.equal(tu.moved && tu.climbed, true); assert.equal(T.currentStep(tu, g), 'jump');
  const g2 = play({ stage: 1 }); assert.equal(T.tutPrompt(T.createTutor(), g2, 'kb'), null, 'stage 2 has no tips');
  g.pups.forEach(q => { q.freed = true; }); E.clearStage(g); T.updateTutor(tu, g); assert.equal(tu.finished, true); assert.equal(tu.on, false);
});
test('tutorial: observing does not change the simulation (same seed, same inputs, same state with and without tutor)', () => {
  const a = play(), b = play(), tu = T.createTutor(); const inp = i => ({ right: i % 90 < 60, jump: i % 70 === 0, up: i % 200 > 150 });
  for (let i = 0; i < 900; i++) { E.step(a, inp(i)); E.step(b, inp(i)); T.updateTutor(tu, b); T.tutPrompt(tu, b, 'joy'); }
  assert.deepEqual([a.score, a.player.x, a.player.y, a.mode, a.hazards.length, a.rng()], [b.score, b.player.x, b.player.y, b.mode, b.hazards.length, b.rng()]);
});
