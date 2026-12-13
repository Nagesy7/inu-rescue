// World map / stage select (Phase 2): pure layout + navigation, no DOM. main.js feeds it keys / taps / stick / controller.
// Focus items: 'classic' (the original ranked looping run) or a stage index 0..3 (single-stage STAGE PLAY: practice + stars,
// never ranked, never posted, no Bones). Locked nodes can be focused (to read how to open them) but not entered.
import { isUnlocked, STAGE_COUNT } from './progress.js';
export const NODES = [{ stage: 0, x: 40, y: 118 }, { stage: 1, x: 98, y: 80 }, { stage: 2, x: 156, y: 114 }, { stage: 3, x: 214, y: 76 }];
export const NODE_R = 14;
export const CLASSIC_BTN = { x: 6, y: 202, w: 132, h: 22 };
export const BACK_BTN = { x: 196, y: 202, w: 54, h: 22 };
export const ITEMS = ['classic', 0, 1, 2, 3];
export function mapMove(sel, dir) {
  const i = Math.max(0, ITEMS.indexOf(sel));
  if (dir === 'left') return ITEMS[Math.max(0, i - 1)];
  if (dir === 'right') return ITEMS[Math.min(ITEMS.length - 1, i + 1)];
  if (dir === 'down') return 'classic';
  if (dir === 'up') return sel === 'classic' ? 0 : sel;
  return sel;
}
const inBox = (x, y, b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
/** canvas-space tap -> 'classic' | 'back' | stage index | null (generous finger-sized hit circles) */
export function hitMap(x, y) {
  if (inBox(x, y, CLASSIC_BTN)) return 'classic';
  if (inBox(x, y, BACK_BTN)) return 'back';
  let best = null, bd = 1e9; for (const n of NODES) { const d = Math.hypot(x - n.x, y - n.y); if (d <= NODE_R + 8 && d < bd) { bd = d; best = n.stage; } }
  return best;
}
export function mapEnter(sel, prog) {
  if (sel === 'classic') return { action: 'classic' };
  if (typeof sel === 'number' && sel >= 0 && sel < STAGE_COUNT) return isUnlocked(prog, sel) ? { action: 'stage', stage: sel } : { action: 'locked', stage: sel };
  return { action: 'none' };
}
