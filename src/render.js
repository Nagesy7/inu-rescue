import { has, frame, HERO } from './art.js';
import { W, H, surfaceY, ladderEnds, hammerZone, STAGES } from './engine.js';
import { SPR, PAL, drawSprite } from './sprites.js';
import { drawBack, drawTint, drawGlow, drawMid } from './ambient.js';
import { GLYPHS } from './gamepad.js';
import { NODE_R, CLASSIC_BTN, BACK_BTN } from './worldmap.js';
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
export function text(c, s, x, y, col = '#fff', align = 'left', size = 8) {
  c.font = `bold ${size}px monospace`; c.textAlign = align; c.textBaseline = 'top';
  c.fillStyle = '#000'; c.fillText(s, x + 1, y + 1); c.fillStyle = col; c.fillText(s, x, y);
}
const THEMES = [ { beam:'#e05a6a', dark:'#8a2838', lad:'#5ad0d8' }, { beam:'#e09a3a', dark:'#7a4a18', lad:'#7ae07a' },
  { beam:'#9a6ae0', dark:'#4a2a80', lad:'#f0c840' }, { beam:'#4aa0e8', dark:'#1a4a80', lad:'#f08ab0' } ];

// Treehouse material only. Fixed circles and the inset leaf recipe; built once, drawn as 1px fills.
const TREE_CANOPIES = [[128, 30, 46], [60, 40, 26], [200, 44, 28]];
const TREE_LEAF_LIGHT = [[0, 1], [1, 0], [1, 1], [2, 1]], TREE_LEAF_SHADE = [[0, 0], [1, 0], [2, 0], [1, 1]];
function treeLeafInside(px, py) {
  if (px < 0 || py < 0 || px >= W || py >= H) return false;
  for (let i = 0; i < TREE_CANOPIES.length; i++) {
    const cx = TREE_CANOPIES[i][0], cy = TREE_CANOPIES[i][1], lim = TREE_CANOPIES[i][2] - 3, ox = px - cx, oy = py - cy;
    if (ox * ox + oy * oy <= lim * lim) return true;
  }
  return false;
}
const TREE_LEAVES = [];
for (let i = 0; i < 20; i++) for (let j = 0; j < 8; j++) {
  const n = (3 * i + 5 * j) % 7; if (n > 1) continue;
  const x = 8 + 12 * i, y = 8 + 10 * j, pts = n ? TREE_LEAF_SHADE : TREE_LEAF_LIGHT, col = n ? '#214c30' : '#397548';
  if (!pts.every(([dx, dy]) => treeLeafInside(x + dx, y + dy))) continue;
  for (let p = 0; p < pts.length; p++) TREE_LEAVES.push(x + pts[p][0], y + pts[p][1], col);
}

