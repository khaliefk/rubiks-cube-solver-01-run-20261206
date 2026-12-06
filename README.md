# Rubik's Cube Solver

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/khaliefk/rubiks-cube-solver-01-run-20261206/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/khaliefk/rubiks-cube-solver-01-run-20261206/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

One Node 22 program that solves ten scrambled 3x3x3 cubes in a single run. It reads each cube from `<input>/<id>/cube.txt`, creates `<output>/<id>/`, and writes the move sequence to `solution.txt`. Moves use the half-turn metric, so U, U2, and U' each count as one move. The program aims for short solutions, because the score drops as the move count grows past par.

## How the solver works

The solver uses the two-phase method. Phase one turns the cube until every edge is oriented, every corner is oriented, and the four middle-slice edges sit in the middle slice. Phase two then finishes the cube with moves that keep those three properties intact. Splitting the work this way keeps each search small enough to run fast.

At startup the program builds its own tables. It builds move tables for six coordinates: corner twist, edge flip, slice position, corner permutation, upper and lower edge permutation, and slice edge permutation. It also builds four pruning tables by breadth-first search. Those tables give a lower bound on the moves still needed, and the search uses the bounds to skip branches that cannot beat the best solution found so far. A meet-in-the-middle table for phase two holds every phase-two state within seven moves of solved, which makes exact phase-two searches cheap.

For each cube the program first finds one complete solution. It then enumerates many phase-one endings at increasing depths, ranks them by their phase-two lower bound, and solves phase two for the promising ones. It repeats the search on the inverse cube and on the cube rotated to the other two axes, because a different axis often gives a shorter split between the phases. Every candidate solution gets checked against the original cube before it can replace the current best.

The run works in two passes. Pass one gives every cube a moderate search budget. Pass two spends extra budget only on cubes whose best solution still takes 19 moves or more, in instance order, until a fixed global node budget runs out. All budgets count search nodes, never clock time, so two runs on the same input write identical output.

## Running it

The grader runs the program as `node /bot/main.ts` with input under `/input` and output under `/output`. For a local run, point the two environment variables at your own folders:

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Each instance folder needs a `cube.txt` with the 54-letter facelet string. The program writes one `solution.txt` per instance. A cube that is already solved gets an empty move list.

## Practice results

On the practice set in the kit, the final version scores 700,906 points with all ten cubes solved. The house baseline two-phase 1.0.0 scores 585,405 on the same set, so this entry clears the baseline by 115,501 points. Practice move counts run from 16 to 20 moves per cube. A separate test on 20 fresh random scrambles of 16 to 18 moves solved all 20 cubes, with move counts from 10 to 20.

## Files

- `main.ts`: the whole solver, including table construction, search, and input and output handling.
- `README.md`: this file.
- `LICENSE`: the MIT licence.
