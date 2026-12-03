<p align="center">
  <img src="assets/logo.svg" width="160" alt="sudoku.js logo: a hand-drawn 3x3 grid with numbers">
</p>

# sudoku.js

_A Sudoku puzzle generator, solver & validator for JavaScript_

[![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=fff)](https://www.npmjs.com/package/@acrazypie/sudoku.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Issues](https://img.shields.io/github/issues/acrazypie/sudoku.js)](https://github.com/acrazypie/sudoku.js/issues)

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
import { generate, solve, validate_board } from "@acrazypie/sudoku.js";
```

### Solve a puzzle

```js
const solved = sudoku.solve(puzzle); // solved board string, or false
```

### Validate a board

```js
sudoku.validate_board(puzzle); // true
sudoku.validate_board("55" + ".".repeat(79)); // "Conflict: digit 5 appears more than once in row 1 (R1C1 and R1C2)"

sudoku.validate_solution(solved); // true only if the board is completely and correctly filled
```

## API Reference

Boards are 81-character strings in row-major order (`A1` … `I9`). Empty cells
are `"."` (`"0"` is also accepted on input).

### `sudoku.generate(difficulty = "easy", unique = true, seed?)`

Generate a puzzle.\
Returns an **81-character string**.

`difficulty` is either a level name or a number of givens (clues) between
`17` and `81`:

| Level     | Target givens |
| --------- | ------------- |
| `easy`    | 62            |
| `medium`  | 52            |
| `expert`  | 42            |
| `master`  | 32            |
| `extreme` | 22            |

When `unique` is `true` (the default), a clue is only removed if the puzzle
still has exactly one solution. Because of this, the target may not be
reached; the puzzle then keeps more clues. Generating with `unique = false`
reaches the target exactly, but the puzzle may have several solutions.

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

### `sudoku.validate_board(board)`

Checks that the board is well formed: a string of 81 characters, containing only
`1`–`9`, `.` or `0`, with no digit repeated in any row, column or box.\
Returns `true`, or a string describing the first problem found.

### `sudoku.validate_solution(board)`

Like `validate_board`, but also requires every cell to be filled.\
Returns `true`, or a string describing the problem.

### `sudoku.hint(board)`

Suggests the next move that needs only a single step of logic.\
Returns `{ index, cell, digit, technique }`, where `cell` is a name such as
`"R5C5"` and `technique` is `"naked-single"` (a cell with one candidate) or
`"hidden-single"` (a digit with one possible place in a row, column or box).
Returns `null` if the board is complete or needs a harder technique, and
`false` if the board has no solution.

### `sudoku.grade(board)`

Works out how hard a board is for logic with singles only. Repeatedly applies
naked and hidden singles and returns `{ level, steps }`:

| `level`           | Meaning                                  |
| ----------------- | ---------------------------------------- |
| `"trivial"`       | Already complete                         |
| `"naked-single"`  | Solved with naked singles only           |
| `"hidden-single"` | Solved, but hidden singles were needed   |
| `"advanced"`      | Singles get stuck; harder techniques are needed |
| `"invalid"`       | The board has no solution                |

`steps` is the number of cells filled by singles. The grade is a heuristic: it
does not detect pairs, pointing or other techniques.

### `sudoku.is_unique(board)` / `sudoku.count_solutions(board, limit = 2)`

`count_solutions` returns the number of solutions, stopping once `limit` is
reached. `is_unique` returns `true` if the board has exactly one solution.
Both throw on malformed boards.

### Helpers

-   `sudoku.board_string_to_grid(board)` → 9×9 array of characters
-   `sudoku.board_grid_to_string(grid)` → 81-character string
-   `sudoku.print_board(board)` → prints the board to the console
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

## Roadmap / TODO

-   Generate puzzles that target a grade (e.g. "solvable with naked singles only")
-   Extend grading and hints to pairs, pointing and other techniques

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