// per-stage original scenery: tree branches, rooftops, loading docks, park grass
function drawPlat(c, pl, th, t, ti = 0, theme = 'tree') {
  const x = Math.round(pl.x1), w = Math.round(pl.x2 - pl.x1), y = Math.round(pl.y1);
  if (theme === 'tree') {
    R(c, x, y, w, 5, '#87552f'); R(c, x, y, w, 1, '#c29254'); R(c, x, y + 4, w, 1, '#4a3122');
    for (let i = 7; i < w - 3; i += 19) R(c, x + i, y + 2, Math.min(3, w - 1 - i), 1, '#9b6a3c');
    for (let i = 15; i < w - 2; i += 23) R(c, x + i, y + 3, Math.min(2, w - 1 - i), 1, '#70462c');
    for (let i = 4; i < w - 2; i += 13) { R(c, x + i, y - 2, 4, 2, '#3d8745'); R(c, x + i + 1, y - 3, 2, 1, '#75ad58'); }
  } else if (theme === 'roof') {
    if (ti === 'body') { R(c, x, y + 4, w, H - y, '#2a2238'); for (let yy = y + 10; yy < H; yy += 14) for (let xx = x + 4; xx < x + w - 6; xx += 12) R(c, xx, yy, 5, 6, (xx * 7 + yy) % 5 ? '#141020' : '#f0c860'); return; }
    R(c, x, y, w, 4, '#8a7a90'); R(c, x, y, w, 1, '#c8b8d0'); R(c, x - 1, y + 3, w + 2, 1, '#4a3a58');
  } else if (theme === 'truck') {
    R(c, x, y + 4, w, Math.min(H - y, 40), '#3a3a44'); R(c, x, y, w, 4, '#9a9aa8'); for (let i = 0; i < w; i += 8) R(c, x + i, y + 1, 4, 2, '#f0c840');
  } else if (theme === 'market') { // stall counters and crate stacks with a striped awning lip
    for (let i = 2; i < w - 10; i += 18) { R(c, x + i, y + 5, 12, Math.min(H - y - 5, 10), '#6a4428'); R(c, x + i, y + 5, 12, 1, '#a8703a'); R(c, x + i + 5, y + 5, 1, Math.min(H - y - 5, 10), '#4a2e1c'); }
    for (let i = 0; i < w; i += 8) R(c, x + i, y, Math.min(8, w - i), 4, (i / 8 | 0) % 2 ? '#f0e0c0' : '#c83a3a');
    R(c, x, y, w, 1, '#fff4d0'); R(c, x, y + 4, w, 1, '#3a1a1a');
  } else if (theme === 'pier') { // weathered boardwalk planks on pilings
    for (let i = 3; i < w - 2; i += 28) { R(c, x + i, y + 4, 3, Math.min(H - y, 70), '#4a2e1c'); R(c, x + i, y + 4, 1, Math.min(H - y, 70), '#6a4a2e'); }
    R(c, x, y, w, 5, '#b07a48'); R(c, x, y, w, 1, '#e0b070'); R(c, x, y + 4, w, 1, '#5a3a22');
    for (let i = 6; i < w - 1; i += 8) R(c, x + i, y + 1, 1, 3, '#7a4e2c');
  } else {
    R(c, x, y + 3, w, Math.min(H - y, 20), '#6a4a2a'); R(c, x, y, w, 4, '#4ab04a'); for (let i = 1; i < w; i += 3) R(c, x + i, y - 1 - (i % 2), 1, 1 + (i % 2), '#7ae07a');
  }
}
function drawBackdrop(c, g, t) {
  const th = g.S.theme;
  if (th === 'roof' && frame(c, 'background', 0, W, H, 0, 0)) return;
  const sky = { tree: ['#1a2a4a', '#3a5a6a'], roof: ['#0c0c1e', '#1a1a3a'], truck: ['#140c24', '#3a1a3a'], park: ['#2a3a6a', '#e08a5a'], pier: g.S.night ? ['#0c1030', '#3a2a5a'] : ['#3a3a7a', '#f0a070'], market: ['#08061c', '#2c1640'] }[th];
  const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); c.fillStyle = gr; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 24; i++) R(c, (i * 97) % W, 20 + (i * 53) % 90, 1, 1, '#ffffff44');
  if (th === 'tree') {
    R(c, 116, 40, 24, H, '#61432f'); R(c, 120, 40, 3, H, '#8c6240'); R(c, 132, 60, 2, H, '#3d2e23');
    for (let k = 0; k < 10; k++) R(c, 117 + (7 * k) % 20, 82 + 17 * k, 1, 4, '#765438');
    c.fillStyle = '#285d37'; for (const [cx, cy, r] of TREE_CANOPIES) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); }
    for (let i = 0; i < TREE_LEAVES.length; i += 3) R(c, TREE_LEAVES[i], TREE_LEAVES[i + 1], 1, 1, TREE_LEAVES[i + 2]);
    // treehouse hut round the top deck
    R(c, 74, 24, 108, 28, '#91683f');
    for (let sx = 80; sx <= 176; sx += 12) R(c, sx, 26, 1, 24, '#7b5436');
    for (let k = 0; k < 4; k++) R(c, 83 + (17 * k) % 85, 28 + 7 * k, 3, 1, '#9c744a');
    R(c, 70, 20, 116, 5, '#8e4935'); R(c, 70, 20, 116, 1, '#b97848'); R(c, 70, 24, 116, 1, '#643c2e');
    R(c, 120, 30, 14, 10, '#efd7a0'); R(c, 121, 31, 12, 8, '#f5e5b9');
    R(c, 120, 39, 14, 1, '#b2864f'); R(c, 133, 30, 1, 10, '#b2864f'); R(c, 127, 31, 1, 8, '#b2864f'); }
  if (th === 'truck') { R(c, 0, 226, W, 14, '#22222a'); for (let x = (-t * 40) % 24; x < W; x += 24) R(c, x, 232, 12, 2, '#f0f0f0');
    for (let i = 0; i < 6; i++) R(c, 10 + i * 44, 30, 30, 70, '#24183a'); }
  if (th === 'market') { // night market: moon, far stall rooftops with lit windows, swaying lantern lines, stall awnings at street level
    c.fillStyle = '#f4ecc8'; c.beginPath(); c.arc(40, 44, 8, 0, 7); c.fill(); R(c, 37, 41, 3, 2, '#d8cfa8');
    for (let i = 0; i < 24; i++) R(c, (i * 89 + 31) % W, 22 + (i * 41) % 50, 1, 1, i % 3 ? '#ffffff55' : '#ffffffaa');
    for (let x = 0; x < W; x += 22) { const h = 26 + ((x * 13) % 30); R(c, x, 200 - h, 20, h, '#1a1030'); R(c, x + 2, 196 - h, 16, 4, '#24163e'); if ((x / 22) % 3 !== 1) R(c, x + 7, 206 - h, 5, 4, '#f0a04088'); }
    for (const [ly, amp] of [[34, 6], [60, 5]]) { for (let x = 0; x < W; x += 4) R(c, x, ly + Math.round(Math.sin(x / 40) * amp), 4, 1, '#4a3a2a');
      for (let x = 10; x < W; x += 26) { const yy = ly + Math.round(Math.sin(x / 40) * amp) + 1, sw = Math.round(Math.sin(t * 2 + x) * 1), col = ['#a83a2e', '#b8782e', '#b8a048', '#3a8a8a'][(x / 26 | 0) % 4];
        R(c, x - 3 + sw, yy + 1, 7, 6, col); R(c, x - 2 + sw, yy + 2, 5, 1, '#fff6'); R(c, x - 1 + sw, yy + 7, 3, 1, '#4a3a2a'); c.fillStyle = col + '18'; c.beginPath(); c.arc(x + sw, yy + 4, 8, 0, 7); c.fill(); } }
    R(c, 0, 200, W, H - 200, '#1c1426'); for (let x = 0; x < W; x += 32) { for (let k = 0; k < 4; k++) R(c, x + k * 8, 200, 8, 6, k % 2 ? '#f0e0c0' : ['#c83a3a', '#3a8a5a', '#3a5ac8', '#c88a2a'][(x / 32 | 0) % 4]); } }
  if (th === 'pier') { // boardwalk: sun (or moon) on the sea, a far-off big wheel, bunting, rolling sea under the pier
    c.fillStyle = g.S.night ? '#f4ecc8' : '#ffd890'; c.beginPath(); c.arc(60, 150, g.S.night ? 9 : 16, 0, 7); c.fill();
    c.strokeStyle = g.S.night ? '#4a3a6a' : '#8a5a7a'; c.lineWidth = 1; c.beginPath(); c.arc(214, 104, 30, 0, 7); c.stroke();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t * 0.2; c.beginPath(); c.moveTo(214, 104); c.lineTo(214 + Math.cos(a) * 30, 104 + Math.sin(a) * 30); c.stroke();
      R(c, 214 + Math.cos(a) * 30 - 2, 104 + Math.sin(a) * 30, 5, 3, ['#e05a6a', '#f0c840', '#5ad0d8', '#7ae07a'][k % 4]); }
    R(c, 200, 134, 3, 40, '#4a3a5a'); R(c, 226, 134, 3, 40, '#4a3a5a');
    R(c, 0, 168, W, H - 168, g.S.night ? '#12244a' : '#1e5a8a'); R(c, 0, 168, W, 1, g.S.night ? '#3a4a7a' : '#8ac8f0');
    for (let i = 0; i < 18; i++) { const wx = ((i * 53 + t * (i % 2 ? 8 : -6)) % (W + 20) + W + 20) % (W + 20) - 10, wy = 176 + (i * 17) % 60; R(c, wx, wy, 6, 1, g.S.night ? '#3a5a8a' : '#a8dcf8'); }
    for (let x = 4; x < W; x += 12) R(c, x, 30 + Math.round(Math.sin(x / 20) * 3), 4, 3, ['#e05a6a', '#f0c840', '#5ad0d8'][(x / 12 | 0) % 3]); }
  if (th === 'park') { R(c, 92, 224, 72, 16, '#2a6ab0'); for (let i = 0; i < 6; i++) R(c, 96 + ((i * 13 + Math.floor(t * 6)) % 64), 228 + (i % 3) * 3, 5, 1, '#8ac8f0');
    R(c, 24, 58, 210, 4, '#5a3418'); R(c, 0, 50, 26, H, '#4a2a12'); R(c, 230, 50, 26, H, '#4a2a12');
    c.fillStyle = '#2a6a2a'; for (const x of [12, 244]) { c.beginPath(); c.arc(x, 40, 30, 0, 7); c.fill(); } }
}
function drawLift(c, l, t, theme) {
  const x = Math.round(l.x1), w = Math.round(l.x2 - l.x1), y = Math.round(l.y1);
  if (l.mover === 'truck' && theme === 'pier') { // little ferry boat: deck, hull, porthole, flag; bobs on the swell
    R(c, x, y, w, 2, '#d8b080'); R(c, x + 1, y + 2, w - 2, 5, '#e8e8f0'); R(c, x + 3, y + 7, w - 6, 4, '#c84a3a'); R(c, x + 6, y + 11, w - 12, 2, '#8a2a2a');
    for (let px = x + 8; px < x + w - 8; px += 12) R(c, px, y + 3, 3, 3, '#5ad0d8');
    R(c, x + w / 2, y - 10, 1, 10, '#5a3a22'); R(c, x + w / 2 + 1, y - 10, 6, 4, Math.floor(t * 4) % 2 ? '#f0c840' : '#e0a030');
    R(c, x - 2, y + 12, w + 4, 1, '#a8dcf8'); return; }
  if (l.mover === 'truck') { // delivery van: box body below the roof deck, cab on the travel side, spinning wheels
    const f = l.dx >= 0 ? 1 : -1; R(c, x, y, w, 14, '#e8e8f0'); R(c, x, y, w, 2, '#b0b0c0'); R(c, x + 4, y + 5, w - 8, 4, '#e05a6a');
    const cx = f > 0 ? x + w : x - 10; R(c, cx, y + 5, 10, 9, '#d0d0dc'); R(c, cx + (f > 0 ? 3 : 1), y + 6, 6, 4, '#8ad0f0');
    const sp = Math.floor(t * 10) % 2; for (const wx of [x + 6, x + w - 10, cx + 2]) { R(c, wx, y + 13, 6, 5, '#111'); R(c, wx + 2 + sp, y + 15, 1, 1, '#888'); }
  } else { const m = l.m, sx = (l.x1 + l.x2) / 2; c.strokeStyle = '#d8c08a'; c.lineWidth = 1; c.beginPath(); c.moveTo(m.px, m.py); c.lineTo(sx, y); c.stroke();
    R(c, m.px - 3, m.py - 2, 6, 3, '#5a3418'); R(c, x, y, w, 3, '#a8703a'); R(c, x, y + 3, w, 1, '#5a3418'); }
}
function drawPup(c, g, q, t, i) {
  const hop = q.freed ? Math.abs(Math.sin(t * 8 + i)) * 3 : 0;
  if (g.S.final) { R(c, q.x - 9, q.y - 14, 18, 14, '#c86a3a'); R(c, q.x - 11, q.y - 17, 22, 4, '#8a3a2a'); R(c, q.x - 4, q.y - 9, 8, 9, '#2a1a10'); }
  if (!frame(c, 'pup_sheet', q.freed && hop > 1 ? 1 : 0, 9, 10, q.x - 4, q.y - 10 - hop, g.player.x < q.x)) drawSprite(c, SPR.pup, q.x - 4, q.y - 10 - hop, g.player.x < q.x);
  if (!q.freed) { // cage bars / kennel gate
    for (let k = -6; k <= 6; k += 3) R(c, q.x + k, q.y - 13, 1, 13, '#c8c8d8'); R(c, q.x - 7, q.y - 14, 15, 1, '#e8e8f0');
    if (g.mode === 'play' && Math.floor(t * 2 + i) % 3 === 0) text(c, 'YIP YIP!', q.x + 6, q.y - 24, '#f8a0c0', 'left', 6);
  } else text(c, '\u2665', q.x - 3, q.y - 22 - hop, '#ff5a7a', 'left', 8);
}
function drawExit(c, g, t) {
  const e = g.exit; if (!e) return; const open = g.pups.every(q => q.freed);
  drawVan(c, e.x - 17, e.y, '#5ad0d8');
  if (!open) { R(c, e.x - 3, e.y - 30, 6, 5, '#f0c840'); R(c, e.x - 2, e.y - 33, 4, 3, '#000'); R(c, e.x - 1, e.y - 32, 2, 2, '#f0c840'); }
  else if (Math.floor(t * 3) % 2) text(c, 'GO!', e.x, e.y - 34, '#7ae07a', 'center', 8);
}
function drawCat(c, cat, throwing, t, fallen) {
  if (frame(c, 'cat_sheet', throwing ? 1 : 0, 36, 32, cat.x - 18, cat.y - 32 + (fallen ? 40 : 0))) return;
  const x = Math.round(cat.x) - 16, y = Math.round(cat.y) - 30 + (fallen ? 40 : 0);
  const g = '#8a8f9e', G = '#5f6474', l = '#c8cdd8';
  // body
  R(c, x + 4, y + 14, 24, 16, g); R(c, x + 8, y + 18, 16, 10, l);
  for (let i = 0; i < 4; i++) R(c, x + 5 + i * 6, y + 14, 2, 3, G);
  // tail
  const tw = Math.round(Math.sin(t * 3) * 2); R(c, x + 28, y + 18 + tw, 3, 10, g); R(c, x + 30, y + 14 + tw, 3, 6, G);
  // head
  R(c, x + 2, y + 2, 28, 14, g); R(c, x + 2, y - 2, 6, 5, g); R(c, x + 24, y - 2, 6, 5, g); R(c, x + 4, y, 2, 3, '#e8a0b8'); R(c, x + 26, y, 2, 3, '#e8a0b8');
  // grumpy brows + eyes
  R(c, x + 7, y + 5, 6, 1, '#201818'); R(c, x + 19, y + 5, 6, 1, '#201818'); R(c, x + 11, y + 6, 2, 1, '#201818'); R(c, x + 19, y + 6, 2, 1, '#201818');
  R(c, x + 8, y + 7, 5, 3, '#f0c840'); R(c, x + 19, y + 7, 5, 3, '#f0c840'); R(c, x + 10, y + 8, 2, 2, '#201818'); R(c, x + 20, y + 8, 2, 2, '#201818');
  R(c, x + 15, y + 10, 2, 1, '#e86a7a'); R(c, x + 12, y + 13, 8, 1, '#201818'); R(c, x + 11, y + 14, 1, 1, '#201818'); R(c, x + 20, y + 14, 1, 1, '#201818');
  R(c, x - 2, y + 10, 6, 1, l); R(c, x + 28, y + 10, 6, 1, l);
  // arms
  if (throwing) { R(c, x, y + 8, 4, 10, g); R(c, x + 28, y + 8, 4, 10, g); R(c, x - 1, y + 6, 6, 3, l); R(c, x + 27, y + 6, 6, 3, l); }
  else { R(c, x + 2, y + 18, 4, 10, g); R(c, x + 26, y + 18, 4, 10, g); }
}
function drawHazard(c, b) {
  if (b.state === 'warn') { if (Math.floor(b.warn * 12) % 2) { R(c, b.x - 1, 18, 2, 5, '#ff4a4a'); R(c, b.x - 1, 24, 2, 2, '#ff4a4a'); } for (let y = 30; y < H; y += 8) R(c, b.x, y, 1, 3, '#ff4a4a55'); return; }
  if (b.state === 'clank') { R(c, b.x - 6, b.y - 3, 12, 3, '#b0b8c8'); R(c, b.x - 8, b.y - 6, 2, 2, '#fff'); R(c, b.x + 6, b.y - 7, 2, 2, '#fff'); return; }
  if (b.r < 5) { const x = Math.round(b.x), y = Math.round(b.y - 4); R(c, x - 3, y - 3, 6, 7, '#e04a8a'); R(c, x - 4, y - 2, 8, 5, '#e04a8a'); R(c, x - 2, y - 1 + (Math.floor(Math.abs(b.rot)) % 3), 4, 1, '#901a50'); return; }
  if (frame(c, 'hazard_' + b.kind, Math.floor(Math.abs(b.rot)) % 4, 10, 10, b.x - 5, b.y - b.r - 5)) return;
  const x = Math.round(b.x), y = Math.round(b.y - b.r), f = Math.floor(Math.abs(b.rot)) % 4;
  if (b.kind === 'yarn' || b.kind === 'ball') {
    const col = b.kind === 'yarn' ? '#e04a8a' : '#c8f040', dk = b.kind === 'yarn' ? '#901a50' : '#6a9020';
    R(c, x - 4, y - 3, 8, 7, col); R(c, x - 3, y - 4, 6, 9, col); R(c, x - 5, y - 2, 10, 5, col);
    if (b.kind === 'yarn') { for (let i = 0; i < 3; i++) R(c, x - 4 + ((i * 3 + f) % 8), y - 3 + i * 2, 3, 1, dk); }
    else R(c, x - 5, y + (f % 2 ? -1 : 0), 10, 1, '#fff');
  } else if (b.kind === 'kibble') {
    R(c, x - 5, y - 4, 10, 9, '#8a5a2a'); R(c, x - 5, y - 4 + (f % 3) * 3, 10, 2, '#c8963a'); R(c, x - 2, y - 1, 4, 3, '#f0c840');
  } else { // tin
    R(c, x - 5, y - 3, 10, 8, '#b0b8c8'); R(c, x - 5, y - 1, 10, 3, '#e05a3a'); R(c, x - 2, y - 1, 2, 2, '#fff');
  }
}
// Stage-1 tutorial tip (see tutorial.js) + bobbing target arrow. Placement:
//  touch: low, centred, in the gap between the floor and the lowest branches (y 199..219): never over the cat or van (top) and clear of the caged pup.
//  desktop: just under the HUD band (y 24), centred, out of the top-right corner.
// If the hero stands inside the banner's box it fades to a faint outline so the hero is never hidden for long.
// Returns the banner box {x,y,w,h,faded}. Touch has two slots: low (y 207, between the floor and the lowest branches) and, when the hero
// stands in that slot, raised (y 173, between the two lowest branch rows). Desktop uses one slot just under the HUD (y 24); it fades instead.
export function tutBannerRect(g, touch) {
  touch = true; // same low placement on every layout (desktop included): out of the top HUD band, never over the cat or van
  const w = 178, x = Math.round((W - w) / 2), h = 19, p = g.player;
  const hits = y => p.x + 7 > x - 1 && p.x - 7 < x + w + 1 && p.y > y - 1 && p.y - 17 < y + h + 1;
  if (!hits(207)) return { x, y: 207, w, h, faded: false };
  if (!hits(173)) return { x, y: 173, w, h, faded: false };
  return { x, y: 207, w, h, faded: true };
}
export function drawTutorial(c, g, tp, t, touch = false) {
  const { x, y, w, h, faded } = tutBannerRect(g, touch);
  c.save(); if (faded) c.globalAlpha = 0.3;
  R(c, x - 1, y - 1, w + 2, h + 2, '#f0c840'); R(c, x, y, w, h, '#10142af0');
  text(c, tp.title, x + 4, y + 1, '#f0c840', 'left', 7); text(c, tp.n + '/' + tp.of, x + w - 4, y + 2, '#8a90b8', 'right', 6);
  text(c, tp.hint, x + 4, y + 10, '#fff', 'left', 7);
  c.restore();
  const a = tp.target; if (!a) return; const bob = Math.round(Math.sin(t * 7) * 2), d = a.dir, vx = d === 'right' ? bob : 0, vy = d === 'up' ? -bob : d === 'down' ? bob : 0;
  for (const [o, col] of [[1, '#000'], [0, '#f0c840']]) for (let j = 0; j < 4; j++) { // 4-row pixel arrowhead, 7 wide at the base
    const len = d === 'up' ? 2 * j + 1 : 7 - 2 * j, off = (len >> 1) + o;
    if (d === 'right') R(c, a.x + vx + j * 2 - o, a.y + vy - off, 2 + o * 2, len + o * 2, col);
    else R(c, a.x + vx - off, a.y + vy + j * 2 - o, len + o * 2, 2 + o * 2, col); }
}
export function drawGame(c, g, opts = {}) {
  const t = g.t, th = THEMES[g.stage % 4];
  // death shake: short screen jolt so a hit reads clearly on a small phone screen
  const shk = g.mode === 'dying' && g.timer > 1.3 ? Math.round(Math.sin(g.timer * 90) * 2) : 0;
  c.save(); if (shk) c.translate(shk, 0);
  drawBackdrop(c, g, t);
  const amb = opts.amb; // ambient life + time-of-day + weather: backdrop layer only, always under the playfield below
  if (amb) { drawBack(c, amb); drawTint(c, amb); drawGlow(c, amb); }
  const theme = g.S.theme;
  if (theme === 'roof') for (const pl of [...g.plats].sort((a, b) => a.y1 - b.y1)) drawPlat(c, pl, th, t, 'body', theme);
  if (amb) drawMid(c, amb);
  for (const pl of g.plats) drawPlat(c, pl, th, t, 0, theme);
  // rope ladders (original: knotted rope, not steel). Warm rope on the treehouse only.
  for (const L of g.S.ladders) { const e = ladderEnds(g, L);
    const rope = theme === 'tree' ? '#d8bd83' : '#d8c08a', rung = theme === 'tree' ? '#b98a50' : '#a8703a', knot = theme === 'tree' ? '#f4e4ba' : '#fff6';
    R(c, L.x - 4, e.top, 1, e.bot - e.top, rope); R(c, L.x + 3, e.top, 1, e.bot - e.top, rope);
    for (let y = e.top + 4; y < e.bot; y += 5) { R(c, L.x - 4, y, 8, 1, rung); R(c, L.x - 4, y - 1, 1, 1, knot); } }
  for (const l of g.lifts) drawLift(c, l, t, theme);
  if (g.S.perches.some(q => q.p === undefined)) { /* park: cat walks the high branch drawn in the backdrop */ }
  for (const h of g.hammers) if (!h.taken && !frame(c, 'bone', 0, 8, 8, h.x - 4, h.y)) drawSprite(c, SPR.bone, h.x - 4, h.y);
  for (const to of g.toys) if (!to.taken) { const s = SPR[to.k]; drawSprite(c, s, to.x - 3, to.y - s.length - 1); }
  // caged pups + exit van
  g.pups.forEach((q, i) => drawPup(c, g, q, t, i)); drawExit(c, g, t);
  for (const [i, b] of (g.bells || []).entries()) drawBell(c, b, !b.rung && i === g.bells.findIndex(q => !q.rung), t, g.S.theme);
  drawCat(c, g.cat, g.cat.throwT > 0 || !!g.cat.hop || (g.S.boss && g.spawnT < 0.5 && !(g.stun > 0)), t, g.cat.fallen);
  if (g.S.boss) (g.S.theme === 'market' ? drawBaron : drawAdmiral)(c, g, t);
  for (const b of g.hazards) drawHazard(c, b);
  for (const f of g.fleas) { const hop = Math.floor(f.t * 8) % 2; drawSprite(c, SPR.flea, f.x - 3, f.y - 6 - hop);
    if (Math.floor(f.t * 12) % 2) R(c, f.x + (hop ? 3 : -4), f.y - 8, 1, 1, '#f0f070'); }
  // player
  const p = g.player; let spr = SPR.inuWalk1, flip = p.face < 0;
  if (p.state === 'dead') spr = SPR.inuDead;
  else if (p.state === 'climb') { spr = SPR.inuClimb; flip = Math.floor(p.anim * 6) % 2 === 1; }
  else if (p.state === 'air') spr = SPR.inuJump;
  else if (Math.floor(p.anim * 8) % 2) spr = SPR.inuWalk2;
  // art: 4-frame run (only while actually moving), win pose on stage clear, hurt on death
  if (p.anim !== lastAnim) stillFrames = 0; else stillFrames++; lastAnim = p.anim; const moving = stillFrames < 6;
  let hf = HERO.idle, hflip = p.face < 0;
  if (p.state === 'dead') hf = HERO.hurt; else if (g.mode === 'clear') hf = HERO.win;
  else if (p.state === 'climb') { hf = HERO.climb; hflip = Math.floor(p.anim * 6) % 2 === 1; }
  else if (p.state === 'air') hf = HERO.jump; else if (moving) hf = HERO.run[Math.floor(p.anim * 10) % 4];
  heroFrame = hf;
  const lk = opts.look || {};
  if (!(g.mode === 'intro' && Math.floor(g.timer * 8) % 2)) {
    if (lk.shiba) lk.shiba.draw(c, p.x, p.y, { scale: 0.5, shadow: false, face: p.state === 'climb' ? 'up' : p.face < 0 ? 'left' : 'right', frame: moving || p.state === 'climb' ? Math.floor(p.anim * 10) % 4 : 0 });
    else if (!frame(c, 'hero_sheet', hf, 12, 16, p.x - 6, p.y - 16, hflip)) drawSprite(c, spr, p.x - 6, p.y - 16, flip);
    drawGear(c, lk, p.x, p.y, p.face, !!lk.shiba, p.state === 'climb'); }
  if (p.hammer > 0) { const up = Math.floor(t * 8) % 2 === 0; const z = hammerZone(p);
    if (!(p.hammer < 2 && Math.floor(t * 10) % 2)) {
      // squeaky bone held in the mouth + bark shockwave rings (no mallet)
      R(c, p.x + p.face * 5 - 3, p.y - 13, 7, 2, '#f0e4cc'); R(c, p.x + p.face * 5 - 4, p.y - 14, 2, 4, '#f0e4cc'); R(c, p.x + p.face * 5 + 3, p.y - 14, 2, 4, '#f0e4cc');
      c.strokeStyle = up ? '#f0c840' : '#ffe9a0'; c.lineWidth = 1; for (const rr of up ? [4, 8] : [6, 10]) { c.beginPath(); c.arc(z.x, z.y, rr, -1.1, 1.1); if (p.face < 0) { c.beginPath(); c.arc(z.x, z.y, rr, Math.PI - 1.1, Math.PI + 1.1); } c.stroke(); } } }
  for (const pp of g.popups) text(c, pp.text, pp.x, pp.y - (1 - pp.t) * 8, '#f0f070', 'center', 7);
  c.restore();
  // HUD
  R(c, 0, 0, W, 14, '#000a');
  text(c, `P1 ${String(g.score).padStart(6, '0')}`, 3, 2, '#ff6a6a');
  text(c, `HI ${String(Math.max(opts.hi || 0, g.score)).padStart(6, '0')}`, 92, 2, '#fff');
  text(c, `TREATS ${g.bonus}`, 253, 2, '#5ad0d8', 'right');
  for (let i = 0; i < Math.max(0, g.lives - 1) && i < 5; i++) { R(c, 4 + i * 8, 16, 5, 4, '#d9893b'); R(c, 4 + i * 8, 15, 1, 1, '#d9893b'); R(c, 8 + i * 8, 15, 1, 1, '#d9893b'); }
  text(c, g.stage >= 4 ? `W${g.S.world}-${(g.stage % 4) + 1} ${STAGES[g.stage].name}` : `L${g.loop + 1}-${g.stage + 1} ${STAGES[g.stage].name}`, 253, 15, '#aaa', 'right', 6);
  if (g.S.boss) { text(c, g.S.theme === 'market' ? 'BARON' : 'HISS', 88, 15, '#e05a6a', 'left', 6); for (let i = 0; i < (g.bells?.length || 3); i++) R(c, 112 + i * 7, 16, 5, 5, i < g.bossHp ? '#e05a6a' : '#3a3a48'); }
  text(c, `PUPS ${g.pups.filter(q => q.freed).length}/${g.pups.length}`, 48, 15, '#f8a0c0', 'left', 6);
  if (g.mode === 'intro') { text(c, g.S.boss ? 'BOSS: ' + g.S.name : g.stage >= 4 ? `${g.S.world === 3 ? 'MARKET' : 'BOARDWALK'} ${(g.stage % 4) + 1}` : `STAGE ${g.loop * 4 + g.stage + 1}`, W / 2, 100, '#fff', 'center', 12); text(c, g.S.boss ? (g.S.theme === 'market' ? 'STRIKE THE 3 GONGS TO RATTLE HIM! WATCH FOR !' : 'RING THE 3 BELLS TO SOAK HIM! WATCH FOR !') : g.S.final ? 'OPEN ALL 3 KENNELS!' : 'FREE THE PUP, THEN REACH THE VAN!', W / 2, 116, '#f0c840', 'center', 7); if (opts.practice) text(c, 'STAGE PLAY - PRACTICE, NOT RANKED', W / 2, 128, '#8ad0f0', 'center', 6); }
  if (g.mode === 'clear') { text(c, g.S.boss ? (g.S.theme === 'market' ? 'BARON SNATCHPAW RATTLED!' : 'ADMIRAL HISS SOAKED!') : 'STAGE CLEAR!', W / 2, 100, '#7ae07a', 'center', g.S.boss ? 11 : 14); text(c, `PUPS SAVED: ${g.saved || 1}`, W / 2, 118, '#ff8aa0', 'center', 8); }
  if (opts.tut) drawTutorial(c, g, opts.tut, t, !!opts.touch);
  if (opts.paused) { const pm = opts.pad; R(c, 0, 0, W, H, '#0008'); R(c, 32, 80, W - 64, 64, '#000d');
    text(c, opts.paused === 'pad' ? (pm ? 'CONTROLLER BACK' : 'CONTROLLER OFF') : 'PAUSED', W / 2, 86, opts.paused === 'pad' ? '#f0c840' : '#fff', 'center', opts.paused === 'pad' ? 12 : 16);
    if (opts.paused === 'pad') text(c, pm ? 'PRESS ANY BUTTON TO RESUME' : opts.touch ? 'RECONNECT, TAP OR PRESS ANY KEY' : 'RECONNECT, CLICK OR PRESS ANY KEY', W / 2, 110, '#ddd', 'center', 7);
    else if (pm && opts.paused !== 'blur') { padMenu(c, pm.items, pm.i, 106); padHint(c, pm.brand, [['a', 'SELECT'], ['b', 'RESUME']], 130); }
    else text(c, opts.paused === 'blur' ? (opts.touch ? 'TAP OR PRESS ANY KEY TO RESUME' : 'CLICK OR PRESS ANY KEY TO RESUME') : (opts.touch ? 'TAP PAUSE TO RESUME' : 'P / ESC TO RESUME'), W / 2, 118, '#f0c840', 'center', 7); }
}
// ---- World 2 boss: ADMIRAL HISS (original villain: the grumpy cat in a navy bicorne + gold-buttoned coat). Telegraph: '!' + raised paws before a throw.
function drawAdmiral(c, g, t) {
  const cat = g.cat, x = Math.round(cat.x), y = Math.round(cat.y) + (cat.fallen ? 40 : 0);
  R(c, x - 14, y - 40, 28, 5, '#1a2a5a'); R(c, x - 9, y - 44, 18, 4, '#1a2a5a'); R(c, x - 14, y - 36, 28, 1, '#f0c840'); R(c, x - 2, y - 43, 4, 3, '#f0c840'); // bicorne
  R(c, x - 12, y - 14, 24, 3, '#1a2a5a'); R(c, x - 4, y - 12, 2, 2, '#f0c840'); R(c, x + 3, y - 12, 2, 2, '#f0c840'); // coat collar + buttons
  if (g.stun > 0) { for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; R(c, x + Math.cos(a) * 14, y - 46 + Math.sin(a) * 3, 3, 3, '#a8dcf8'); } text(c, 'SOAKED!', x, y - 56, '#a8dcf8', 'center', 6); }
  else if (g.mode === 'play' && g.spawnT < 0.5) { R(c, x + 18, y - 44, 7, 10, '#ff4a4a'); R(c, x + 20, y - 42, 3, 5, '#fff'); R(c, x + 20, y - 36, 3, 1, '#fff'); }
}
// ---- World 3 boss: BARON SNATCHPAW (original villain: a stall-raiding cat in a tall purple top hat, monocle and cape). Same '!' tell as Hiss.
function drawBaron(c, g, t) {
  const cat = g.cat, x = Math.round(cat.x), y = Math.round(cat.y) + (cat.fallen ? 40 : 0);
  R(c, x - 8, y - 52, 16, 14, '#3a1a5a'); R(c, x - 8, y - 42, 16, 2, '#f0c840'); R(c, x - 13, y - 38, 26, 3, '#3a1a5a'); // top hat + gold band
  R(c, x + 3, y - 31, 6, 6, '#f0f0f8'); R(c, x + 4, y - 30, 4, 4, '#8ad0f0'); R(c, x + 9, y - 28, 1, 8, '#f0c840'); // monocle + chain
  R(c, x - 14, y - 14, 4, 14, '#6a1a3a'); R(c, x + 10, y - 14, 4, 14, '#6a1a3a'); R(c, x - 12, y - 15, 24, 2, '#f0c840'); // cape + clasp
  if (g.stun > 0) { for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; R(c, x + Math.cos(a) * 14, y - 58 + Math.sin(a) * 3, 3, 3, '#f0d060'); } text(c, 'RATTLED!', x, y - 66, '#f0d060', 'center', 6); }
  else if (g.mode === 'play' && g.spawnT < 0.5) { R(c, x + 18, y - 44, 7, 10, '#ff4a4a'); R(c, x + 20, y - 42, 3, 5, '#fff'); R(c, x + 20, y - 36, 3, 1, '#fff'); }
}
function drawBell(c, b, lit, t, theme) {
  if (theme === 'market') { // brass market gong on a timber frame
    const x = Math.round(b.x), y = Math.round(b.y), s = lit ? Math.round(Math.sin(t * 10)) : 0, col = b.rung ? '#6a6a7a' : '#e0a030', dk = b.rung ? '#44444e' : '#9a6a18';
    R(c, x - 9, y - 26, 2, 26, '#5a3a22'); R(c, x + 7, y - 26, 2, 26, '#5a3a22'); R(c, x - 9, y - 27, 18, 2, '#7a4e2c');
    c.fillStyle = col; c.beginPath(); c.arc(x + s, y - 15, 6, 0, 7); c.fill(); c.fillStyle = dk; c.beginPath(); c.arc(x + s, y - 15, 3, 0, 7); c.fill(); R(c, x - 1 + s, y - 15, 2, 1, '#fff8');
    if (lit && Math.floor(t * 3) % 2) text(c, 'BONG!', x, y - 36, '#f0c840', 'center', 6); return; }
  const x = Math.round(b.x), y = Math.round(b.y), s = lit ? Math.round(Math.sin(t * 10) * 1) : 0;
  R(c, x - 1, y - 24, 2, 4, '#5a3a22'); R(c, x - 8, y - 25, 16, 2, '#5a3a22');
  const col = b.rung ? '#6a6a7a' : '#f0c840', dk = b.rung ? '#44444e' : '#b08a20';
  R(c, x - 4 + s, y - 20, 8, 2, col); R(c, x - 5 + s, y - 18, 10, 6, col); R(c, x - 6 + s, y - 12, 12, 2, dk); R(c, x - 1 + s, y - 10, 2, 2, dk);
  if (lit && Math.floor(t * 3) % 2) text(c, 'RING!', x, y - 34, '#f0c840', 'center', 6);
}
// ---- controller UI: button glyphs drawn in code (plain shapes / letters, no logos), focus menus, connect toast
export function drawGlyph(c, brand, btn, x, y) { // centred at x,y; returns width used
  const G = GLYPHS[brand] || GLYPHS.generic, k = G[btn] || btn;
  if (btn === 'start' || btn === 'select') { c.font = 'bold 5px monospace'; const w = Math.ceil(c.measureText(k).width) + 6;
    R(c, x - w / 2, y - 4, w, 8, '#ddd'); R(c, x - w / 2 + 1, y - 3, w - 2, 6, '#222'); text(c, k, x, y - 3, '#fff', 'center', 5); return w; }
  c.fillStyle = '#ddd'; c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath();
  if (k === 'cross') { c.moveTo(x - 2, y - 2); c.lineTo(x + 2, y + 2); c.moveTo(x + 2, y - 2); c.lineTo(x - 2, y + 2); }
  else if (k === 'circle') c.arc(x, y, 2.2, 0, Math.PI * 2);
  else if (k === 'square') c.rect(x - 2, y - 2, 4, 4);
  else if (k === 'triangle') { c.moveTo(x, y - 2.5); c.lineTo(x + 2.5, y + 2); c.lineTo(x - 2.5, y + 2); c.closePath(); }
  else { text(c, k, x, y - 3.5, '#fff', 'center', 7); return 10; }
  c.stroke(); return 10;
}
const glyphW = (c, brand, btn) => { if (btn !== 'start' && btn !== 'select') return 10; c.font = 'bold 5px monospace'; return Math.ceil(c.measureText((GLYPHS[brand] || GLYPHS.generic)[btn]).width) + 6; };
export function padHint(c, brand, pairs, y) { // [[btn,label],...] centred row of glyph + label
  const parts = pairs.map(([b, l]) => { const gw = glyphW(c, brand, b); c.font = 'bold 6px monospace'; return { b, l, gw, w: gw + 3 + c.measureText(l).width }; });
  let x = Math.round(W / 2 - (parts.reduce((s, p) => s + p.w, 0) + (parts.length - 1) * 9) / 2);
  for (const p of parts) { drawGlyph(c, brand, p.b, x + p.gw / 2, y + 3); text(c, p.l, x + p.gw + 3, y, '#bbb', 'left', 6); x += p.w + 9; }
}
export function padMenu(c, items, sel, y) { // horizontal focus menu: focused item boxed + yellow
  c.font = 'bold 8px monospace'; const ws = items.map(s => c.measureText(s).width + 14), tot = ws.reduce((a, b) => a + b, 0) + (items.length - 1) * 8;
  let x = W / 2 - tot / 2;
  items.forEach((s, i) => { const f = i === sel; if (f) { R(c, x, y - 2, ws[i], 13, '#f0c840'); R(c, x + 1, y - 1, ws[i] - 2, 11, '#2a2410'); }
    text(c, (f ? '> ' : '') + s, x + ws[i] / 2, y, f ? '#f0c840' : '#aaa', 'center', 8); x += ws[i] + 8; });
}
// cosmetic overlays (collar / gear) on the rescuer: pure pixels, no gameplay effect. Shared Shiba is 18x22, hero art 12x16.
export function drawGear(c, lk, x, y, face = 1, shiba = false, back = false) {
  const top = y - (shiba ? 20 : 16), neck = y - (shiba ? 11 : 10);
  if (lk.gear?.id === 'gear-cape') R(c, x - face * (shiba ? 6 : 5) - 1, neck, 2, 8, lk.gear.color);
  if (lk.gear?.id === 'gear-hivis') { R(c, x - 3, neck + 1, 6, 3, lk.gear.color); R(c, x - 3, neck + 2, 6, 1, '#c0c0c0'); }
  if (lk.collar && !back) R(c, x - 3, neck, 6, 1, lk.collar.color);
  if (lk.gear?.id === 'gear-helmet') { R(c, x - 4, top, 8, 2, lk.gear.color); R(c, x - 5, top + 2, 10, 1, lk.gear.color); }
}
export function drawVan(c, x, y, col) { // rescue van skin (title screen garage)
  R(c, x, y - 14, 34, 12, col); R(c, x + 22, y - 20, 12, 7, col); R(c, x + 24, y - 18, 8, 4, '#bfe8ff');
  R(c, x + 4, y - 11, 14, 2, '#fff'); R(c, x + 10, y - 13, 2, 6, '#fff'); R(c, x + 6, y - 2, 6, 4, '#222'); R(c, x + 24, y - 2, 6, 4, '#222');
  R(c, x + 20, y - 22, 3, 2, Math.floor(Date.now() / 300) % 2 ? '#ff3a3a' : '#3a7aff');
}
export function drawTitle(c, t, lb, describeFn, fmt, lk = {}, touch = false, x = {}) {
  if (!frame(c, 'background', 0, W, H, 0, 0)) { R(c, 0, 0, W, H, '#0c0c1e');
  for (let i = 0; i < 40; i++) R(c, (i * 97) % W, (i * 53) % H, 1, 1, '#2a2a4a'); }
  if (x.amb) { drawBack(c, x.amb); drawGlow(c, x.amb); }
  const bob = Math.round(Math.sin(t * 3) * 2);
  text(c, 'INU', W / 2 + 2, 14 + bob, '#8a2838', 'center', 28); text(c, 'INU', W / 2, 12 + bob, '#f0c840', 'center', 28);
  text(c, 'RESCUE', W / 2 + 2, 42 + bob, '#8a2838', 'center', 24); text(c, 'RESCUE', W / 2, 40 + bob, '#e05a6a', 'center', 24);
  // vignette: cat + pup + inu
  R(c, 20, 104, 216, 5, '#7a4a22'); R(c, 20, 104, 216, 1, '#a8703a');
  drawCat(c, { x: 60, y: 104 }, Math.floor(t * 2) % 2, t, false);
  if (!frame(c, 'pup_sheet', Math.floor(t * 2) % 2, 9, 10, 110, 94)) drawSprite(c, SPR.pup, 110, 94);
  if (lk.shiba) lk.shiba.draw(c, 186, 104, { scale: 0.5, shadow: false, face: 'left', frame: Math.floor(t * 8) % 4 });
  else if (!frame(c, 'hero_sheet', HERO.run[Math.floor(t * 8) % 4], 12, 16, 180, 88, true)) drawSprite(c, SPR.inuWalk1, 180, 88, true);
  drawGear(c, lk, 186, 104, -1, !!lk.shiba);
  if (lk.van) drawVan(c, 200, 104, lk.van.color);
  if (lk.shiba) text(c, 'RESCUER: ' + String(lk.shiba.profile?.name || 'SHIBA').toUpperCase().slice(0, 12), W / 2, 70, '#7ae07a', 'center', 7);
  drawHazard(c, { kind: 'yarn', x: 140 + (t * 30) % 30, y: 104, r: 5, rot: t * 8 });
  // daily event (Sydney date): Bones bonus + look of the day
  const ev = x.event;
  if (ev) { R(c, 14, 112, W - 28, 20, '#000b'); R(c, 14, 112, W - 28, 1, '#f0c840');
    text(c, `TODAY: ${ev.name}`, W / 2, 114, '#f0c840', 'center', 7); text(c, ev.blurb.toUpperCase(), W / 2, 123, '#f0f0f8', 'center', 7); }
  else text(c, 'A grumpy cat stole the pup!', W / 2, 118, '#ddd', 'center', 7);
  // rotating board panel: this device's top rescuers + real activity (prize board today / recent local rescues) or 'BE THE FIRST TODAY'
  const panels = [];
  if (lb.length) panels.push({ id: 'local', title: 'TOP RESCUERS', rows: lb.slice(0, 5).map((e, i) => `${i + 1}. ${e.name} S${e.stage} H${String(e.height).padStart(3)} ${fmt(e.timeMs)}`) });
  for (const p of x.feed || []) panels.push(p);
  if (!panels.length) panels.push({ id: 'none', title: 'TOP RESCUERS', rows: [], empty: 'no runs yet' });
  const pi = x.feedPage != null && panels.findIndex(p => p.id === x.feedPage) >= 0 ? panels.findIndex(p => p.id === x.feedPage) : ((Math.floor(t / 6) % panels.length) + panels.length) % panels.length || 0, P = panels[pi] || panels[0];
  text(c, P.title, W / 2, 134, '#5ad0d8', 'center', 7);
  if (panels.length > 1) for (let i = 0; i < panels.length; i++) R(c, W / 2 - panels.length * 3 + i * 6, 142, 3, 1, i === pi ? '#5ad0d8' : '#444');
  if (!P.rows.length) text(c, P.empty || '', W / 2, 152, P.id === 'empty' ? '#7ae07a' : '#c8c8d4', 'center', 7);
  P.rows.slice(0, 5).forEach((r, i) => text(c, r, P.id === 'local' ? 34 : W / 2, 146 + i * 10, i ? '#ccc' : '#f0c840', P.id === 'local' ? 'left' : 'center', 7));
  if (x.pad) { padMenu(c, ['START', 'SETTINGS'], x.pad.i, 200); padHint(c, x.pad.brand, [['a', 'SELECT'], ['y', 'SETTINGS'], ['start', 'START']], 215); }
  else if (Math.floor(t * 2) % 2 === 0) text(c, 'PRESS ENTER / TAP START', W / 2, 202, '#fff', 'center');
  if (!x.pad) text(c, touch ? `TAP JUMP TO START  ${touch === 'joy' ? 'JOYSTICK' : 'ARROWS'} move  JUMP jump` : 'ARROWS/WASD move  SPACE jump  P pause', W / 2, 215, '#e8e8f0', 'center', 7);
  text(c, x.bones != null ? `an original Inu rescue   BONES ${x.bones}` : 'an original Inu platform rescue', W / 2, 227, x.bones != null ? '#d8d8e4' : '#b4b4c4', 'center', 7);
}

