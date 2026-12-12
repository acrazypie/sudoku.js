# Changelog

All notable changes to **sudoku.js** will be documented in this file.
This project adheres to *semantic versioning*.

------------------------------------------------------------------------

## 3.0.0

### Removed (breaking)

-   The snake_case names from 2.x are gone. Use the camelCase names instead:

    | Removed (2.x)            | Use instead          |
    | ------------------------ | -------------------- |
    | `validate_board`         | `validateBoard`      |
    | `validate_solution`      | `validateSolution`   |
    | `count_solutions`        | `countSolutions`     |
    | `is_unique`              | `isUnique`           |
    | `generate_by_grade`      | `generateByGrade`    |
    | `board_string_to_grid`   | `boardStringToGrid`  |
    | `board_grid_to_string`   | `boardGridToString`  |
    | `print_board`            | `printBoard`         |

-   The same names are removed from the ES module named exports and from the TypeScript declarations.

### Changed (breaking)

-   Named difficulty levels generate a puzzle of a grade instead of a number of clues. `DIFFICULTY` maps each name to its grade:

    | Level     | 2.x target givens | 3.0.0 grade       |
    | --------- | ----------------- | ----------------- |
    | `easy`    | 62                | `naked-single`    |
    | `medium`  | 52                | `hidden-single`   |
    | `expert`  | 42                | `pointing`        |
    | `master`  | 32                | `naked-pair`      |
    | `extreme` | 22                | `advanced`        |

-   Level names always give unique puzzles, so `generate("easy", false)` now throws. A number of givens still works with `unique = false`.
-   `generate(42)` and other numbers keep the old behaviour: a clue count.

### Migration

Rename the calls, for example `sudoku.validate_board(board)` becomes `sudoku.validateBoard(board)`. The functions take the same arguments and return the same values.

------------------------------------------------------------------------

## 2.4.0

### Added

-   Three new logical techniques, applied after naked pairs and before `advanced`, in this order: `hidden-pair`, `naked-triple`, `x-wing`
-   `grade()` reports the new levels `hidden-pair`, `naked-triple` and `x-wing`
-   `hint()` can return elimination hints with technique `hidden-pair`, `naked-triple` or `x-wing`
-   `generateByGrade()` accepts the levels `hidden-pair`, `naked-triple` and `x-wing`

### Changed

-   Puzzles that needed only these techniques used to grade `advanced`; they now grade with the new level. Puzzles that need no technique still grade `advanced`.
-   Generation tries up to 300 candidate puzzles for a target grade, up from 50. This only affects seeds that used to fail; seeds that succeeded still return the same puzzle. The rarer levels need the extra attempts.

------------------------------------------------------------------------

## 2.3.0

### Added

-   camelCase aliases for the API: `generateByGrade`, `validateBoard`, `validateSolution`, `countSolutions`, `isUnique`, `boardStringToGrid`, `boardGridToString`, `printBoard`. Each is the same function as its snake_case name, which still works.
-   Named ES module exports for `hint`, `grade` and `generate_by_grade`, plus the camelCase aliases
-   README: "Difficulty vs grade" section explaining that `difficulty` sets the clue count and `grade` measures logical difficulty
-   README: daily puzzle example, with a fallback when `generateByGrade` finds no puzzle for a seed

### Changed

-   README examples use the camelCase names

------------------------------------------------------------------------

## 2.2.0

### Added

-   `generate_by_grade(level, seed?)`: generates a unique puzzle whose grade is exactly `level` (`naked-single`, `hidden-single`, `pointing`, `naked-pair` or `advanced`)
-   `grade()` now also detects pointing (box-line reduction) and naked pairs; new grade levels `pointing` and `naked-pair`
-   `hint()` can return elimination hints for pointing and naked pairs: `{ technique, eliminations }`

### Changed

-   `grade().steps` counts all logical steps, not only cells filled by singles. Puzzles solved by singles alone report the same number as before.
-   Puzzles that were `advanced` may now grade as `pointing` or `naked-pair`.

## 2.1.0

### Added

-   Optional `seed` argument for `generate()`: the same seed, difficulty and `unique` flag give the same puzzle
-   `hint()`: the next naked or hidden single, with its cell and digit
-   `grade()`: the hardest single-based technique needed to solve a board
-   TypeScript declarations (`sudoku.d.ts`), checked by `npm run test:types`

## 2.0.0

### Added

-   `validate_solution()`, `count_solutions()` and `is_unique()`
-   Clue-conflict detection in `validate_board()` (duplicate digits in a row, column or box)
-   ES module entry point (`sudoku.mjs`) with named exports; `exports` map in `package.json`
-   Node.js test suite (`npm test`, built-in test runner)
-   GitHub Actions workflow that tests and publishes to npm on release
-   Initial changelog structure
-   Documentation updates reflecting actual API behavior
-   Clarified difficulty levels (`easy`, `medium`, `expert`, `master`,
    `extreme`)

### Changed

-   Rewrote the generator and solver on a bitmask-based search; puzzles generate in milliseconds
-   `generate()` throws on unknown difficulty names instead of silently using `easy`
-   Errors from `solve()`, `count_solutions()` and related functions are `Error` objects
-   Removed the non-unique fallback in `generate()`; the generator always returns a uniquely solvable puzzle when `unique` is `true`
-   Removed the stray `export default` that broke the browser script tag and CommonJS loading
-   Removed the unused internal helpers (`_search`, `_count_solutions`, `_logical_solve_candidates`, …); the public API is unchanged
-   Updated `README.md` to describe real generator behavior, validation
    rules, examples, and internal helper notes

### Fixed

-   Incorrect ES module imports

------------------------------------------------------------------------

## 1.0.0 -- Initial Release

### Added

-   Basic Sudoku generator
-   Sudoku solver using constraint propagation + DFS
-   Board validation
-   Candidate logic: `_assign`, `_eliminate`, `_get_candidates_map`
-   UMD build for browser
-   Node/CommonJS export
-   Core constants (`BLANK_BOARD`, `DIGITS`)
