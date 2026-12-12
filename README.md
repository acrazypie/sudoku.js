<p align="center">
  <img src="assets/logo.svg" width="160" alt="sudoku.js logo: a hand-drawn 3x3 grid with numbers">
</p>

# sudoku.js

_A Sudoku puzzle generator, solver & validator for JavaScript_

[![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=fff)](https://www.npmjs.com/package/@acrazypie/sudoku.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Issues](https://img.shields.io/github/issues/egenesi0/sudoku.js)](https://github.com/egenesi0/sudoku.js/issues)

## Overview

`sudoku.js` is a compact, dependency-free JavaScript library for working with
**9×9 Sudoku puzzles**:

-   **generate** playable puzzles at five difficulty levels, with a guaranteed unique solution by default
-   **solve** any puzzle with a depth-first search that prunes candidates
-   **validate** boards for format, clue conflicts and completed solutions
-   **count** solutions, to check whether a puzzle is unique

It works in browsers (as a global or AMD module), in Node.js (CommonJS and
ES modules) and in bundlers.

### Key features

-   Generate puzzles: **easy, medium, expert, master, extreme** (or any clue count)
-   Reproducible puzzles from a seed
-   Uniqueness check on generated puzzles
-   Solve puzzles, count solutions, detect contradictions
-   Hints and difficulty grading based on logical techniques
-   Zero runtime dependencies
-   Works in browser and Node.js (≥ 18)
-   TypeScript declarations included

## Installation

### Using npm

```bash
npm i @acrazypie/sudoku.js
```

### Using via script tag (browser global)

```html
<script src="path/to/sudoku.js"></script>
<script>
    const puzzle = sudoku.generate("medium");
</script>
```

## Usage

### Generate a puzzle

```js
import sudoku from "@acrazypie/sudoku.js";

const puzzle = sudoku.generate("expert");
console.log(puzzle); // 81 characters, "." for empty cells
```

Named imports are also available from the ES module entry point:

```js
import { generate, solve, validateBoard } from "@acrazypie/sudoku.js";
```

The API uses camelCase names (`validateBoard`, `generateByGrade`, …). The
snake_case names from 2.x (`validate_board`, `generate_by_grade`, …) were
removed in 3.0.0; see the CHANGELOG for the migration.

### Difficulty vs grade

A level name in `generate` is a **grade**: `generate("expert")` returns a unique
puzzle whose `grade` is `"pointing"`. A number is a **clue count**:
`generate(42)` returns a puzzle with 42 givens, whatever techniques it needs.

-   **`difficulty` as a level name** (`generate("expert")`) fixes the hardest
    technique the puzzle needs. The mapping is in `DIFFICULTY`.
-   **`difficulty` as a number** (`generate(42)`) fixes the number of clues.
-   **`grade`** (`grade(board)`) measures how hard a puzzle is to solve
    **logically**: the hardest technique needed (naked singles, hidden singles,
    pointing, naked pairs, hidden pairs, naked triples, X-wings, or advanced).

Use `generateByGrade(level)` when you want any grade, not just the five named
levels.

### Solve a puzzle

```js
const solved = sudoku.solve(puzzle); // solved board string, or false
```

### Validate a board

```js
sudoku.validateBoard(puzzle); // true
sudoku.validateBoard("55" + ".".repeat(79)); // "Conflict: digit 5 appears more than once in row 1 (R1C1 and R1C2)"

sudoku.validateSolution(solved); // true only if the board is completely and correctly filled
```

### Daily puzzle

Use the date as the seed, so every player gets the same puzzle each day:

```js
import { generateByGrade } from "@acrazypie/sudoku.js";

const today = new Date().toISOString().slice(0, 10); // "2026-12-05"
const puzzle = generateByGrade("pointing", today);
```

`toISOString()` uses UTC. To roll over at local midnight, build the date
string from local time instead.

`generateByGrade` throws if no puzzle of that grade is found for the seed. If
that happens, retry with a different seed, for example `today + "-1"`:

```js
function dailyPuzzle(date = new Date()) {
    const day = date.toISOString().slice(0, 10);
    for (const seed of [day, day + "-1", day + "-2"]) {
        try {
            return generateByGrade("pointing", seed);
        } catch {
            // no puzzle with this grade for this seed; try the next one
        }
    }
    throw new Error("No daily puzzle found for " + day);
}
```

## API Reference

Boards are 81-character strings in row-major order (`A1` … `I9`). Empty cells
are `"."` (`"0"` is also accepted on input).

### `sudoku.generate(difficulty = "easy", unique = true, seed?)`

Generate a puzzle.\
Returns an **81-character string**.

`difficulty` is either a level name or a number of givens (clues) between
`17` and `81`. A level name gives a unique puzzle whose grade is the one shown:

| Level     | Grade (hardest technique needed) |
| --------- | -------------------------------- |
| `easy`    | `naked-single`                   |
| `medium`  | `hidden-single`                  |
| `expert`  | `pointing`                       |
| `master`  | `naked-pair`                     |
| `extreme` | `advanced`                       |

For a number of givens, when `unique` is `true` (the default), a clue is only
removed if the puzzle still has exactly one solution. Because of this, the
target may not be reached; the puzzle then keeps more clues. Generating with
`unique = false` reaches the target exactly, but the puzzle may have several
solutions. Level names always give unique puzzles, so `unique = false` with a
level name throws.

`seed` is an optional number or string. The same seed, difficulty and `unique`
flag always produce the same puzzle, so you can share puzzle IDs or build a
daily puzzle. Omit it for a random puzzle. Seeds are reproducible only within
this library version: changes to the generator may change the puzzle a seed
produces.

Throws on an unknown level name, a non-integer difficulty, or an invalid seed.

### `sudoku.solve(board)`

Solves a board.\
Returns the solved 81-character string, or `false` if the board has no
solution. Throws if the board is malformed or has fewer than
`sudoku.MIN_GIVENS` (17) clues.

### `sudoku.validateBoard(board)`

Checks that the board is well formed: a string of 81 characters, containing only
`1`–`9`, `.` or `0`, with no digit repeated in any row, column or box.\
Returns `true`, or a string describing the first problem found.

### `sudoku.validateSolution(board)`

Like `validateBoard`, but also requires every cell to be filled.\
Returns `true`, or a string describing the problem.

### `sudoku.generateByGrade(level, seed?)`

Generates a unique puzzle whose grade (see `grade` below) is exactly `level`.
Accepted levels, from easiest to hardest:

| `level`           | The hardest technique needed                 |
| ----------------- | -------------------------------------------- |
| `"naked-single"`  | Naked singles only                           |
| `"hidden-single"` | Hidden singles                               |
| `"pointing"`      | Pointing / claiming (box-line reduction)     |
| `"naked-pair"`    | Naked pairs                                  |
| `"hidden-pair"`   | Hidden pairs                                 |
| `"naked-triple"`  | Naked triples                                |
| `"x-wing"`        | X-wings                                      |
| `"advanced"`      | None of the above; the puzzle is hard        |

`seed` works as in `generate`. Throws on an unknown level, or if no puzzle of
that grade is found (try another seed). The rarer levels (`"naked-triple"`,
`"x-wing"`) need more searching, so a seed is more likely to fail for them.

### `sudoku.hint(board)`

Suggests the next logical move. Two shapes are returned:

-   A **placement**: `{ index, cell, digit, technique }`, where `cell` is a name
    such as `"R5C5"` and `technique` is `"naked-single"` or `"hidden-single"`.
-   An **elimination**: `{ technique, eliminations }`, where `technique` is
    `"pointing"`, `"naked-pair"`, `"hidden-pair"`, `"naked-triple"` or
    `"x-wing"`, and `eliminations` lists the
    `{ index, cell, digit }` candidates that can be removed.

Returns `null` if the board is complete or needs a harder technique, and
`false` if the board has no solution.

### `sudoku.grade(board)`

Works out how hard a board is to solve logically. Applies naked singles,
hidden singles, pointing (box-line reduction), naked pairs, hidden pairs,
naked triples and X-wings until none of them applies, and returns
`{ level, steps }`:

| `level`           | Meaning                                       |
| ----------------- | --------------------------------------------- |
| `"trivial"`       | Already complete                              |
| `"naked-single"`  | Solved with naked singles only                |
| `"hidden-single"` | Hidden singles were needed                    |
| `"pointing"`      | Pointing or claiming was needed               |
| `"naked-pair"`    | Naked pairs were needed                       |
| `"hidden-pair"`   | Hidden pairs were needed                      |
| `"naked-triple"`  | Naked triples were needed                     |
| `"x-wing"`        | X-wings were needed                           |
| `"advanced"`      | No technique above can finish the board       |
| `"invalid"`       | The board has no solution                     |

`steps` is the number of logical steps applied. The grade covers only these
techniques, so a board graded `"advanced"` may still be solvable by harder
methods (for example, chains or the fish techniques beyond X-wing).

### `sudoku.isUnique(board)` / `sudoku.countSolutions(board, limit = 2)`

`countSolutions` returns the number of solutions, stopping once `limit` is
reached. `isUnique` returns `true` if the board has exactly one solution.
Both throw on malformed boards.

### Helpers

-   `sudoku.boardStringToGrid(board)` → 9×9 array of characters
-   `sudoku.boardGridToString(grid)` → 81-character string
-   `sudoku.printBoard(board)` → prints the board to the console
-   Constants: `sudoku.DIGITS`, `sudoku.BLANK_CHAR`, `sudoku.BLANK_BOARD`, `sudoku.MIN_GIVENS`, `sudoku.DIFFICULTY`

### TypeScript

The package ships type declarations (`sudoku.d.ts`), so TypeScript projects
get types with no extra install.

## Development

```bash
npm install
npm test
```

`npm test` runs the Node.js built-in test runner (`node --test`) and a
TypeScript type check of the declarations.

## Publishing

Publishing to npm is automated by `.github/workflows/publish.yml`. It runs when
a GitHub release is published (the tag must be `v<package.json version>`) and
can also be started by hand. It uses npm trusted publishing (OIDC), so no npm
token is stored in the repository.

## Contributing

-   Fork → modify → PR
-   Write tests
-   Follow project style
-   Report bugs & issues

## License

MIT License --- see the LICENSE file.

## Code of Conduct

This project follows the
[Contributor Covenant Code of Conduct](https://www.contributor-covenant.org/version/2/1/code_of_conduct/).

## Changelog

View changelog [HERE](CHANGELOG.md)