let lastAnim = null, stillFrames = 99; export let heroFrame = 0;

// ---- Phase 2 world map / stage select (layout + nav in worldmap.js, progress in progress.js). Pure pixels, original art.
const STAR_PX = ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '##...##'];
export function drawStar(c, x, y, on, s = 1) { for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (STAR_PX[j][i] === '#') R(c, x + i * s + s, y + j * s + s, s, s, '#000'); 
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (STAR_PX[j][i] === '#') R(c, x + i * s, y + j * s, s, s, on ? '#f0c840' : '#4a4a62'); }
function drawLock(c, x, y, col = '#c8c8d8') { R(c, x - 2, y - 4, 5, 1, col); R(c, x - 2, y - 4, 1, 4, col); R(c, x + 2, y - 4, 1, 4, col); R(c, x - 3, y, 7, 5, col); R(c, x, y + 1, 1, 2, '#333'); }
function mapIcon(c, st, x, y) {
  if (st === 0) { R(c, x - 1, y - 1, 3, 8, '#61432f'); c.fillStyle = '#285d37'; c.beginPath(); c.arc(x, y - 3, 6, 0, 7); c.fill(); R(c, x - 2, y - 6, 2, 1, '#75ad58'); R(c, x - 4, y - 2, 8, 4, '#91683f'); R(c, x - 5, y - 3, 10, 1, '#8e4935'); R(c, x - 1, y - 1, 2, 2, '#f5e5b9'); }
  else if (st === 1) { for (let k = 0; k < 4; k++) R(c, x - 2 - k * 2, y - 6 + k, 5 + k * 4, 1, '#8a7a90'); R(c, x - 7, y - 2, 14, 8, '#2a2238'); R(c, x - 5, y, 3, 3, '#f0c860'); R(c, x + 2, y, 3, 3, '#141020'); R(c, x + 3, y - 9, 2, 4, '#5a4a68'); }
  else if (st === 2) { R(c, x - 8, y - 4, 11, 8, '#e8e8f0'); R(c, x - 7, y - 1, 9, 2, '#e05a6a'); R(c, x + 3, y - 1, 5, 5, '#d0d0dc'); R(c, x + 4, y, 3, 2, '#8ad0f0'); R(c, x - 6, y + 4, 3, 3, '#111'); R(c, x + 3, y + 4, 3, 3, '#111'); }
  else if (st === 4) { R(c, x - 8, y + 1, 16, 3, '#b07a48'); R(c, x - 7, y + 4, 2, 4, '#4a2e1c'); R(c, x + 5, y + 4, 2, 4, '#4a2e1c'); R(c, x - 1, y - 8, 2, 9, '#5a3a22'); R(c, x + 1, y - 8, 6, 4, '#e05a6a'); }
  else if (st === 5) { for (const px of [-6, 0, 6]) { R(c, x + px - 2, y - 2 - px / 2, 4, 10 + px / 2, '#4a2e1c'); R(c, x + px - 2, y - 2 - px / 2, 4, 1, '#b07a48'); } R(c, x - 9, y + 6, 18, 2, '#5a9ad0'); }
  else if (st === 6) { R(c, x - 8, y, 16, 4, '#e8e8f0'); R(c, x - 6, y + 4, 12, 3, '#c84a3a'); R(c, x, y - 8, 1, 8, '#5a3a22'); R(c, x + 1, y - 8, 5, 3, '#f0c840'); R(c, x - 9, y + 7, 18, 1, '#a8dcf8'); }
  else if (st === 8) { for (const [lx, col] of [[-6, '#e04a3a'], [0, '#f0a040'], [6, '#f0d060']]) { R(c, lx + x - 2, y - 4 + Math.abs(lx) / 3, 5, 6, col); } R(c, x - 9, y - 6, 18, 1, '#5a4a3a'); R(c, x - 8, y + 4, 16, 3, '#c83a3a'); }
  else if (st === 9) { for (let k = 0; k < 4; k++) R(c, x - 8 + k * 4, y - 6, 4, 4, k % 2 ? '#f0e0c0' : '#3a8a5a'); R(c, x - 8, y - 2, 1, 9, '#5a3a22'); R(c, x + 7, y - 2, 1, 9, '#5a3a22'); R(c, x - 6, y + 3, 12, 3, '#a8703a'); }
  else if (st === 10) { R(c, x - 8, y, 8, 7, '#a8703a'); R(c, x, y, 8, 7, '#8a5a2e'); R(c, x - 4, y - 7, 8, 7, '#b88040'); R(c, x - 8, y + 3, 16, 1, '#5a3a22'); R(c, x - 4, y - 4, 8, 1, '#5a3a22'); }
  else if (st === 11) { R(c, x - 7, y - 4, 14, 10, '#8a8f9e'); R(c, x - 5, y - 13, 10, 9, '#3a1a5a'); R(c, x - 8, y - 5, 16, 2, '#3a1a5a'); R(c, x - 5, y - 7, 10, 1, '#f0c840'); R(c, x - 4, y - 2, 3, 2, '#f0c840'); R(c, x + 1, y - 2, 3, 3, '#8ad0f0'); R(c, x - 3, y + 3, 6, 1, '#201818'); }
  else if (st === 7) { R(c, x - 7, y - 4, 14, 10, '#8a8f9e'); R(c, x - 8, y - 8, 16, 4, '#1a2a5a'); R(c, x - 5, y - 10, 10, 2, '#1a2a5a'); R(c, x - 1, y - 9, 2, 2, '#f0c840'); R(c, x - 4, y - 2, 3, 2, '#f0c840'); R(c, x + 1, y - 2, 3, 2, '#f0c840'); R(c, x - 3, y + 3, 6, 1, '#201818'); }
  else { R(c, x - 6, y - 2, 12, 8, '#c86a3a'); R(c, x - 7, y - 4, 14, 3, '#8a3a2a'); R(c, x - 2, y + 1, 4, 5, '#2a1a10'); R(c, x - 9, y + 6, 18, 1, '#4ab04a'); }
}
const fmtS = ms => (ms / 1000 < 60 ? (ms / 1000).toFixed(1) + 'S' : Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0'));
export function drawMap(c, t, m) {
  const { prog, sel, worlds, par, labels, names } = m, world = m.world || 1, nodes = m.nodes.filter(n => (n.world || 1) === world);
  const lab = s => (s < 4 ? 'STAGE ' + (s + 1) : s === 7 || s === 11 ? 'BOSS' : (s < 8 ? 'BOARDWALK ' : 'MARKET ') + ((s % 4) + 1));
  // sky, moon, far rooftops, rolling hills (Inu Verse night palette)
  const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#141c3a'); gr.addColorStop(0.55, '#2a4a5e'); gr.addColorStop(1, '#1c3a2a'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 30; i++) R(c, (i * 97 + 13) % W, 30 + (i * 53) % 40, 1, 1, i % 4 ? '#ffffff55' : '#ffffffaa');
  c.fillStyle = '#f4ecc8'; c.beginPath(); c.arc(232, 42, 9, 0, 7); c.fill(); R(c, 228, 38, 3, 2, '#d8cfa8');
  for (let x = 0; x < W; x += 18) { const h = 10 + ((x * 7) % 13); R(c, x, 64 - h, 16, h + 4, '#1e2840'); if ((x / 18) % 2) R(c, x + 5, 58 - h + 8, 3, 3, '#f0c86088'); }
  if (world === 3) { // Night Market: dark plaza, rows of striped stall awnings, lantern strings overhead
    R(c, 0, 62, W, H - 62, '#241a34'); for (let i = 0; i < 50; i++) R(c, (i * 61) % W, 66 + (i * 37) % 140, 2, 1, '#3a2c4a');
    for (const [ry, off] of [[70, 0], [134, 14]]) for (let x = -off; x < W; x += 40) { R(c, x + 4, ry, 32, 10, '#1a1028'); for (let k = 0; k < 4; k++) R(c, x + 4 + k * 8, ry - 5, 8, 5, k % 2 ? '#f0e0c0' : ['#c83a3a', '#3a8a5a', '#3a5ac8'][((x + off) / 40 | 0) % 3]); R(c, x + 12, ry + 3, 4, 3, '#f0a04088'); }
    for (let x = 0; x < W; x += 4) R(c, x, 60 + Math.round(Math.sin(x / 36) * 4), 4, 1, '#5a4a3a');
    for (let x = 8; x < W; x += 24) { const yy = 61 + Math.round(Math.sin(x / 36) * 4), col = ['#e04a3a', '#f0a040', '#f0d060', '#e05a9a'][(x / 24 | 0) % 4]; R(c, x - 2, yy, 5, 5, col); c.fillStyle = col + '22'; c.beginPath(); c.arc(x, yy + 2, 7, 0, 7); c.fill(); }
  } else if (world === 2) { // Boardwalk: sea, a long pier running across, far big wheel
    R(c, 0, 62, W, H - 62, '#1e4a7a'); for (let i = 0; i < 40; i++) { const x = ((i * 61 + t * (i % 2 ? 6 : -5)) % W + W) % W, y = 66 + (i * 37) % 140; R(c, x, y, 5, 1, '#5a9ad0'); }
    c.strokeStyle = '#3a4a7a'; c.lineWidth = 1; c.beginPath(); c.arc(30, 44, 16, 0, 7); c.stroke(); R(c, 29, 44, 2, 18, '#3a4a7a');
    for (let x = 0; x < W; x += 6) { const y = 98 + Math.round(Math.sin(x / 40) * 16); R(c, x, y, 6, 6, '#b07a48'); R(c, x, y, 6, 1, '#e0b070'); if (x % 24 === 0) R(c, x + 2, y + 6, 2, 30, '#4a2e1c'); }
  } else {
  c.fillStyle = '#2a5a34'; c.beginPath(); c.arc(60, 150, 110, 0, 7); c.fill(); c.fillStyle = '#336a3c'; c.beginPath(); c.arc(200, 160, 120, 0, 7); c.fill();
  R(c, 0, 140, W, H - 140, '#2f6a3a');
  for (let i = 0; i < 40; i++) { const x = (i * 61) % W, y = 64 + (i * 37) % 130; R(c, x, y, 1, 2, '#4f9a52'); R(c, x + 2, y + 1, 1, 1, '#4f9a52'); } }
  // dirt path between the stage nodes (chunky 3px dots)
  for (let i = 0; i < nodes.length - 1; i++) { const a = nodes[i], b = nodes[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y), open = prog.unlocked > a.stage + 1;
    for (let d = NODE_R; d < L - NODE_R; d += 5) { const x = a.x + (b.x - a.x) * d / L, y = a.y + (b.y - a.y) * d / L; R(c, x - 1, y - 1, 3, 3, open ? '#c8a060' : '#5a5a4a'); R(c, x - 1, y + 2, 3, 1, '#00000055'); } }
  // HUD: title + star total
  R(c, 0, 0, W, 14, '#000a'); text(c, 'WORLD MAP', 3, 2, '#f0c840');
  const tot = prog.stars.reduce((n, s) => n + s.filter(Boolean).length, 0); drawStar(c, 196, 3, true); text(c, tot + '/' + prog.stars.length * 3, 253, 2, '#fff', 'right');
  // world tabs: 1 open, 2 + 3 locked placeholders (plan: Neighbourhood / Boardwalk / Night Market)
  worlds.forEach((w, i) => { const x = 3 + i * 84, on = w.open, cur = i === world - 1; R(c, x, 17, 82, 12, cur ? '#f0c840' : on ? '#8a7a40' : '#3a3a4a'); R(c, x + 1, 18, 80, 10, cur ? '#2a2410' : '#1a1a24');
    text(c, (i + 1) + ' ' + w.name, x + (on ? 41 : 46), 20, cur ? '#f0c840' : on ? '#c8b880' : '#6a6a7a', 'center', 6); if (!on) drawLock(c, x + 7, 22, '#6a6a7a'); });
  // stage nodes
  nodes.forEach(n => { const open = n.stage < prog.unlocked, f = sel === n.stage, pulse = f ? Math.round(Math.sin(t * 6) + 1) : 0;
    c.fillStyle = '#00000066'; c.beginPath(); c.ellipse(n.x, n.y + NODE_R - 2, NODE_R, 4, 0, 0, 7); c.fill();
    if (f) { c.fillStyle = '#f0c840'; c.beginPath(); c.arc(n.x, n.y, NODE_R + 2 + pulse, 0, 7); c.fill(); }
    c.fillStyle = open ? '#4a3122' : '#22222c'; c.beginPath(); c.arc(n.x, n.y, NODE_R, 0, 7); c.fill();
    c.fillStyle = open ? '#87552f' : '#3a3a48'; c.beginPath(); c.arc(n.x, n.y - 1, NODE_R - 2, 0, 7); c.fill();
    if (open) mapIcon(c, n.stage, n.x, n.y); else drawLock(c, n.x, n.y - 1, '#8a8a9a');
    R(c, n.x - 6, n.y + 9, 12, 8, f ? '#f0c840' : '#10142a'); text(c, n.stage === 7 || n.stage === 11 ? 'B' : String((n.stage % 4) + 1), n.x, n.y + 9, f ? '#10142a' : '#fff', 'center', 7);
    for (let k = 0; k < 3; k++) drawStar(c, n.x - 12 + k * 8, n.y + 19, prog.stars[n.stage][k]); });
  // rescuer stands on the focused node (or by the classic sign)
  const drawHero = () => { const hn = typeof sel === 'number' ? (nodes.find(n => n.stage === sel) || nodes[0]) : { x: CLASSIC_BTN.x + CLASSIC_BTN.w + 12, y: CLASSIC_BTN.y + 21 }, bob = Math.round(Math.abs(Math.sin(t * 5)) * 2);
  const hx = hn.x + (typeof sel === 'number' ? 10 : 0), hy = (typeof sel === 'number' ? hn.y - 8 : hn.y) - bob;
  if (m.look?.shiba) m.look.shiba.draw(c, hx, hy, { scale: 0.5, shadow: false, face: 'left', frame: Math.floor(t * 8) % 4 });
  else if (!frame(c, 'hero_sheet', HERO.idle, 12, 16, hx - 6, hy - 16, true)) drawSprite(c, SPR.inuWalk1, hx - 6, hy - 16, true);
  drawGear(c, m.look || {}, hx, hy, -1, !!m.look?.shiba); };
  if (typeof sel === 'number') drawHero();
  // info panel for the focused item
  R(c, 4, 145, W - 8, 52, '#000c'); R(c, 4, 145, W - 8, 1, '#f0c840');
  if (sel === 'classic') {
    text(c, 'CLASSIC RUN', 10, 149, '#f0c840', 'left', 8);
    text(c, 'THE ORIGINAL: WORLD 1, 4 STAGES, LOOPING HARDER', 10, 161, '#fff', 'left', 6);
    text(c, 'RANKED: LEADERBOARD, PRIZE BOARD + BONES', 10, 170, '#7ae07a', 'left', 6);
    text(c, 'STARS STILL COUNT WHEN YOU CLEAR A STAGE', 10, 179, '#c8c8d4', 'left', 6);
  } else {
    const s = sel, open = s < prog.unlocked;
    text(c, (s === 7 || s === 11 ? 'BOSS  ' : lab(s) + '  ') + names[s], 10, 149, open ? '#f0c840' : '#8a8a9a', 'left', 8);
    if (!open) { text(c, 'LOCKED: CLEAR ' + lab(s - 1) + ' TO OPEN IT', 10, 163, '#fff', 'left', 7); text(c, s >= 8 ? 'WORLD 3 OPENS WHEN ADMIRAL HISS IS BEATEN' : s >= 4 ? 'WORLD 2 OPENS WHEN WORLD 1 IS CLEARED' : 'A CLASSIC RUN THAT CLEARS IT ALSO OPENS IT', 10, 174, '#c8c8d4', 'left', 6); }
    else {
      for (let k = 0; k < 3; k++) { const x = 10 + k * 80; drawStar(c, x, 161, prog.stars[s][k]); text(c, k === 2 ? 'UNDER ' + Math.round(par[s] / 1000) + 'S' : labels[k], x + 10, 162, prog.stars[s][k] ? '#f0c840' : '#c8c8d4', 'left', 6); }
      text(c, prog.best[s] ? 'BEST ' + fmtS(prog.best[s]) : 'NOT CLEARED YET', 10, 174, '#fff', 'left', 6);
      text(c, 'STAGE PLAY: PRACTICE + STARS, NOT RANKED', 10, 184, '#8ad0f0', 'left', 6);
    }
  }
  // buttons
  const cf = sel === 'classic', B = CLASSIC_BTN; R(c, B.x, B.y, B.w, B.h, cf ? '#f0c840' : '#8a2838'); R(c, B.x + 1, B.y + 1, B.w - 2, B.h - 2, cf ? '#e05a6a' : '#4a1a24');
  text(c, (cf ? '> ' : '') + 'CLASSIC RUN', B.x + B.w / 2, B.y + 7, '#fff', 'center', 8);
  const K = BACK_BTN; R(c, K.x, K.y, K.w, K.h, '#5a5a6a'); R(c, K.x + 1, K.y + 1, K.w - 2, K.h - 2, '#22222c'); text(c, '< TITLE', K.x + K.w / 2, K.y + 7, '#ddd', 'center', 7);
  if (sel === 'classic') drawHero();
  if (m.pad) padHint(c, m.pad.brand, [['a', 'GO'], ['b', 'BACK'], ['y', 'SETTINGS']], 229);
  else text(c, m.ctl === 'kb' ? 'ARROWS PICK  ENTER GO  ESC BACK  OR CLICK' : (m.ctl === 'joy' ? 'STICK' : 'ARROWS') + ' PICK  JUMP GO  OR TAP A STAGE', W / 2, 229, '#e8e8f0', 'center', 6);
  // result / hint banner (stage clear, out of lives, locked)
  const bn = m.banner; if (bn && t - bn.t < (bn.kind === 'locked' ? 1.8 : 4.5)) {
    R(c, 28, 36, W - 56, bn.kind === 'clear' ? 40 : 24, '#f0c840'); R(c, 29, 37, W - 58, (bn.kind === 'clear' ? 40 : 24) - 2, '#10142af2');
    if (bn.kind === 'clear') { text(c, bn.stage === 7 ? 'ADMIRAL HISS SOAKED!' : bn.stage === 11 ? 'BARON SNATCHPAW RATTLED!' : lab(bn.stage) + ' CLEAR!', W / 2, 40, '#7ae07a', 'center', 8);
      for (let k = 0; k < 3; k++) { const x = W / 2 - 34 + k * 26; drawStar(c, x, 52, bn.got[k]); if (bn.fresh[k]) text(c, 'NEW', x + 3, 61, '#f8a0c0', 'center', 5); }
      text(c, bn.unlockedStage != null ? (bn.unlockedStage === 4 ? 'WORLD 2: BOARDWALK OPEN!' : bn.unlockedStage === 8 ? 'WORLD 3: NIGHT MARKET OPEN!' : lab(bn.unlockedStage) + ' OPEN!') : bn.stage === 7 ? 'WORLD 2 COMPLETE!' : bn.stage === 11 ? 'NIGHT MARKET COMPLETE!' : bn.newBest ? 'NEW BEST TIME' : '', W / 2, 66, '#f0c840', 'center', 6); }
    else if (bn.kind === 'out') { text(c, 'OUT OF LIVES', W / 2, 40, '#e05a6a', 'center', 8); text(c, 'PICK A STAGE TO TRY AGAIN', W / 2, 50, '#fff', 'center', 6); }
    else { text(c, lab(bn.stage) + ' IS LOCKED', W / 2, 40, '#f0c840', 'center', 8); text(c, 'CLEAR ' + lab(bn.stage - 1) + ' FIRST', W / 2, 50, '#fff', 'center', 6); }
  }
}
