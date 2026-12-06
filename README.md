# rubiks-solver

A Rubik's cube solver for make.fun's [rubiks-cube-solver-01](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206) bounty, in TypeScript/JavaScript on Node 22.

[![make.fun](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/gripeinst/rubiks-solver/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/gripeinst/rubiks-solver/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)

`main.ts` reads `/input/<id>/cube.txt` for every instance of the set and writes `/output/<id>/solution.txt` with a
half-turn-metric move string that solves it.

## How it works

Herbert Kociemba's two-phase algorithm — `src/twophase.mjs`, ported from cubejs 1.3.2 (MIT, see `NOTICE`) — searches
phase 1 into the subgroup `<U, D, R2, F2, L2, B2>`, then phase 2 inside the moves left. Two things are done with it:

1. **Search past the first solution.** The house baseline stops at its first answer of at most 22 moves; this entry
   keeps searching and keeps the shortest solution it finds within a fixed node budget, which turns 20–22 move
   answers into 16–20 move ones.
2. **Search six views of the cube** (`src/sym.mjs`). A two-phase answer is good only if the cube crosses that
   particular subgroup at the right moment, and where the subgroup sits changes the answer. So the cube is searched
   as itself, rotated onto the R–L and F–B axes, and each of those also inverted — six solution sets, the shortest
   answer wins. Rotations and the inverse are exact conjugations, so every answer is mapped back and replayed on the
   original cube before it is written.

| | first solution only (baseline) | searched, six views (this entry) |
|---|---|---|
| practice score | 585,405 | 711,462 |
| moves per cube | 20–22 | 16–20 |
| wall for the set | 2.5 s | ~20 s |

Budgets are node counts, never clock readings, so the two executions the grader runs answer byte for byte alike.

## Local run

```sh
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Licence

MIT (this repository and `src/sym.mjs`), MIT (cubejs 1.3.2, `src/cube.mjs` and `src/twophase.mjs`); see `LICENSE`
and `NOTICE`.
