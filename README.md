# rubiks-solver

A Rubik's cube solver for make.fun's [rubiks-cube-solver-01](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206) bounty, in TypeScript/JavaScript on Node 22.

[![make.fun](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/gripeinst/rubiks-solver/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/gripeinst/rubiks-solver/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)

`main.ts` reads `/input/<id>/cube.txt` for every instance of the set and writes `/output/<id>/solution.txt` with a
half-turn-metric move string that solves it.

## How it works

Herbert Kociemba's two-phase algorithm — `src/twophase.mjs`, ported from cubejs 1.3.2 (MIT, see `NOTICE`) — searches
phase 1 into the subgroup `<U, D, R2, F2, L2, B2>`, then phase 2 inside the moves left. The house baseline stops at the
first solution of at most 22 moves; this entry keeps searching after it and remembers the shortest solution it finds
within a fixed node budget, per cube:

| | first solution only (baseline) | searched (this entry) |
|---|---|---|
| practice score | 585,405 | see below |
| moves per cube | 20–22 | 18–21 |
| wall for the set | 2.5 s | ~8 s |

The budget is a node count, never a clock reading, so the two executions the grader runs answer byte for byte alike.

## Local run

```sh
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Licence

MIT (this repository), MIT (cubejs 1.3.2, `src/`); see `LICENSE` and `NOTICE`.
