// Cube symmetries for rubiks-solver: the 24 proper rotations of the cube as state conjugations, plus the inverse.
//
// The two-phase search in twophase.mjs always solves through the subgroup G1 = <U, D, R2, F2, L2, B2>. A rotation
// that moves the U-D axis onto another axis turns that subgroup into a different one, so solving the rotated cube
// searches a genuinely different set of solutions — the same cube, another two-phase boundary. Rotations that keep
// the U-D axis give the same solutions back, so only three axes (U-D, R-L, F-B) matter, times the inverse cube
// (inverting swaps the roles of the two phases, which is a different set again). Six variants, six searches.
//
// A rotation is built from the 24 signed permutation matrices of determinant +1 applied to face normals, so no
// hand-written symmetry table is needed: positions come from the corner/edge face lists of cube.mjs's header.
import { Cube } from './cube.mjs';

const FACES = 'URFDLB';
// face normals: x = R, y = U, z = F
const NORMAL = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
// the faces each corner and each edge position touches, in facelet order (cube.mjs's CORNER_FACELET, EDGE_FACELET)
const CORNER_FACES = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_FACES = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

const vkey = (v) => v.join(',');
const applyM = (M, v) => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];

/** The 24 signed permutation matrices of determinant +1: the proper rotations of the cube. */
function matrices() {
  const out = [];
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of perms) {
    for (let sx = -1; sx <= 1; sx += 2) for (let sy = -1; sy <= 1; sy += 2) for (let sz = -1; sz <= 1; sz += 2) {
      const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      const s = [sx, sy, sz];
      for (let r = 0; r < 3; r++) M[r][p[r]] = s[r];
      const det = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1])
        - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0])
        + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
      if (det === 1) out.push(M);
    }
  }
  return out;
}

/** A · B in the cubie model: (A·B).cp[t] = A.cp[B.cp[t]], orientations add. */
export function mul(A, B) {
  const d = new Cube();
  for (let t = 0; t < 8; t++) { d.cp[t] = A.cp[B.cp[t]]; d.co[t] = (A.co[B.cp[t]] + B.co[t]) % 3; }
  for (let t = 0; t < 12; t++) { d.ep[t] = A.ep[B.ep[t]]; d.eo[t] = (A.eo[B.ep[t]] + B.eo[t]) % 2; }
  return d;
}

/** The cube d with C·d = identity. */
export function inverseCube(c) {
  const d = new Cube();
  for (let i = 0; i < 8; i++) { d.cp[c.cp[i]] = i; d.co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { d.ep[c.ep[i]] = i; d.eo[c.ep[i]] = c.eo[i]; }
  return d;
}

/** The inverse move sequence: reverse order, inverted powers. */
export const invertMoves = (moves) => moves.slice().reverse().map((m) => (m % 3 === 0 ? m + 2 : m % 3 === 2 ? m - 2 : m));

function buildRotation(M) {
  const cornerNormals = CORNER_FACES.map((f) => [...f].map((c) => NORMAL[c]));
  const edgeNormals = EDGE_FACES.map((f) => [...f].map((c) => NORMAL[c]));
  const cornerBySet = new Map();
  cornerNormals.forEach((ns, i) => cornerBySet.set(ns.map(vkey).sort().join(';'), i));
  const edgeBySet = new Map();
  edgeNormals.forEach((ns, i) => edgeBySet.set(ns.map(vkey).sort().join(';'), i));

  const perm = new Array(8), ori = new Array(8);
  for (let i = 0; i < 8; i++) {
    const moved = cornerNormals[i].map((v) => applyM(M, v));
    const j = cornerBySet.get(moved.map(vkey).sort().join(';'));
    let o = -1;
    for (let cand = 0; cand < 3; cand++) {
      if ([0, 1, 2].every((k) => vkey(cornerNormals[j][(k + cand) % 3]) === vkey(moved[k]))) { o = cand; break; }
    }
    if (o < 0) throw new Error('rotation: no corner orientation');
    perm[i] = j; ori[i] = o;
  }
  const eperm = new Array(12), eori = new Array(12);
  for (let i = 0; i < 12; i++) {
    const moved = edgeNormals[i].map((v) => applyM(M, v));
    const j = edgeBySet.get(moved.map(vkey).sort().join(';'));
    let o = -1;
    for (let cand = 0; cand < 2; cand++) {
      if ([0, 1].every((k) => vkey(edgeNormals[j][(k + cand) % 2]) === vkey(moved[k]))) { o = cand; break; }
    }
    if (o < 0) throw new Error('rotation: no edge orientation');
    eperm[i] = j; eori[i] = o;
  }
  const faceMap = {};
  for (const f of FACES) {
    const n = applyM(M, NORMAL[f]);
    faceMap[f] = FACES[[...FACES].findIndex((g) => vkey(NORMAL[g]) === vkey(n))];
  }
  // the state of the solved cube with the cubie at position i moved to perm[i]: the rotation as a cube
  const sigma = new Cube();
  for (let i = 0; i < 8; i++) { sigma.cp[perm[i]] = i; sigma.co[perm[i]] = ori[i]; }
  for (let i = 0; i < 12; i++) { sigma.ep[eperm[i]] = i; sigma.eo[eperm[i]] = eori[i]; }
  return { faceMap, sigma };
}

const ROTATIONS = matrices().map(buildRotation);

const inverseFaceMap = (fm) => {
  const out = {};
  for (const f of FACES) out[fm[f]] = f;
  return out;
};

const IDENTITY = { faceMap: { U: 'U', R: 'R', F: 'F', D: 'D', L: 'L', B: 'B' }, sigma: new Cube() };

/**
 * The six variants to search: the cube itself, rotated so its U-D axis points along each of the three axes, each
 * of those taken forwards and inverted. Everything a rotation that keeps the U-D axis would add is the same set of
 * solutions again, so it is not repeated.
 */
export const VARIANTS = (() => {
  const axisR = ROTATIONS.find((r) => r.faceMap.U === 'R' && r.faceMap.D === 'L');
  const axisF = ROTATIONS.find((r) => r.faceMap.U === 'F' && r.faceMap.D === 'B');
  const out = [];
  for (const rot of [IDENTITY, axisR, axisF]) {
    out.push({ rot, inverted: false, back: inverseFaceMap(rot.faceMap) });
    out.push({ rot, inverted: true, back: inverseFaceMap(rot.faceMap) });
  }
  return out;
})();

/** The cube a variant searches: the rotation of the cube (or of its inverse). */
export function variantCube(cube, v) {
  const rotated = mul(inverseCube(v.rot.sigma), mul(cube, v.rot.sigma));
  return v.inverted ? inverseCube(rotated) : rotated;
}

/** A move sequence that solves the variant cube, as a move sequence that solves the original cube. */
export function variantMoves(moves, v) {
  let out = v.inverted ? invertMoves(moves) : moves.slice();
  out = out.map((m) => FACES.indexOf(v.back[FACES[(m / 3) | 0]]) * 3 + (m % 3));
  return out;
}
