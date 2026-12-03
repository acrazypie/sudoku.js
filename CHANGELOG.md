# Changelog

All notable changes to **sudoku.js** will be documented in this file.\
This project adheres to *semantic versioning*.

------------------------------------------------------------------------

## Unreleased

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
-   Documentation updates reflecting actual API behavior\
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
    rules, examples, and internal helper notes\
-   Cleaned up import structure in UI integration\
-   Improved highlight behavior for cell selection and prefilled
    numbers\
-   Removed duplicated imports and fixed solution initialization order

### Fixed

-   Incorrect ES module imports\
-   Hover/selection highlight conflicts\
-   Redundant event triggers for prefilled cells\
-   Startup solution computation outside of game start lifecycle

------------------------------------------------------------------------

## 1.0.0 -- Initial Release

### Added

-   Basic Sudoku generator\
-   Sudoku solver using constraint propagation + DFS\
-   Board validation\
-   Candidate logic: `_assign`, `_eliminate`, `_get_candidates_map`\
-   UMD build for browser\
-   Node/CommonJS export\
-   Core constants (`BLANK_BOARD`, `DIGITS`)
