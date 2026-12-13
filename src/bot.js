// Route bot for all four stages (used by tests/bot.test.mjs and scripts/clear.mjs). Pure: reads game state, returns inputs.
// A route step for the platform the rescuer stands on: walk to x, then 'up' a ladder, 'jump' (dir), 'drop' off an edge,
// or wait for a moving platform (when(g) true) before acting.
import { findGround, ladderEnds } from './engine.js';
const L = (g, i) => g.lifts[i];
const freed = (g, i = 0) => g.pups[i].freed;
const bell = g => g.bells.findIndex(b => !b.rung); // boss: index of the lit bell
export const ROUTES = [
  { 0: g => ({ x: 110, act: 'up' }), 1: g => ({ x: 60, act: 'up' }), 3: g => freed(g) ? { x: 80, act: 'up' } : { x: 150 },
    4: g => ({ x: 50, act: 'up' }), 6: g => ({ x: 100, act: 'up' }), 7: g => ({ x: g.exit.x }) },
  { 0: g => ({ x: 68, act: 'jump', dir: 1 }), 1: g => ({ x: 168, act: 'jump', dir: 1 }), 2: g => ({ x: 236, act: 'up' }),
    3: g => ({ x: 152, act: 'jump', dir: -1 }), 4: g => freed(g) ? { x: 72, act: 'jump', dir: -1 } : { x: 84 }, 5: g => ({ x: 30, act: 'up' }),
    6: g => ({ x: 118, act: 'jump', dir: 1 }), 7: g => ({ x: 200, act: 'up' }), 8: g => ({ x: g.exit.x }) },
  { 0: g => ({ x: 56, act: 'jump', dir: 1, when: g => L(g, 0).x1 < 56 && L(g, 0).dx > 0 }),
    lift0: g => ({ x: L(g, 0).x2 - 6, act: 'jump', dir: 1, when: g => L(g, 0).x2 > 198 }),
    1: g => ({ x: 240, act: 'up' }), 2: g => freed(g) ? { x: 145, act: 'drop', dir: -1, when: g => L(g, 1).x2 > 154 && L(g, 1).dx > 0 } : { x: 180 },
    lift1: g => ({ x: L(g, 1).x1 + 6, act: 'jump', dir: -1, when: g => L(g, 1).x1 < 40 }),
    3: g => ({ x: 20, act: 'up' }), 4: g => ({ x: 92, act: 'jump', dir: 1, when: g => L(g, 2).x1 < 94 && L(g, 2).dx > 0 }),
    lift2: g => ({ x: L(g, 2).x2 - 6, act: 'jump', dir: 1, when: g => L(g, 2).x2 > 198 }), 5: g => ({ x: g.exit.x }) },
  { 0: g => ({ x: 30, act: 'up' }), 2: g => freed(g, 0) ? { x: 68, act: 'drop', dir: 1, when: g => L(g, 1).x1 > 58 && L(g, 1).x1 < 68 } : { x: 14 },
    lift1: g => ({ x: L(g, 1).x1 + 11, act: 'jump', dir: 1, when: g => L(g, 1).x1 + 11 > 100 && L(g, 1).dx > 0 }),
    4: g => freed(g, 2) ? { x: 150, act: 'drop', dir: 1, when: g => L(g, 2).x1 < 148 } : { x: 128 },
    lift2: g => ({ x: L(g, 2).x1 + 11, act: 'drop', dir: 1, when: g => L(g, 2).x1 + 11 > 194 }), 3: g => ({ x: 242 }),
    1: g => ({ x: 226, act: 'up' }) },
  // ---- World 2 (Boardwalk)
  { 0: g => ({ x: 200, act: 'up' }), 1: g => ({ x: 96, act: 'jump', dir: 1 }), 2: g => ({ x: 230, act: 'up' }), 3: g => ({ x: 30, act: 'up' }),
    4: g => ({ x: 86, act: 'jump', dir: 1 }), 5: g => freed(g) ? { x: 166, act: 'jump', dir: 1 } : { x: 142 }, 6: g => ({ x: 210, act: 'up' }),
    7: g => ({ x: 150, act: 'up' }), 8: g => ({ x: g.exit.x }) },
  { 0: g => ({ x: 57, act: 'jump', dir: 1 }), 1: g => ({ x: 121, act: 'jump', dir: 1 }), 2: g => ({ x: 183, act: 'jump', dir: 1 }), 3: g => ({ x: 236, act: 'up' }),
    4: g => ({ x: 153, act: 'jump', dir: -1 }), 5: g => ({ x: 83, act: 'jump', dir: -1 }), 6: g => freed(g) ? { x: 30, act: 'up' } : { x: 20 },
    7: g => ({ x: 117, act: 'jump', dir: 1 }), 8: g => ({ x: 200, act: 'up' }), 9: g => ({ x: g.exit.x }) },
  { 0: g => ({ x: 46, act: 'jump', dir: 1, when: g => L(g, 0).x1 < 46 && L(g, 0).dx > 0 }),
    lift0: g => ({ x: L(g, 0).x2 - 6, act: 'jump', dir: 1, when: g => L(g, 0).x2 > 198 }),
    1: g => ({ x: 240, act: 'up' }), 2: g => freed(g) ? { x: 153, act: 'drop', dir: -1, when: g => L(g, 1).x2 > 158 && L(g, 1).x2 < 168 && L(g, 1).dx > 0 } : { x: 180 },
    lift1: g => ({ x: L(g, 1).x1 + 6, act: 'jump', dir: -1, when: g => L(g, 1).x1 < 36 }),
    3: g => ({ x: 20, act: 'up' }), 4: g => ({ x: 92, act: 'jump', dir: 1, when: g => L(g, 2).x1 < 94 && L(g, 2).dx > 0 }),
    lift2: g => ({ x: L(g, 2).x2 - 6, act: 'jump', dir: 1, when: g => L(g, 2).x2 > 198 }), 5: g => ({ x: g.exit.x }) },
  { 0: g => ({ x: 166, act: 'up' }), 1: g => ({ x: 50, act: 'up' }), 2: g => bell(g) === 0 ? { x: 236 } : { x: 206, act: 'up' },
    3: g => bell(g) <= 1 ? { x: 40, act: 'up' } : { x: 216, act: 'up' }, 4: g => bell(g) <= 1 ? { x: 14 } : { x: 100, act: 'drop', dir: 1 },
    5: g => ({ x: 240 }), 6: g => ({ x: 128 }) },
];
// World 3 (Night Market): mirror-image remixes. Run the source route on a mirrored view (exit x flipped back), then flip x / dir.
const mirrorRoute = R => Object.fromEntries(Object.entries(R).map(([k, f]) => [k, g => {
  const r = f({ ...g, exit: g.exit && { ...g.exit, x: 256 - g.exit.x } }); return r && { ...r, x: 256 - r.x, ...(r.dir ? { dir: -r.dir } : {}) }; }]));
