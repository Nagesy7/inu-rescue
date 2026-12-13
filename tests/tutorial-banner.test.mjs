import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../src/engine.js';
import { tutBannerRect } from '../src/render.js';
const g = E.createGame({ seed: 5 });
const at = (x, y) => { g.player.x = x; g.player.y = y; return tutBannerRect(g, true); };
test('banner: low and centred when the hero is not in the low slot; raised when the hero stands on the floor under it; never in the top band', () => {
  const low = at(40, 196); assert.equal(low.y, 207); assert.ok(Math.abs(low.x + low.w / 2 - E.W / 2) <= 1);
  assert.equal(at(40, 232).y, 173, 'hero on the floor at the start -> raised');
  assert.equal(at(128, 232).y, 173);
  assert.equal(at(4, 232).y, 207, 'hero at the far left edge of the floor is clear of the centred banner');
  assert.equal(at(150, 160).y, 207);
  for (const r of [at(40, 232), at(40, 196), at(150, 52)]) assert.ok(r.y >= 170 && r.y + r.h <= 228 && !r.faded);
  assert.deepEqual(tutBannerRect(g, false), tutBannerRect(g, true), 'desktop uses the same placement');
});
