import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FACES = 'URFDLB';
const fidx = (face, n) => 9 * FACES.indexOf(face) + n - 1;
const CORNER_FACELET = [
  [fidx('U', 9), fidx('R', 1), fidx('F', 3)], [fidx('U', 7), fidx('F', 1), fidx('L', 3)],
  [fidx('U', 1), fidx('L', 1), fidx('B', 3)], [fidx('U', 3), fidx('B', 1), fidx('R', 3)],
  [fidx('D', 3), fidx('F', 9), fidx('R', 7)], [fidx('D', 1), fidx('L', 9), fidx('F', 7)],
  [fidx('D', 7), fidx('B', 9), fidx('L', 7)], [fidx('D', 9), fidx('R', 9), fidx('B', 7)],
];
const EDGE_FACELET = [
  [fidx('U', 6), fidx('R', 2)], [fidx('U', 8), fidx('F', 2)], [fidx('U', 4), fidx('L', 2)], [fidx('U', 2), fidx('B', 2)],
  [fidx('D', 6), fidx('R', 8)], [fidx('D', 2), fidx('F', 8)], [fidx('D', 4), fidx('L', 8)], [fidx('D', 8), fidx('B', 8)],
  [fidx('F', 6), fidx('R', 4)], [fidx('F', 4), fidx('L', 6)], [fidx('B', 6), fidx('L', 4)], [fidx('B', 4), fidx('R', 6)],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const BASIC = [
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];

function parseFacelets(s) {
  if (!/^[URFDLB]{54}$/.test(s)) return null;
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  const seenC = new Set();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const c0 = s[CORNER_FACELET[i][ori]];
    const c1 = s[CORNER_FACELET[i][(ori + 1) % 3]];
    const c2 = s[CORNER_FACELET[i][(ori + 2) % 3]];
    const j = CORNER_COLOR.findIndex((cc) => cc[0] === c0 && cc[1] === c1 && cc[2] === c2);
    if (j < 0 || seenC.has(j)) return null;
    seenC.add(j);
    cp[i] = j; co[i] = ori;
  }
  const seenE = new Set();
  for (let i = 0; i < 12; i++) {
    const a = s[EDGE_FACELET[i][0]], b = s[EDGE_FACELET[i][1]];
    let j = EDGE_COLOR.findIndex((ec) => ec[0] === a && ec[1] === b);
    let o = 0;
    if (j < 0) { j = EDGE_COLOR.findIndex((ec) => ec[0] === b && ec[1] === a); o = 1; }
    if (j < 0 || seenE.has(j)) return null;
    seenE.add(j);
    ep[i] = j; eo[i] = o;
  }
  return { cp, co, ep, eo };
}

function applyBasicToState(st, face) {
  const m = BASIC[face];
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let to = 0; to < 8; to++) { const fr = m.cp[to]; cp[to] = st.cp[fr]; co[to] = (st.co[fr] + m.co[to]) % 3; }
  for (let to = 0; to < 12; to++) { const fr = m.ep[to]; ep[to] = st.ep[fr]; eo[to] = (st.eo[fr] + m.eo[to]) % 2; }
  st.cp = cp; st.co = co; st.ep = ep; st.eo = eo;
}
function applyMoveToState(st, mv) {
  const face = (mv / 3) | 0, pw = mv % 3;
  for (let k = 0; k <= pw; k++) applyBasicToState(st, face);
}
function cloneState(st) { return { cp: st.cp.slice(), co: st.co.slice(), ep: st.ep.slice(), eo: st.eo.slice() }; }
function isSolvedState(st) {
  for (let i = 0; i < 8; i++) if (st.cp[i] !== i || st.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (st.ep[i] !== i || st.eo[i] !== 0) return false;
  return true;
}

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
const BINOM = [];
for (let n = 0; n <= 12; n++) { BINOM.push(new Array(13).fill(0)); BINOM[n][0] = 1; for (let k = 1; k <= n; k++) BINOM[n][k] = (n === 0 ? 0 : (BINOM[n - 1][k - 1] || 0) + (BINOM[n - 1][k] || 0)); }
BINOM[0][0] = 1;
for (let n = 1; n <= 12; n++) { BINOM[n][0] = 1; BINOM[n][n] = 1; for (let k = 1; k < n; k++) BINOM[n][k] = BINOM[n - 1][k - 1] + BINOM[n - 1][k]; }

function getTwist(co) { let t = 0; for (let i = 0; i < 7; i++) t = t * 3 + co[i]; return t; }
function setTwist(t, co) { let sum = 0; for (let i = 6; i >= 0; i--) { co[i] = t % 3; sum += co[i]; t = (t / 3) | 0; } co[7] = (3 - (sum % 3)) % 3; }
function getFlip(eo) { let f = 0; for (let i = 0; i < 11; i++) f = f * 2 + eo[i]; return f; }
function setFlip(fl, eo) { let sum = 0; for (let i = 10; i >= 0; i--) { eo[i] = fl % 2; sum += eo[i]; fl = (fl / 2) | 0; } eo[11] = sum % 2; }
function getSlice(ep) {
  const p = [];
  for (let i = 0; i < 12; i++) if (ep[i] >= 8) p.push(i);
  return BINOM[p[0]][1] + BINOM[p[1]][2] + BINOM[p[2]][3] + BINOM[p[3]][4];
}
function setSlice(coord, ep) {
  const pos = [0, 0, 0, 0];
  let c = coord;
  for (let k = 4; k >= 1; k--) { let p = 11; while (BINOM[p][k] > c) p--; pos[k - 1] = p; c -= BINOM[p][k]; }
  const isSlicePos = new Array(12).fill(false);
  for (const p of pos) isSlicePos[p] = true;
  let si = 8, ui = 0;
  for (let i = 0; i < 12; i++) { if (isSlicePos[i]) ep[i] = si++; else ep[i] = ui++; }
}
function permIndex(arr, n) {
  let idx = 0;
  for (let i = 0; i < n; i++) { let cnt = 0; for (let j = i + 1; j < n; j++) if (arr[j] < arr[i]) cnt++; idx = idx * (n - i) + cnt; }
  return idx;
}
function permFromIndex(idx, n, out) {
  const digits = new Array(n);
  for (let i = 0; i < n; i++) { const f = FACT[n - 1 - i]; digits[i] = (idx / f) | 0; idx -= digits[i] * f; }
  const rem = [];
  for (let i = 0; i < n; i++) rem.push(i);
  for (let i = 0; i < n; i++) { out[i] = rem[digits[i]]; rem.splice(digits[i], 1); }
}
function getCornerPerm(cp) { return permIndex(cp, 8); }
function getUDEdgePerm(ep) { return permIndex(ep.slice(0, 8), 8); }
function getSlicePerm(ep) { return permIndex([ep[8] - 8, ep[9] - 8, ep[10] - 8, ep[11] - 8], 4); }

const PHASE2_MOVES = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16];
const IS_PHASE2 = new Array(18).fill(false);
for (const m of PHASE2_MOVES) IS_PHASE2[m] = true;

