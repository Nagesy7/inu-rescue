// World map progress + stars (Phase 2). COSMETIC progress only: nothing here is read by the engine, scoring, the prize board,
// the leaderboard or Bones. Saved under its own new key 'inu-rescue.progress' ({"v":1,...}); old keys are only ever READ.
// Old players: stages they already reached in saved leaderboard runs are open on the map (derived on every load, so a
// cloud-restored leaderboard also opens them). The key shares the 'inu-rescue.' prefix the wallet cloud save already syncs.
import { STAGES } from './engine.js';
export const PROG_KEY = 'inu-rescue.progress';
export const PROG_V = 1;
export const STAGE_COUNT = STAGES.length;
// time star: clear the stage (including any retries) within this par. Calibrated against the route bot (best 14s / 22s / 38s / 10s).
export const PAR_MS = [30000, 40000, 60000, 35000, 40000, 40000, 70000, 45000, 40000, 40000, 40000, 45000]; // World 2 (Boardwalk) pars from bot playthroughs (best 26s / 23s / 45s / 25s); World 3 (Night Market) best 26s / 23s / 22s / 25s
export const STAR_LABELS = ['ALL PUPS', 'NO HITS', 'TIME'];
// Three worlds of 4 stages: Neighbourhood (1), Boardwalk (2, ends with the ADMIRAL HISS boss), Night Market (3, ends with BARON SNATCHPAW).
// v1 saves made before World 2/3 have 4- or 8-entry arrays: normalize() pads them to the new stage count, so no version bump is needed.
export const WORLDS = [
  { id: 'neighbourhood', name: 'NEIGHBOURHOOD', open: true, stages: [0, 1, 2, 3] },
  { id: 'boardwalk', name: 'BOARDWALK', open: true, stages: [4, 5, 6, 7] },
  { id: 'night-market', name: 'NIGHT MARKET', open: true, stages: [8, 9, 10, 11] },
];
export const blankProgress = () => ({ v: PROG_V, unlocked: 1, stars: STAGES.map(() => [false, false, false]), best: STAGES.map(() => null), clears: STAGES.map(() => 0) });
const int = (v, lo, hi, d) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.max(lo, Math.min(hi, Math.floor(+v))) : d);
export function normalize(raw) {
  const p = blankProgress(); if (!raw || typeof raw !== 'object') return p;
  p.unlocked = int(raw.unlocked, 1, STAGE_COUNT, 1);
  for (let i = 0; i < STAGE_COUNT; i++) {
    const s = Array.isArray(raw.stars) && Array.isArray(raw.stars[i]) ? raw.stars[i] : [];
    p.stars[i] = [0, 1, 2].map(k => s[k] === true);
    const b = Array.isArray(raw.best) ? raw.best[i] : null; p.best[i] = Number.isFinite(b) && b > 0 ? Math.round(b) : null;
    p.clears[i] = Array.isArray(raw.clears) ? int(raw.clears[i], 0, 1e9, 0) : 0;
  }
  return p;
}
/** furthest stage reached in saved runs (entry.stage counts across loops, so 5+ means all four were reached) */
export function legacyUnlocked(lb) {
  let m = 0; if (Array.isArray(lb)) for (const e of lb) { const s = Number(e?.stage); if (Number.isFinite(s)) m = Math.max(m, s); }
  // old runs only ever covered World 1: reaching stage 5+ (a loop) means Dog Park was cleared, which opens Boardwalk 1 and nothing further
  return m >= 5 ? 5 : Math.max(1, Math.min(4, Math.floor(m)));
}
export function loadProgress(storage, lb = []) {
  let raw = null; try { raw = JSON.parse(storage?.getItem(PROG_KEY) || 'null'); } catch { raw = null; }
  const p = normalize(raw); p.unlocked = Math.max(p.unlocked, legacyUnlocked(lb)); return p;
}
export function saveProgress(storage, p) { try { storage?.setItem(PROG_KEY, JSON.stringify(normalize(p))); } catch {} }
/** stars for one clear: [all pups home (= the clear), no lives lost on the stage, within par] */
export function starsFor(stage, { deaths = 0, ms = Infinity } = {}) { return [true, (deaths | 0) === 0, Number.isFinite(ms) && ms <= PAR_MS[stage]]; }
/** record a stage clear (classic or stage play). Pure: returns a new progress object plus what changed. */
export function recordClear(p, stage, run = {}) {
  const q = normalize(p); if (!(stage >= 0 && stage < STAGE_COUNT)) return { progress: q, got: [false, false, false], fresh: [false, false, false], unlockedStage: null, newBest: false };
  const got = starsFor(stage, run), fresh = got.map((v, i) => v && !q.stars[stage][i]);
  q.stars[stage] = q.stars[stage].map((v, i) => v || got[i]); q.clears[stage]++;
  const ms = Math.round(run.ms); let newBest = false;
  if (Number.isFinite(ms) && ms > 0 && (q.best[stage] == null || ms < q.best[stage])) { q.best[stage] = ms; newBest = true; }
  const before = q.unlocked; q.unlocked = Math.max(q.unlocked, Math.min(STAGE_COUNT, stage + 2));
  return { progress: q, got, fresh, unlockedStage: q.unlocked > before ? q.unlocked - 1 : null, newBest };
}
export const starCount = p => p.stars.reduce((n, s) => n + s.filter(Boolean).length, 0);
export const isUnlocked = (p, s) => s >= 0 && s < p.unlocked;
export const stageLabel = s => (s < 4 ? 'STAGE ' + (s + 1) : s === 7 || s === 11 ? 'BOSS' : (s < 8 ? 'BOARDWALK ' : 'MARKET ') + ((s % 4) + 1));
export const worldOf = s => (s >= 8 ? 3 : s >= 4 ? 2 : 1);