ROUTES.push(mirrorRoute(ROUTES[4]), mirrorRoute(ROUTES[5]), mirrorRoute(ROUTES[1]), mirrorRoute(ROUTES[7]));
export function botInput(g) {
  const p = g.player, inp = { left: false, right: false, up: false, down: false, jump: false };
  if (g.mode !== 'play') return inp;
  if (p.state === 'climb') {
    const top = ladderEnds(g, p.lad).top;
    const danger = g.hazards.some(b => (b.state === 'ladder' && b.lad === p.lad && b.y < p.y && p.y - b.y < 30) ||
      (p.y - top < 26 && b.state === 'roll' && Math.abs(b.y - top) < 3 && Math.abs(b.x - p.lad.x) < 26));
    if (danger) inp.down = true; else inp.up = true; return inp;
  }
  if (p.state !== 'walk') return inp;
  const gr = findGround(g, p.x, p.y, 2, 2); if (!gr) return inp;
  const key = gr.pl.mover ? 'lift' + g.lifts.indexOf(gr.pl) : g.plats.indexOf(gr.pl);
  const r = ROUTES[g.stage % ROUTES.length][key]?.(g); if (!r) return inp;
  const dx = r.x - p.x, near = Math.abs(dx) < 1.5;
  // dodge: jump rollers/fleas closing in on the same level
  for (const b of g.hazards.concat(g.fleas)) {
    if (b.state && b.state !== 'roll' && b.state !== 'walk') continue;
    if (Math.abs(b.y - p.y) > 8) continue;
    const ex = b.x - p.x, closing = (b.vx || 0) * -Math.sign(ex) + (near ? 0 : Math.sign(dx) * Math.sign(ex) * 54);
    if (Math.abs(ex) < 22 && closing > 0 && p.hammer && Math.abs(b.y - p.y) < 3) { inp[ex > 0 ? 'right' : 'left'] = true; return inp; }
    if (Math.abs(ex) < 22 && closing > 0 && !p.hammer) { inp.jump = true; const nx = p.x + Math.sign(ex) * 30; if (nx > gr.pl.x1 + 2 && nx < gr.pl.x2 - 2 && !gr.pl.mover) inp[ex > 0 ? 'right' : 'left'] = true; return inp; }
  }
  // dodge a tin about to drop on our spot
  const tin = g.hazards.find(b => b.kind === 'tin' && b.state === 'warn' && Math.abs(b.x - p.x) < 12);
  const away = tin && (tin.x > p.x ? -12 : 12); if (tin && !gr.pl.mover && p.x + away > gr.pl.x1 + 4 && p.x + away < gr.pl.x2 - 4) { if (tin.x > p.x) inp.left = true; else inp.right = true; return inp; }
  const ready = r.act && (!r.when || r.when(g)) && Math.abs(dx) < (r.act === 'drop' ? (gr.pl.mover ? 12 : 4) : 1.5);
  if (!ready && !near && !(gr.pl.mover && r.when && !r.when(g) && Math.abs(dx) < 10)) { if (dx > 0) inp.right = true; else inp.left = true; return inp; }
  if (r.when && !r.when(g)) return inp;
  if (p.hammer && r.act === 'up') return inp; // can't jump/climb holding the squeaky bone: wait it out
  if (r.act === 'up') inp.up = true;
  else if (r.act === 'jump') { inp.jump = true; if (r.dir > 0) inp.right = true; else inp.left = true; }
  else if (r.act === 'drop') { if (r.dir > 0) inp.right = true; else inp.left = true; }
  return inp;
}