const twistMove = new Int16Array(2187 * 18);
const flipMove = new Int16Array(2048 * 18);
const sliceMove = new Int16Array(495 * 18);
const cornerMove = new Int32Array(40320 * 18);
const udMove = new Int32Array(40320 * 18);
const slicePermMove = new Int16Array(24 * 18);

function buildMoveTables() {
  const co = new Array(8), eo = new Array(12), ep = new Array(12), cp = new Array(8);
  const co2 = new Array(8), eo2 = new Array(12), ep2 = new Array(12), cp2 = new Array(8);
  for (let tw = 0; tw < 2187; tw++) {
    setTwist(tw, co);
    for (let mv = 0; mv < 18; mv++) {
      let cur = co.slice();
      const face = (mv / 3) | 0, pw = mv % 3, b = BASIC[face];
      for (let k = 0; k <= pw; k++) { for (let to = 0; to < 8; to++) co2[to] = (cur[b.cp[to]] + b.co[to]) % 3; cur = co2.slice(); }
      twistMove[tw * 18 + mv] = getTwist(cur);
    }
  }
  for (let fl = 0; fl < 2048; fl++) {
    setFlip(fl, eo);
    for (let mv = 0; mv < 18; mv++) {
      let cur = eo.slice();
      const face = (mv / 3) | 0, pw = mv % 3, b = BASIC[face];
      for (let k = 0; k <= pw; k++) { for (let to = 0; to < 12; to++) eo2[to] = (cur[b.ep[to]] + b.eo[to]) % 2; cur = eo2.slice(); }
      flipMove[fl * 18 + mv] = getFlip(cur);
    }
  }
  for (let sl = 0; sl < 495; sl++) {
    setSlice(sl, ep);
    for (let mv = 0; mv < 18; mv++) {
      let cur = ep.slice();
      const face = (mv / 3) | 0, pw = mv % 3, b = BASIC[face];
      for (let k = 0; k <= pw; k++) { for (let to = 0; to < 12; to++) ep2[to] = cur[b.ep[to]]; cur = ep2.slice(); }
      sliceMove[sl * 18 + mv] = getSlice(cur);
    }
  }
  for (let c = 0; c < 40320; c++) {
    permFromIndex(c, 8, cp);
    for (let mv = 0; mv < 18; mv++) {
      let cur = cp.slice();
      const face = (mv / 3) | 0, pw = mv % 3, b = BASIC[face];
      for (let k = 0; k <= pw; k++) { for (let to = 0; to < 8; to++) cp2[to] = cur[b.cp[to]]; cur = cp2.slice(); }
      cornerMove[c * 18 + mv] = getCornerPerm(cur);
    }
  }
  for (let u = 0; u < 40320; u++) {
    permFromIndex(u, 8, cp);
    for (let i = 0; i < 8; i++) ep[i] = cp[i];
    ep[8] = 8; ep[9] = 9; ep[10] = 10; ep[11] = 11;
    for (const mv of PHASE2_MOVES) {
      let cur = ep.slice();
      const face = (mv / 3) | 0, pw = mv % 3, b = BASIC[face];
      for (let k = 0; k <= pw; k++) { for (let to = 0; to < 12; to++) ep2[to] = cur[b.ep[to]]; cur = ep2.slice(); }
      udMove[u * 18 + mv] = getUDEdgePerm(cur);
    }
  }
  for (let s = 0; s < 24; s++) {
    permFromIndex(s, 4, cp);
    for (let i = 0; i < 8; i++) ep[i] = i;
    for (let i = 0; i < 4; i++) ep[8 + i] = cp[i] + 8;
    for (const mv of PHASE2_MOVES) {
      let cur = ep.slice();
      const face = (mv / 3) | 0, pw = mv % 3, b = BASIC[face];
      for (let k = 0; k <= pw; k++) { for (let to = 0; to < 12; to++) ep2[to] = cur[b.ep[to]]; cur = ep2.slice(); }
      slicePermMove[s * 18 + mv] = getSlicePerm(cur);
    }
  }
}

const pruneTS = new Uint8Array(2187 * 495);
const pruneFS = new Uint8Array(2048 * 495);
const pruneCS = new Uint8Array(40320 * 24);
const pruneUS = new Uint8Array(40320 * 24);

function buildPruning() {
  pruneTS.fill(255);
  {
    const q = new Int32Array(2187 * 495);
    let head = 0, tail = 0;
    pruneTS[494] = 0; q[tail++] = 494;
    while (head < tail) {
      const idx = q[head++];
      const tw = (idx / 495) | 0, sl = idx % 495, d = pruneTS[idx] + 1;
      const twBase = tw * 18, slBase = sl * 18;
      for (let mv = 0; mv < 18; mv++) {
        const nidx = twistMove[twBase + mv] * 495 + sliceMove[slBase + mv];
        if (pruneTS[nidx] === 255) { pruneTS[nidx] = d; q[tail++] = nidx; }
      }
    }
  }
  pruneFS.fill(255);
  {
    const q = new Int32Array(2048 * 495);
    let head = 0, tail = 0;
    pruneFS[494] = 0; q[tail++] = 494;
    while (head < tail) {
      const idx = q[head++];
      const fl = (idx / 495) | 0, sl = idx % 495, d = pruneFS[idx] + 1;
      const flBase = fl * 18, slBase = sl * 18;
      for (let mv = 0; mv < 18; mv++) {
        const nidx = flipMove[flBase + mv] * 495 + sliceMove[slBase + mv];
        if (pruneFS[nidx] === 255) { pruneFS[nidx] = d; q[tail++] = nidx; }
      }
    }
  }
  pruneCS.fill(255);
  {
    const q = new Int32Array(40320 * 24);
    let head = 0, tail = 0;
    pruneCS[0] = 0; q[tail++] = 0;
    while (head < tail) {
      const idx = q[head++];
      const cp = (idx / 24) | 0, sp = idx % 24, d = pruneCS[idx] + 1;
      const cpBase = cp * 18, spBase = sp * 18;
      for (let i = 0; i < PHASE2_MOVES.length; i++) {
        const mv = PHASE2_MOVES[i];
        const nidx = cornerMove[cpBase + mv] * 24 + slicePermMove[spBase + mv];
        if (pruneCS[nidx] === 255) { pruneCS[nidx] = d; q[tail++] = nidx; }
      }
    }
  }
  pruneUS.fill(255);
  {
    const q = new Int32Array(40320 * 24);
    let head = 0, tail = 0;
    pruneUS[0] = 0; q[tail++] = 0;
    while (head < tail) {
      const idx = q[head++];
      const up = (idx / 24) | 0, sp = idx % 24, d = pruneUS[idx] + 1;
      const upBase = up * 18, spBase = sp * 18;
      for (let i = 0; i < PHASE2_MOVES.length; i++) {
        const mv = PHASE2_MOVES[i];
        const nidx = udMove[upBase + mv] * 24 + slicePermMove[spBase + mv];
        if (pruneUS[nidx] === 255) { pruneUS[nidx] = d; q[tail++] = nidx; }
      }
    }
  }
}

