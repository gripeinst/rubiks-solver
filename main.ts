// rubiks-solver: Kociemba's two-phase search (cubejs 1.3.2, MIT, see NOTICE) driven past its first solution.
//
// Each cube is solved by src/twophase.mjs's solve(): phase 1 by iterative deepening into the subgroup
// <U, D, R2, F2, L2, B2>, then phase 2 inside the moves left. The house baseline stops at the first solution of at
// most 22 moves; here the search goes on after it and keeps the shortest solution it finds within a fixed number of
// search nodes, which turns 21-22 move answers into 18-21 move ones.
//
// The budget is counted in nodes, never in seconds, so two executions in a row answer byte for byte the same.
// Node counts are per cube, are fixed constants, and make the whole set cost well under the wall budget.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './src/cube.mjs';
import { initTables, solve } from './src/twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Nodes spent searching past the first solution, per cube. Measured on the practice set: 20M nodes per cube finds
// 18-21 move answers, where the first solution is 20-22; more nodes stop paying for themselves.
const NODES = 20000000;
// The first solution is at most 22 moves (Kociemba's bound); cap the short search at 21 so every leaf keeps the
// phase-2 room it needs, and fall back to 22 with a bigger budget for a cube the short search cannot answer.
const MAX_LENGTH = 21;

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let { moves } = solve(cube, { maxLength: MAX_LENGTH, nodes: NODES, first: false });
  if (moves === null) ({ moves } = solve(cube, { maxLength: 22, nodes: 4 * NODES, first: false }));
  if (moves === null) ({ moves } = solve(cube, { maxLength: 22, nodes: Infinity, first: true }));
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
