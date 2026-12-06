// rubiks-solver: Kociemba's two-phase search (cubejs 1.3.2, MIT, see NOTICE) driven past its first solution, over
// six views of every cube.
//
// src/twophase.mjs solves a cube by iterative deepening into the subgroup G1 = <U, D, R2, F2, L2, B2> and then
// inside the moves left. The house baseline stops at its first solution of at most 22 moves; here the search goes on
// after it and keeps the shortest solution it finds within a fixed node budget.
//
// One two-phase search only ever reaches solutions that cross G1 at the right moment, and how good those are depends
// on where G1 sits. So each cube is searched through six variants (src/sym.mjs): the cube itself, its rotations onto
// the R-L and F-B axes, and all three inverted. Inverting swaps what the two phases see, and a rotation moves G1, so
// each variant has its own set of solutions; the shortest one found is the answer.
//
// Budgets are counted in search nodes, never in seconds, so two executions in a row answer byte for byte alike.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './src/cube.mjs';
import { initTables, solve } from './src/twophase.mjs';
import { VARIANTS, variantCube, variantMoves } from './src/sym.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Nodes per variant on the first pass: enough for the search to leave its first solution and improve on it.
const STAGE1 = 3000000;
// Nodes for the deeper second pass on the shortest first-pass answer (the only one worth deepening).
const STAGE2 = 17000000;
// A two-phase answer can never be shorter than 16 here (par is 14 to 16), so stop deepening below that.
const FLOOR = 17;

initTables();

/** The shortest verified solution of `cube` this seed of the budget finds, or null. */
function attempt(cube, variant, maxLength, nodes) {
  const { moves } = solve(variantCube(cube, variant), { maxLength, nodes, first: false });
  if (moves === null) return null;
  const answer = variantMoves(moves, variant);
  return cube.clone().apply(answer).isSolved() ? answer : null;
}

for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  let best = null;
  const found = [];
  for (const variant of VARIANTS) {
    const answer = attempt(cube, variant, 22, STAGE1);
    if (answer === null) continue;
    found.push({ variant, len: answer.length });
    if (best === null || answer.length < best.length) best = answer;
  }

  found.sort((a, b) => a.len - b.len);
  if (best !== null) {
    for (let k = 0; k < 1 && k < found.length && best.length >= FLOOR; k++) {
      const answer = attempt(cube, found[k].variant, best.length - 1, STAGE2);
      if (answer !== null && answer.length < best.length) best = answer;
    }
  }

  // Safety net: the first solution at 22 moves is cheap and always exists, so a cube is never left unanswered.
  if (best === null) best = attempt(cube, VARIANTS[0], 22, Infinity);

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