function h1(tw, fl, sl) {
  const a = pruneTS[tw * 495 + sl], b = pruneFS[fl * 495 + sl];
  return a > b ? a : b;
}
function h2(cp, up, sp) {
  const a = pruneCS[cp * 24 + sp], b = pruneUS[up * 24 + sp];
  return a > b ? a : b;
}
function moveAllowed(face, prevFace) {
  if (prevFace < 0) return true;
  if (face === prevFace) return false;
  if ((face % 3) === (prevFace % 3)) return face > prevFace;
  return true;
}

const p1Path = new Int8Array(32);
const p2Path = new Int8Array(32);
let p1FoundDepth = 0;
let p2FoundDepth = 0;
let nodeCount = 0;
let nodeCap = 0;
let nodeAborted = false;
let weightedNodes = 0;
const GLOBAL_WEIGHTED_LIMIT = 340000000;

function dfs1First(tw, fl, sl, rem, prevFace, depth) {
  if (nodeAborted) return false;
  nodeCount++;
  if (nodeCount > nodeCap) { nodeAborted = true; return false; }
  if (tw === 0 && fl === 0 && sl === 494) { p1FoundDepth = depth; return true; }
  if (rem === 0) return false;
  if (h1(tw, fl, sl) > rem) return false;
  const twBase = tw * 18, flBase = fl * 18, slBase = sl * 18;
  for (let mv = 0; mv < 18; mv++) {
    const face = (mv / 3) | 0;
    if (!moveAllowed(face, prevFace)) continue;
    p1Path[depth] = mv;
    if (dfs1First(twistMove[twBase + mv], flipMove[flBase + mv], sliceMove[slBase + mv], rem - 1, face, depth + 1)) return true;
    if (nodeAborted) return false;
  }
  return false;
}

const ordMv = [];
const ordCp = [];
const ordUp = [];
const ordSp = [];
const ordH = [];
for (let i = 0; i < 32; i++) { ordMv.push(new Int8Array(10)); ordCp.push(new Int32Array(10)); ordUp.push(new Int32Array(10)); ordSp.push(new Int8Array(10)); ordH.push(new Int8Array(10)); }

function dfs2(cp, up, sp, rem, prevFace, depth) {
  if (nodeAborted) return false;
  nodeCount++;
  if (nodeCount > nodeCap) { nodeAborted = true; return false; }
  if (cp === 0 && up === 0 && sp === 0) { p2FoundDepth = depth; return true; }
  if (rem === 0) return false;
  if (h2(cp, up, sp) > rem) return false;
  const cpBase = cp * 18, upBase = up * 18, spBase = sp * 18;
  const mvArr = ordMv[depth], cpArr = ordCp[depth], upArr = ordUp[depth], spArr = ordSp[depth], hArr = ordH[depth];
  let cnt = 0;
  for (let i = 0; i < PHASE2_MOVES.length; i++) {
    const mv = PHASE2_MOVES[i];
    const face = (mv / 3) | 0;
    if (!moveAllowed(face, prevFace)) continue;
    const ncp = cornerMove[cpBase + mv], nup = udMove[upBase + mv], nsp = slicePermMove[spBase + mv];
    const hh = h2(ncp, nup, nsp);
    if (hh > rem - 1) continue;
    mvArr[cnt] = mv; cpArr[cnt] = ncp; upArr[cnt] = nup; spArr[cnt] = nsp; hArr[cnt] = hh; cnt++;
  }
  for (let i = 1; i < cnt; i++) {
    const mv = mvArr[i], ncp = cpArr[i], nup = upArr[i], nsp = spArr[i], hh = hArr[i];
    let j = i - 1;
    while (j >= 0 && (hArr[j] > hh || (hArr[j] === hh && mvArr[j] > mv))) {
      mvArr[j + 1] = mvArr[j]; cpArr[j + 1] = cpArr[j]; upArr[j + 1] = upArr[j]; spArr[j + 1] = spArr[j]; hArr[j + 1] = hArr[j]; j--;
    }
    mvArr[j + 1] = mv; cpArr[j + 1] = ncp; upArr[j + 1] = nup; spArr[j + 1] = nsp; hArr[j + 1] = hh;
  }
  for (let i = 0; i < cnt; i++) {
    p2Path[depth] = mvArr[i];
    if (dfs2(cpArr[i], upArr[i], spArr[i], rem - 1, (mvArr[i] / 3) | 0, depth + 1)) return true;
    if (nodeAborted) return false;
  }
  return false;
}

function solvePhase2(cp, up, sp, maxDepth, cap) {
  const lb = h2(cp, up, sp);
  nodeCount = 0; nodeCap = cap; nodeAborted = false;
  for (let d = lb; d <= maxDepth; d++) {
    if (dfs2(cp, up, sp, d, -1, 0)) {
      const out = [];
      for (let i = 0; i < p2FoundDepth; i++) out.push(p2Path[i]);
      return out;
    }
    if (nodeAborted) return null;
  }
  return null;
}

