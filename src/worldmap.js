// World map / stage select (Phase 2): pure layout + navigation, no DOM. main.js feeds it keys / taps / stick / controller.
// Focus items: 'classic' (the original ranked looping run, World 1 only) or a stage index 0..7 (single-stage STAGE PLAY: practice +
// stars, never ranked, never posted, no Bones). World 1 = stages 0-3, World 2 (Boardwalk) = 4-7 (7 = ADMIRAL HISS boss), World 3 (Night Market) = 8-11 (11 = BARON SNATCHPAW boss).
// Locked nodes can be focused (to read how to open them) but not entered.
import { isUnlocked, STAGE_COUNT } from './progress.js';
export const NODES = [{ stage: 0, world: 1, x: 40, y: 118 }, { stage: 1, world: 1, x: 98, y: 80 }, { stage: 2, world: 1, x: 156, y: 114 }, { stage: 3, world: 1, x: 214, y: 76 },
  { stage: 4, world: 2, x: 40, y: 84 }, { stage: 5, world: 2, x: 98, y: 118 }, { stage: 6, world: 2, x: 156, y: 84 }, { stage: 7, world: 2, x: 214, y: 112 },
  { stage: 8, world: 3, x: 40, y: 110 }, { stage: 9, world: 3, x: 98, y: 78 }, { stage: 10, world: 3, x: 156, y: 112 }, { stage: 11, world: 3, x: 214, y: 80 }];
export const NODE_R = 14;
export const CLASSIC_BTN = { x: 6, y: 202, w: 132, h: 22 };
export const BACK_BTN = { x: 196, y: 202, w: 54, h: 22 };
export const TAB = { y: 17, h: 12, w: 82, x: i => 3 + i * 84 };
export const ITEMS = ['classic', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
export const worldOfSel = (sel, cur = 1) => (typeof sel === 'number' ? (sel >= 8 ? 3 : sel >= 4 ? 2 : 1) : cur);
export function mapMove(sel, dir, world = 1) {
  const i = Math.max(0, ITEMS.indexOf(sel));
  if (dir === 'left') return ITEMS[Math.max(0, i - 1)];
  if (dir === 'right') return ITEMS[Math.min(ITEMS.length - 1, i + 1)];
  if (dir === 'down') return 'classic';
  if (dir === 'up') return sel === 'classic' ? (world === 3 ? 8 : world === 2 ? 4 : 0) : sel;
  return sel;
}
const inBox = (x, y, b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
/** canvas-space tap -> 'classic' | 'back' | 'tab0'..'tab2' | stage index (of the shown world) | null (finger-sized hit circles) */
export function hitMap(x, y, world = 1) {
  if (inBox(x, y, CLASSIC_BTN)) return 'classic';
  if (inBox(x, y, BACK_BTN)) return 'back';
  for (let i = 0; i < 3; i++) if (inBox(x, y, { x: TAB.x(i), y: TAB.y - 2, w: TAB.w, h: TAB.h + 4 })) return 'tab' + i;
  let best = null, bd = 1e9; for (const n of NODES) { if (n.world !== world) continue; const d = Math.hypot(x - n.x, y - n.y); if (d <= NODE_R + 8 && d < bd) { bd = d; best = n.stage; } }
  return best;
}
export function mapEnter(sel, prog) {
  if (sel === 'classic') return { action: 'classic' };
  if (typeof sel === 'number' && sel >= 0 && sel < STAGE_COUNT) return isUnlocked(prog, sel) ? { action: 'stage', stage: sel } : { action: 'locked', stage: sel };
  return { action: 'none' };
}
