// Stage-1 tutorial (Phase 1 onboarding): a few short on-screen tips for first-time players. Pure module (no DOM, no engine changes):
// it only OBSERVES the game state (player/pups/mode) and returns which tip to draw. It never alters scoring, hazards, timers or saves.
// Progress is stored under its own key 'inu-rescue.tutorial' ({"v":1,"done":true}). Players who already have runs or Bones on this
// device (old saves) are treated as returning and never see it. A new player sees it until they finish stage 1 or tap SKIP TIPS.
export const TUT_KEY = 'inu-rescue.tutorial';
export const STEPS = ['walk', 'climb', 'jump', 'pup', 'van'];
export function loadTutorial(storage) {
  try { const s = JSON.parse(storage?.getItem(TUT_KEY) || '{}'); return { done: s?.done === true }; } catch { return { done: false }; }
}
export function saveTutorial(storage, t) { try { storage?.setItem(TUT_KEY, JSON.stringify({ v: 1, done: t?.done === true })); } catch {} }
// returning player = any leaderboard run, or any Bones already earned (both are plain reads of the existing save keys)
export function isReturning(storage, lb) {
  if (Array.isArray(lb) && lb.length) return true;
  try { const b = JSON.parse(storage?.getItem('inu-rescue.bones') || '{}'); return (+b?.bones || 0) > 0; } catch { return false; }
}
// ?tutorial=1 forces it (replay / QA), ?tutorial=0 turns it off; otherwise only for brand-new players starting at stage 1.
export function tutorialWanted({ storage, lb, search = '', startStage = 0 }) {
  const q = new URLSearchParams(search).get('tutorial');
  if (q === '0') return false;
  if (q === '1') return startStage === 0;
  return startStage === 0 && !loadTutorial(storage).done && !isReturning(storage, lb);
}
export const createTutor = () => ({ on: true, finished: false, x0: null, moved: false, climbed: false, jumped: false });
// observe one frame; latches progress flags (a flag never un-sets, even after losing a life)
export function updateTutor(t, g) {
  if (!t || !t.on || !g || g.stage !== 0 || g.loop !== 0) return t;
  const p = g.player; if (t.x0 === null) t.x0 = p.x;
  if (g.mode === 'play' || g.mode === 'clear') {
    if (Math.abs(p.x - t.x0) >= 10 || p.state === 'climb') t.moved = true;
    if (p.state === 'climb' || (p.state === 'walk' && p.y < 220)) t.climbed = true;
    if (p.jumpId > 0) t.jumped = true;
  }
  if (g.mode === 'clear') { t.finished = true; t.on = false; }
  return t;
}
export function currentStep(t, g) {
  if (!t?.on) return null;
  if (g.pups.every(q => q.freed)) return 'van';
  if (!t.moved) return 'walk';
  if (!t.climbed) return 'climb';
  if (!t.jumped) return 'jump';
  return 'pup';
}
const TEXT = {
  walk:  { title: 'WALK', joy: 'PUSH THE STICK LEFT OR RIGHT', dpad: 'HOLD THE LEFT OR RIGHT BUTTON', kb: 'PRESS LEFT / RIGHT OR A / D', pad: 'MOVE THE LEFT STICK' },
  climb: { title: 'CLIMB', joy: 'AT A ROPE LADDER, PUSH THE STICK UP', dpad: 'AT A ROPE LADDER, HOLD UP', kb: 'AT A ROPE LADDER, PRESS UP OR W', pad: 'AT A LADDER, PUSH THE STICK UP' },
  jump:  { title: 'JUMP', joy: 'TAP JUMP TO HOP OVER YARN BALLS', dpad: 'TAP JUMP TO HOP OVER YARN BALLS', kb: 'PRESS SPACE OR Z TO HOP OVER YARN', pad: 'PRESS THE JUMP BUTTON OVER YARN' },
  pup:   { title: 'FREE THE PUP', joy: 'WALK INTO THE CAGE. LADDERS LINK BRANCHES', dpad: 'WALK INTO THE CAGE. LADDERS LINK BRANCHES', kb: 'WALK INTO THE CAGE. LADDERS LINK BRANCHES', pad: 'WALK INTO THE CAGE. LADDERS LINK BRANCHES' },
  van:   { title: 'PUP FREED!', joy: 'NOW CLIMB UP TO THE RESCUE VAN', dpad: 'NOW CLIMB UP TO THE RESCUE VAN', kb: 'NOW CLIMB UP TO THE RESCUE VAN', pad: 'NOW CLIMB UP TO THE RESCUE VAN' },
};
// what to draw: { n, of, title, hint, target:{x,y}|null }. ctl = 'joy' | 'dpad' | 'kb' | 'pad'. Only during live play of stage 1.
export function tutPrompt(t, g, ctl = 'kb') {
  if (!t?.on || !g || g.mode !== 'play' || g.stage !== 0 || g.loop !== 0) return null;
  const step = currentStep(t, g); if (!step) return null; const tx = TEXT[step], p = g.player; let target = null;
  if (step === 'climb') { const ls = g.S.ladders.filter(L => L.bot === 0); const L = ls.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (L) { const top = g.plats[L.top], bot = g.plats[L.bot]; target = { x: L.x, y: (top.y1 + bot.y1) / 2, dir: 'up' }; } }
  if (step === 'pup') { const q = g.pups.find(r => !r.freed); if (q) target = { x: q.x, y: q.y - 26, dir: 'down' }; }
  if (step === 'van' && g.exit) target = { x: g.exit.x - 34, y: g.exit.y - 14, dir: 'right' };
  return { step, n: STEPS.indexOf(step) + 1, of: STEPS.length, title: tx.title, hint: tx[ctl] || tx.kb, target, low: p.y < 78 || (!!target && target.y < 66) }; // banner moves to the bottom when the hero or the arrow is up top
}