function findPhase2Within(cp, up, sp, limit, cap) {
  nodeCount = 0; nodeCap = cap; nodeAborted = false;
  if (dfs2(cp, up, sp, limit, -1, 0)) {
    const out = [];
    for (let i = 0; i < p2FoundDepth; i++) out.push(p2Path[i]);
    return out;
  }
  return null;
}

function solvePhase2Tighten(cp, up, sp, capPerIter) {
  const lb = h2(cp, up, sp);
  let best = null;
  let limit = 18;
  for (let iter = 0; iter < 5; iter++) {
    if (limit < lb) break;
    const p2 = findPhase2Within(cp, up, sp, limit, capPerIter);
    if (p2 === null) break;
    best = p2;
    limit = p2.length - 1;
  }
  return best;
}

const P2_MITM_DEPTH = 7;
const p2Map = new Map();
function invMoveNum(mv) {
  const face = (mv / 3) | 0, pw = mv % 3;
  return face * 3 + (pw === 1 ? 1 : 2 - pw);
}
function buildP2Mitm() {
  p2Map.set(0, 0);
  const qCp = [0], qUp = [0], qSp = [0], qKey = [0], qDist = [0];
  let head = 0;
  while (head < qKey.length) {
    const cp = qCp[head], up = qUp[head], sp = qSp[head], key = qKey[head], dist = qDist[head];
    head++;
    if (dist >= P2_MITM_DEPTH) continue;
    const cpBase = cp * 18, upBase = up * 18, spBase = sp * 18;
    for (let i = 0; i < PHASE2_MOVES.length; i++) {
      const mv = PHASE2_MOVES[i];
      const ncp = cornerMove[cpBase + mv], nup = udMove[upBase + mv], nsp = slicePermMove[spBase + mv];
      const nkey = (ncp * 40320 + nup) * 24 + nsp;
      if (!p2Map.has(nkey)) {
        p2Map.set(nkey, key * 512 + invMoveNum(mv) * 16 + (dist + 1));
        qCp.push(ncp); qUp.push(nup); qSp.push(nsp); qKey.push(nkey); qDist.push(dist + 1);
      }
    }
  }
}
function p2MitmMoves(key) {
  const moves = [];
  while (key !== 0) {
    const v = p2Map.get(key);
    const pm = Math.floor((v % 512) / 16);
    moves.push(pm);
    key = Math.floor(v / 512);
  }
  return moves;
}
let mitmFoundMoves = null;
function dfs2Mitm(cp, up, sp, remTotal, prevFace, depth) {
  if (nodeAborted) return false;
  nodeCount++;
  if (nodeCount > nodeCap) { nodeAborted = true; return false; }
  const key = (cp * 40320 + up) * 24 + sp;
  const v = p2Map.get(key);
  if (v !== undefined) {
    const d = v % 16;
    if (d <= remTotal) {
      mitmFoundMoves = [];
      for (let i = 0; i < depth; i++) mitmFoundMoves.push(p2Path[i]);
      const tail = p2MitmMoves(key);
      for (const m of tail) mitmFoundMoves.push(m);
      return true;
    }
    return false;
  }
  if (remTotal <= P2_MITM_DEPTH) return false;
  if (h2(cp, up, sp) > remTotal) return false;
  const cpBase = cp * 18, upBase = up * 18, spBase = sp * 18;
  const mvArr = ordMv[depth], cpArr = ordCp[depth], upArr = ordUp[depth], spArr = ordSp[depth], hArr = ordH[depth];
  let cnt = 0;
  for (let i = 0; i < PHASE2_MOVES.length; i++) {
    const mv = PHASE2_MOVES[i];
    const face = (mv / 3) | 0;
    if (!moveAllowed(face, prevFace)) continue;
    const ncp = cornerMove[cpBase + mv], nup = udMove[upBase + mv], nsp = slicePermMove[spBase + mv];
    const hh = h2(ncp, nup, nsp);
    if (hh > remTotal - 1) continue;
    mvArr[cnt] = mv; cpArr[cnt] = ncp; upArr[cnt] = nup; spArr[cnt] = nsp; hArr[cnt] = hh; cnt++;
  }
  for (let i = 1; i < cnt; i++) {
    const mv = mvArr[i], ncp = cpArr[i], nup = upArr[i], nsp = spArr[i], hh = hArr[i];
    let j = i - 1;
    while (j >= 0 && (hArr[j] > hh || (hArr[j] === hh && mvArr[j] > mv))) {
      mvArr[j + 1] = mvArr[j]; cpArr[j + 1] = cpArr[j]; upArr[j + 1] = upArr[j]; spArr[j + 1] = spArr[j]; hArr[j + 1] = hArr[j]; j--;
    }
    mvArr[j + 1] = mv; cpArr[j + 1] = ncp; upArr[j + 1] = nup; spArr[j + 1] = nsp; hArr[j + 1] = hh;
  }
  for (let i = 0; i < cnt; i++) {
    p2Path[depth] = mvArr[i];
    if (dfs2Mitm(cpArr[i], upArr[i], spArr[i], remTotal - 1, (mvArr[i] / 3) | 0, depth + 1)) return true;
    if (nodeAborted) return false;
  }
  return false;
}
function solvePhase2Mitm(cp, up, sp, maxDepth, cap) {
  const lb = h2(cp, up, sp);
  nodeCount = 0; nodeCap = cap; nodeAborted = false;
  for (let limit = lb; limit <= maxDepth; limit++) {
    mitmFoundMoves = null;
    if (dfs2Mitm(cp, up, sp, limit, -1, 0)) return mitmFoundMoves;
    if (nodeAborted) return null;
  }
  return null;
}

let enumCandidates = [];
let enumBest = 0;
let enumD1 = 0;
let enumState = null;

function dfs1Enum(tw, fl, sl, rem, prevFace, depth) {
  if (nodeAborted) return;
  nodeCount++;
  if (nodeCount > nodeCap) { nodeAborted = true; return; }
  if (tw === 0 && fl === 0 && sl === 494) {
    if (rem === 0) {
      const st2 = cloneState(enumState);
      for (let i = 0; i < depth; i++) applyMoveToState(st2, p1Path[i]);
      const cp = getCornerPerm(st2.cp), up = getUDEdgePerm(st2.ep), sp = getSlicePerm(st2.ep);
      const lb2a = pruneCS[cp * 24 + sp], lb2b = pruneUS[up * 24 + sp];
      const lb2 = lb2a > lb2b ? lb2a : lb2b;
      if (enumD1 + lb2 <= enumBest + 1) {
        const moves = [];
        for (let i = 0; i < depth; i++) moves.push(p1Path[i]);
        enumCandidates.push({ moves, cp, up, sp, lb2, lb2sum: lb2a + lb2b });
      }
    }
    return;
  }
  if (rem === 0) return;
  if (h1(tw, fl, sl) > rem) return;
  const twBase = tw * 18, flBase = fl * 18, slBase = sl * 18;
  for (let mv = 0; mv < 18; mv++) {
    const face = (mv / 3) | 0;
    if (!moveAllowed(face, prevFace)) continue;
    p1Path[depth] = mv;
    dfs1Enum(twistMove[twBase + mv], flipMove[flBase + mv], sliceMove[slBase + mv], rem - 1, face, depth + 1);
    if (nodeAborted) return;
  }
}

const enumOrdMv = [], enumOrdTw = [], enumOrdFl = [], enumOrdSl = [], enumOrdCp = [], enumOrdH = [];
for (let i = 0; i < 32; i++) {
  enumOrdMv.push(new Int8Array(18)); enumOrdTw.push(new Int16Array(18)); enumOrdFl.push(new Int16Array(18));
  enumOrdSl.push(new Int16Array(18)); enumOrdCp.push(new Int32Array(18)); enumOrdH.push(new Int8Array(18));
}
function dfs1EnumOrd(tw, fl, sl, cp, rem, prevFace, depth) {
  if (nodeAborted) return;
  nodeCount++;
  if (nodeCount > nodeCap) { nodeAborted = true; return; }
  if (tw === 0 && fl === 0 && sl === 494) {
    if (rem === 0) {
      const st2 = cloneState(enumState);
      for (let i = 0; i < depth; i++) applyMoveToState(st2, p1Path[i]);
      const c2 = getCornerPerm(st2.cp), up = getUDEdgePerm(st2.ep), sp = getSlicePerm(st2.ep);
      const lb2a = pruneCS[c2 * 24 + sp], lb2b = pruneUS[up * 24 + sp];
      const lb2 = lb2a > lb2b ? lb2a : lb2b;
      if (enumD1 + lb2 <= enumBest + 1) {
        const moves = [];
        for (let i = 0; i < depth; i++) moves.push(p1Path[i]);
        enumCandidates.push({ moves, cp: c2, up, sp, lb2, lb2sum: lb2a + lb2b });
      }
    }
    return;
  }
  if (rem === 0) return;
  if (h1(tw, fl, sl) > rem) return;
  if (depth + cornerDist[cp] > enumBest + 1) return;
  const twBase = tw * 18, flBase = fl * 18, slBase = sl * 18, cpBase = cp * 18;
  const mvArr = enumOrdMv[depth], twArr = enumOrdTw[depth], flArr = enumOrdFl[depth], slArr = enumOrdSl[depth], cpArr = enumOrdCp[depth], hArr = enumOrdH[depth];
  let cnt = 0;
  for (let mv = 0; mv < 18; mv++) {
    const face = (mv / 3) | 0;
    if (!moveAllowed(face, prevFace)) continue;
    const ntw = twistMove[twBase + mv], nfl = flipMove[flBase + mv], nsl = sliceMove[slBase + mv], ncp = cornerMove[cpBase + mv];
    const hh = h1(ntw, nfl, nsl);
    if (hh > rem - 1) continue;
    if (depth + 1 + cornerDist[ncp] > enumBest + 1) continue;
    mvArr[cnt] = mv; twArr[cnt] = ntw; flArr[cnt] = nfl; slArr[cnt] = nsl; cpArr[cnt] = ncp; hArr[cnt] = hh; cnt++;
  }
  for (let i = 1; i < cnt; i++) {
    const mv = mvArr[i], ntw = twArr[i], nfl = flArr[i], nsl = slArr[i], ncp = cpArr[i], hh = hArr[i];
    let j = i - 1;
    while (j >= 0 && (hArr[j] > hh || (hArr[j] === hh && mvArr[j] > mv))) {
      mvArr[j + 1] = mvArr[j]; twArr[j + 1] = twArr[j]; flArr[j + 1] = flArr[j]; slArr[j + 1] = slArr[j]; cpArr[j + 1] = cpArr[j]; hArr[j + 1] = hArr[j]; j--;
    }
    mvArr[j + 1] = mv; twArr[j + 1] = ntw; flArr[j + 1] = nfl; slArr[j + 1] = nsl; cpArr[j + 1] = ncp; hArr[j + 1] = hh;
  }
  for (let i = 0; i < cnt; i++) {
    p1Path[depth] = mvArr[i];
    dfs1EnumOrd(twArr[i], flArr[i], slArr[i], cpArr[i], rem - 1, (mvArr[i] / 3) | 0, depth + 1);
    if (nodeAborted) return;
  }
}

function inverseState(st) {
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) cp[st.cp[i]] = i;
  for (let to = 0; to < 8; to++) co[to] = (3 - st.co[cp[to]]) % 3;
  for (let i = 0; i < 12; i++) ep[st.ep[i]] = i;
  for (let to = 0; to < 12; to++) eo[to] = st.eo[ep[to]];
  return { cp, co, ep, eo };
}
function invertMoves(moves) {
  const out = [];
  for (let i = moves.length - 1; i >= 0; i--) {
    const mv = moves[i], face = (mv / 3) | 0, pw = mv % 3;
    out.push(face * 3 + (pw === 1 ? 1 : 2 - pw));
  }
  return out;
}

function simplifyMoves(moves) {
  let arr = moves.slice();
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i + 1 < arr.length; i++) {
      const f1 = (arr[i] / 3) | 0, f2 = (arr[i + 1] / 3) | 0;
      if (f1 === f2) {
        const total = ((arr[i] % 3) + 1 + (arr[i + 1] % 3) + 1) % 4;
        if (total === 0) arr.splice(i, 2);
        else arr.splice(i, 2, f1 * 3 + (total - 1));
        changed = true;
        break;
      }
    }
    if (changed) continue;
    for (let i = 0; i + 2 < arr.length; i++) {
      const f1 = (arr[i] / 3) | 0, f2 = (arr[i + 1] / 3) | 0, f3 = (arr[i + 2] / 3) | 0;
      if (f3 === f1 && f2 !== f1 && (f2 % 3) === (f1 % 3)) {
        const tmp = arr[i + 1]; arr[i + 1] = arr[i + 2]; arr[i + 2] = tmp;
        changed = true;
        break;
      }
    }
  }
  return arr;
}

function solveWithSearch(st, enumCap, p2TotalCap, p2PerCandCap, maxExtraD1, useMitm) {
  const tw = getTwist(st.co), fl = getFlip(st.eo), sl = getSlice(st.ep);
  const lb1 = h1(tw, fl, sl);
  let p1 = null;
  for (let d = lb1; d <= 12; d++) {
    nodeCount = 0; nodeCap = 8000000; nodeAborted = false;
    if (dfs1First(tw, fl, sl, d, -1, 0)) {
      p1 = [];
      for (let i = 0; i < p1FoundDepth; i++) p1.push(p1Path[i]);
      break;
    }
  }
  if (p1 === null) return null;
  const st2 = cloneState(st);
  for (const mv of p1) applyMoveToState(st2, mv);
  const cp0 = getCornerPerm(st2.cp), up0 = getUDEdgePerm(st2.ep), sp0 = getSlicePerm(st2.ep);
  let p2first = useMitm ? solvePhase2Mitm(cp0, up0, sp0, 18, 3000000) : solvePhase2Tighten(cp0, up0, sp0, 800000);
  weightedNodes += nodeCount * 6;
  if (p2first === null) p2first = solvePhase2(cp0, up0, sp0, 18, 8000000);
  if (p2first === null) return null;
  let bestMoves = simplifyMoves(p1.concat(p2first));
  let best = bestMoves.length;
  if (best <= 14) return bestMoves;
  const d1Max = Math.min(maxExtraD1 >= 6 ? 13 : 12, lb1 + maxExtraD1);
  for (let d1 = lb1; d1 <= d1Max; d1++) {
    if (best <= 14) break;
    if (d1 >= best) break;
    enumCandidates = [];
    enumBest = best;
    enumD1 = d1;
    enumState = st;
    nodeCount = 0; nodeCap = enumCap; nodeAborted = false;
    dfs1Enum(tw, fl, sl, d1, -1, 0);
    weightedNodes += nodeCount;
    if (enumCandidates.length === 0) continue;
    enumCandidates.sort((a, b) => {
      if (a.lb2 !== b.lb2) return a.lb2 - b.lb2;
      if (a.lb2sum !== b.lb2sum) return a.lb2sum - b.lb2sum;
      const ka = a.moves.join(','), kb = b.moves.join(',');
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    });
    let p2Spent = 0;
    for (const cand of enumCandidates) {
      if (best <= 14) break;
      if (d1 + cand.lb2 > best + 1) break;
      if (p2Spent > p2TotalCap) break;
      if (useMitm) {
        const maxDepth = best - d1 + 1;
        if (maxDepth < cand.lb2) continue;
        const p2 = solvePhase2Mitm(cand.cp, cand.up, cand.sp, maxDepth, p2PerCandCap);
        p2Spent += nodeCount;
        if (p2 === null) continue;
        const combined = simplifyMoves(cand.moves.concat(p2));
        if (combined.length < best) {
          best = combined.length;
          bestMoves = combined;
        }
        continue;
      }
      let limit = best - d1;
      for (let iter = 0; iter < 3; iter++) {
        if (limit < cand.lb2) break;
        if (p2Spent > p2TotalCap) break;
        const p2 = findPhase2Within(cand.cp, cand.up, cand.sp, limit, p2PerCandCap);
        p2Spent += nodeCount;
        if (p2 === null) break;
        const combined = simplifyMoves(cand.moves.concat(p2));
        if (combined.length < best) {
          best = combined.length;
          bestMoves = combined;
        }
        limit = p2.length - 1;
      }
    }
    weightedNodes += p2Spent * 6;
  }
  return bestMoves;
}

function slotPos(face, r, c) {
  if (face === 'U') return [c - 1, 1, r - 1];
  if (face === 'D') return [c - 1, -1, 1 - r];
  if (face === 'F') return [c - 1, 1 - r, 1];
  if (face === 'B') return [1 - c, 1 - r, -1];
  if (face === 'R') return [1, 1 - r, 1 - c];
  return [-1, 1 - r, c - 1];
}
function faceNormal(face) {
  if (face === 'U') return [0, 1, 0];
  if (face === 'D') return [0, -1, 0];
  if (face === 'F') return [0, 0, 1];
  if (face === 'B') return [0, 0, -1];
  if (face === 'R') return [1, 0, 0];
  return [-1, 0, 0];
}
function buildRotation(rotFn) {
  const slotIndexByKey = new Map();
  const slots = [];
  for (let fi = 0; fi < 6; fi++) {
    const face = FACES[fi];
    const n = faceNormal(face);
    for (let idx = 0; idx < 9; idx++) {
      const r = (idx / 3) | 0, c = idx % 3;
      const p = slotPos(face, r, c);
      const si = fi * 9 + idx;
      slots.push({ p, n });
      slotIndexByKey.set(p.join(',') + '|' + n.join(','), si);
    }
  }
  const target = new Array(54);
  for (let si = 0; si < 54; si++) {
    const np = rotFn(slots[si].p), nn = rotFn(slots[si].n);
    target[si] = slotIndexByKey.get(np.join(',') + '|' + nn.join(','));
  }
  const perm = new Array(6), invPerm = new Array(6);
  for (let fi = 0; fi < 6; fi++) {
    const nn = rotFn(faceNormal(FACES[fi]));
    let nf = -1;
    for (let fj = 0; fj < 6; fj++) {
      const m = faceNormal(FACES[fj]);
      if (m[0] === nn[0] && m[1] === nn[1] && m[2] === nn[2]) nf = fj;
    }
    perm[fi] = nf;
    invPerm[nf] = fi;
  }
  return { target, perm, invPerm };
}
const ROT_Z = buildRotation((v) => [v[1], -v[0], v[2]]);
const ROT_X = buildRotation((v) => [v[0], -v[2], v[1]]);

function rotateFacelets(s, rot) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[rot.target[i]] = FACES[rot.perm[FACES.indexOf(s[i])]];
  return out.join('');
}
function mapMovesBack(moves, rot) {
  return moves.map((mv) => rot.invPerm[(mv / 3) | 0] * 3 + (mv % 3));
}

function verifySolution(st, moves) {
  const c = cloneState(st);
  for (const mv of moves) applyMoveToState(c, mv);
  return isSolvedState(c);
}
function fallbackSolve(st) {
  const tw = getTwist(st.co), fl = getFlip(st.eo), sl = getSlice(st.ep);
  const lb1 = h1(tw, fl, sl);
  for (let d = lb1; d <= 12; d++) {
    nodeCount = 0; nodeCap = 8000000; nodeAborted = false;
    if (dfs1First(tw, fl, sl, d, -1, 0)) {
      const p1 = [];
      for (let i = 0; i < p1FoundDepth; i++) p1.push(p1Path[i]);
      const st2 = cloneState(st);
      for (const mv of p1) applyMoveToState(st2, mv);
      const p2 = solvePhase2(getCornerPerm(st2.cp), getUDEdgePerm(st2.ep), getSlicePerm(st2.ep), 18, 8000000);
      if (p2 !== null) {
        const sol = simplifyMoves(p1.concat(p2));
        if (verifySolution(st, sol)) return sol;
      }
      return null;
    }
  }
  return null;
}

const cornerDist = new Uint8Array(40320);
const epPermMove = new Int8Array(18 * 12);
function buildWindowTables() {
  cornerDist.fill(255);
  const q = new Int32Array(40320);
  let head = 0, tail = 0;
  cornerDist[0] = 0; q[tail++] = 0;
  while (head < tail) {
    const cp = q[head++];
    const d = cornerDist[cp] + 1;
    const base = cp * 18;
    for (let mv = 0; mv < 18; mv++) {
      const ncp = cornerMove[base + mv];
      if (cornerDist[ncp] === 255) { cornerDist[ncp] = d; q[tail++] = ncp; }
    }
  }
  for (let mv = 0; mv < 18; mv++) {
    const face = (mv / 3) | 0, pw = mv % 3, b = BASIC[face];
    let p = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    for (let k = 0; k <= pw; k++) {
      const np = new Array(12);
      for (let to = 0; to < 12; to++) np[to] = p[b.ep[to]];
      p = np;
    }
    for (let to = 0; to < 12; to++) epPermMove[mv * 12 + to] = p[to];
  }
}
function hWin(tw, fl, sl, cp) {
  const a = pruneTS[tw * 495 + sl], b = pruneFS[fl * 495 + sl];
  let h = a > b ? a : b;
  const cd = cornerDist[cp];
  if (cd > h) h = cd;
  return h;
}
const winPath = new Int8Array(32);
let winFoundDepth = 0;
const epStack = [];
for (let i = 0; i < 32; i++) epStack.push(new Int8Array(12));
const winOrdMv = [], winOrdTw = [], winOrdFl = [], winOrdSl = [], winOrdCp = [], winOrdH = [];
for (let i = 0; i < 32; i++) {
  winOrdMv.push(new Int8Array(18)); winOrdTw.push(new Int16Array(18)); winOrdFl.push(new Int16Array(18));
  winOrdSl.push(new Int16Array(18)); winOrdCp.push(new Int32Array(18)); winOrdH.push(new Int8Array(18));
}
function epIsIdentity(ep) {
  for (let i = 0; i < 12; i++) if (ep[i] !== i) return false;
  return true;
}
function dfsWin(tw, fl, sl, cp, rem, prevFace, depth) {
  if (nodeAborted) return false;
  nodeCount++;
  if (nodeCount > nodeCap) { nodeAborted = true; return false; }
  if (tw === 0 && fl === 0 && sl === 494 && cp === 0 && epIsIdentity(epStack[depth])) { winFoundDepth = depth; return true; }
  if (rem === 0) return false;
  if (hWin(tw, fl, sl, cp) > rem) return false;
  const twBase = tw * 18, flBase = fl * 18, slBase = sl * 18, cpBase = cp * 18;
  const mvArr = winOrdMv[depth], twArr = winOrdTw[depth], flArr = winOrdFl[depth], slArr = winOrdSl[depth], cpArr = winOrdCp[depth], hArr = winOrdH[depth];
  let cnt = 0;
  for (let mv = 0; mv < 18; mv++) {
    const face = (mv / 3) | 0;
    if (!moveAllowed(face, prevFace)) continue;
    const ntw = twistMove[twBase + mv], nfl = flipMove[flBase + mv], nsl = sliceMove[slBase + mv], ncp = cornerMove[cpBase + mv];
    const hh = hWin(ntw, nfl, nsl, ncp);
    if (hh > rem - 1) continue;
    mvArr[cnt] = mv; twArr[cnt] = ntw; flArr[cnt] = nfl; slArr[cnt] = nsl; cpArr[cnt] = ncp; hArr[cnt] = hh; cnt++;
  }
  for (let i = 1; i < cnt; i++) {
    const mv = mvArr[i], ntw = twArr[i], nfl = flArr[i], nsl = slArr[i], ncp = cpArr[i], hh = hArr[i];
    let j = i - 1;
    while (j >= 0 && (hArr[j] > hh || (hArr[j] === hh && mvArr[j] > mv))) {
      mvArr[j + 1] = mvArr[j]; twArr[j + 1] = twArr[j]; flArr[j + 1] = flArr[j]; slArr[j + 1] = slArr[j]; cpArr[j + 1] = cpArr[j]; hArr[j + 1] = hArr[j]; j--;
    }
    mvArr[j + 1] = mv; twArr[j + 1] = ntw; flArr[j + 1] = nfl; slArr[j + 1] = nsl; cpArr[j + 1] = ncp; hArr[j + 1] = hh;
  }
  const epCur = epStack[depth], epNext = epStack[depth + 1];
  for (let i = 0; i < cnt; i++) {
    const mv = mvArr[i];
    const permBase = mv * 12;
    for (let to = 0; to < 12; to++) epNext[to] = epCur[epPermMove[permBase + to]];
    winPath[depth] = mv;
    if (dfsWin(twArr[i], flArr[i], slArr[i], cpArr[i], rem - 1, (mv / 3) | 0, depth + 1)) return true;
    if (nodeAborted) return false;
  }
  return false;
}
function idaSolveShort(invE, maxDepth, cap) {
  const tw = getTwist(invE.co), fl = getFlip(invE.eo), sl = getSlice(invE.ep), cp = getCornerPerm(invE.cp);
  const lb = hWin(tw, fl, sl, cp);
  if (lb > maxDepth) return null;
  for (let i = 0; i < 12; i++) epStack[0][i] = invE.ep[i];
  nodeCount = 0; nodeCap = cap; nodeAborted = false;
  for (let d = lb; d <= maxDepth; d++) {
    if (dfsWin(tw, fl, sl, cp, d, -1, 0)) {
      const out = [];
      for (let i = 0; i < winFoundDepth; i++) out.push(winPath[i]);
      return out;
    }
    if (nodeAborted) return null;
  }
  return null;
}
function optimizeWindows(st, moves, totalCap, perWindowCap) {
  let cur = moves.slice();
  let spent = 0;
  for (let round = 0; round < 4; round++) {
    let improved = false;
    for (const L of [12, 11, 10, 9, 8]) {
      if (improved) break;
      for (let a = 0; a + L <= cur.length; a++) {
        if (spent > totalCap) break;
        const eff = { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
        for (let i = a; i < a + L; i++) applyMoveToState(eff, cur[i]);
        if (isSolvedState(eff)) {
          const cand = simplifyMoves(cur.slice(0, a).concat(cur.slice(a + L)));
          if (cand.length < cur.length && verifySolution(st, cand)) { cur = cand; improved = true; break; }
          continue;
        }
        const invE = inverseState(eff);
        const T = idaSolveShort(invE, L - 1, perWindowCap);
        spent += nodeCount;
        weightedNodes += nodeCount * 6;
        if (T !== null && T.length < L) {
          const cand = simplifyMoves(cur.slice(0, a).concat(T, cur.slice(a + L)));
          if (cand.length < cur.length && verifySolution(st, cand)) { cur = cand; improved = true; break; }
        }
      }
    }
    if (!improved) break;
  }
  return cur;
}

function solveCubePass(faceletStr, st, cfg, initialBest) {
  if (isSolvedState(st)) return [];
  let bestMoves = initialBest;
  const consider = (converted) => {
    const sm = simplifyMoves(converted);
    if ((bestMoves === null || sm.length < bestMoves.length) && verifySolution(st, sm)) bestMoves = sm;
  };
  const startWeighted = weightedNodes;
  const budgetOk = () => !cfg.checkBudget || (weightedNodes < GLOBAL_WEIGHTED_LIMIT && weightedNodes < startWeighted + cfg.perCubeLimit);
  if (budgetOk()) {
    const sol0 = solveWithSearch(st, cfg.origEnum, cfg.origP2, cfg.perCand, cfg.extraOrig, cfg.useMitm);
    if (sol0 !== null) consider(sol0);
  }
  if (bestMoves === null) {
    const fb = fallbackSolve(st);
    if (fb === null) return null;
    bestMoves = fb;
  }
  if (bestMoves.length > 14 && budgetOk()) {
    const invBest = solveWithSearch(inverseState(st), cfg.origEnum, cfg.origP2, cfg.perCand, cfg.extraOrig, cfg.useMitm);
    if (invBest !== null) consider(invertMoves(invBest));
  }
  for (const rot of [ROT_Z, ROT_X]) {
    if (bestMoves.length <= 14) break;
    if (!budgetOk()) break;
    const st2 = parseFacelets(rotateFacelets(faceletStr, rot));
    if (st2 === null) continue;
    const sol2 = solveWithSearch(st2, cfg.rotEnum, cfg.rotP2, cfg.perCand, cfg.extraRot, cfg.useMitm);
    if (sol2 !== null) consider(mapMovesBack(sol2, rot));
    if (bestMoves.length <= 14) break;
    if (!budgetOk()) break;
    const solInv = solveWithSearch(inverseState(st2), cfg.rotEnum, cfg.rotP2, cfg.perCand, cfg.extraRot, cfg.useMitm);
    if (solInv !== null) consider(mapMovesBack(invertMoves(solInv), rot));
  }
  if (!verifySolution(st, bestMoves)) {
    const fb = fallbackSolve(st);
    if (fb !== null) return fb;
    return null;
  }
  if (bestMoves.length > 14 && cfg.windowTotal > 0 && budgetOk()) {
    const opt = optimizeWindows(st, bestMoves, cfg.windowTotal, cfg.windowPer);
    if (opt.length < bestMoves.length && verifySolution(st, opt)) bestMoves = opt;
  }
  return bestMoves;
}

const PASS1_CFG = { origEnum: 3000000, origP2: 800000, rotEnum: 2000000, rotP2: 600000, perCand: 200000, extraOrig: 5, extraRot: 5, windowTotal: 150000, windowPer: 50000, checkBudget: false, useMitm: false, perCubeLimit: 1000000000 };
const PASS2_CFG = { origEnum: 14000000, origP2: 1500000, rotEnum: 9000000, rotP2: 1000000, perCand: 250000, extraOrig: 5, extraRot: 5, windowTotal: 400000, windowPer: 80000, checkBudget: true, useMitm: true, perCubeLimit: 80000000 };

function moveName(mv) { return FACES[(mv / 3) | 0] + ['', '2', "'"][mv % 3]; }

buildMoveTables();
buildPruning();
buildWindowTables();
buildP2Mitm();

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
function writeSolution(id, sol) {
  const text = sol === null || sol.length === 0 ? '\n' : sol.map(moveName).join(' ') + '\n';
  mkdirSync(join(OUTPUT_DIR, id), { recursive: true });
  writeFileSync(join(OUTPUT_DIR, id, 'solution.txt'), text);
}
const ids = readdirSync(INPUT_DIR).sort();
const results = new Map();
for (const id of ids) {
  let entry = null;
  try {
    const raw = readFileSync(join(INPUT_DIR, id, 'cube.txt'), 'utf8').trim();
    const st = parseFacelets(raw);
    if (st !== null) {
      const sol = solveCubePass(raw, st, PASS1_CFG, null);
      entry = { raw, st, sol };
    }
  } catch (e) {
    entry = null;
  }
  results.set(id, entry);
  writeSolution(id, entry === null ? null : entry.sol);
}
for (const id of ids) {
  const entry = results.get(id);
  if (entry === null || entry.sol === null) continue;
  if (entry.sol.length < 19) continue;
  if (weightedNodes >= GLOBAL_WEIGHTED_LIMIT) break;
  try {
    const improved = solveCubePass(entry.raw, entry.st, PASS2_CFG, entry.sol);
    if (improved !== null && improved.length < entry.sol.length && verifySolution(entry.st, improved)) {
      entry.sol = improved;
      writeSolution(id, improved);
    }
  } catch (e) {
    continue;
  }
}
