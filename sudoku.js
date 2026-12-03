/*
    sudoku.js
    ---------
    A 9x9 Sudoku generator, solver and validator.

    Works as:
    - a CommonJS module:  const sudoku = require("@acrazypie/sudoku.js");
    - an ES module:       import sudoku from "@acrazypie/sudoku.js";
                          (or named imports from the ESM wrapper sudoku.mjs)
    - an AMD module, or a browser global (`window.sudoku`).

    Boards are 81-character strings in row-major order (A1..I9).
    Empty cells are "." (a "0" is also accepted as an empty cell on input).

    Originally based on robatron/sudoku.js (https://github.com/robatron/sudoku.js).
    MIT License.
*/

(function (root, factory) {
    if (typeof module === "object" && module.exports) {
        // CommonJS / Node
        module.exports = factory();
    } else if (typeof define === "function" && define.amd) {
        // AMD / RequireJS
        define([], factory);
    } else {
        // Browser global
        root.sudoku = factory();
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";

    const SIZE = 81;
    const DIGITS = "123456789";
    const BLANK_CHAR = ".";
    const MIN_GIVENS = 17; // fewest clues any unique 9x9 puzzle can have
    const ALL_DIGITS_MASK = 0b1111111110; // bit d (1..9) set = digit d allowed

    // Number of givens for each named difficulty level.
    const DIFFICULTY = Object.freeze({
        easy: 62,
        medium: 52,
        expert: 42,
        master: 32,
        extreme: 22,
    });

    // -------------------------
    // Geometry: 27 units (9 rows, 9 columns, 9 boxes) and peer lists
    // -------------------------
    const UNITS = [];
    for (let r = 0; r < 9; r++) {
        UNITS.push([...Array(9).keys()].map((c) => r * 9 + c));
    }
    for (let c = 0; c < 9; c++) {
        UNITS.push([...Array(9).keys()].map((r) => r * 9 + c));
    }
    for (let br = 0; br < 3; br++) {
        for (let bc = 0; bc < 3; bc++) {
            const unit = [];
            for (let i = 0; i < 3; i++) {
                for (let j = 0; j < 3; j++) {
                    unit.push((br * 3 + i) * 9 + (bc * 3 + j));
                }
            }
            UNITS.push(unit);
        }
    }

    const PEERS = Array.from({ length: SIZE }, (_, i) => {
        const peers = new Set();
        for (const unit of UNITS) {
            if (unit.includes(i)) {
                for (const p of unit) if (p !== i) peers.add(p);
            }
        }
        return [...peers];
    });

    // -------------------------
    // Small helpers
    // -------------------------
    function cellName(index) {
        return "R" + (Math.floor(index / 9) + 1) + "C" + (index % 9 + 1);
    }

    function unitName(n) {
        if (n < 9) return "row " + (n + 1);
        if (n < 18) return "column " + (n - 8);
        return "box " + (n - 17);
    }

    function shuffle(arr, rng = Math.random) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    // 32-bit FNV-1a hash of a string, used to turn text seeds into numbers
    function hashString(str) {
        let h = 0x811c9dc5;
        for (const ch of str) {
            h ^= ch.codePointAt(0);
            h = Math.imul(h, 0x01000193);
        }
        return h >>> 0;
    }

    // Seeded pseudo-random generator (mulberry32). Returns a function that
    // yields floats in [0, 1), the same sequence for the same seed.
    function createRng(seed) {
        let state = typeof seed === "string" ? hashString(seed) : seed >>> 0;
        return function () {
            state = (state + 0x6d2b79f5) >>> 0;
            let t = state;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function popcount(mask) {
        let n = 0;
        for (let m = mask; m; m &= m - 1) n++;
        return n;
    }

    function digitsOf(mask) {
        const out = [];
        for (let d = 1; d <= 9; d++) if (mask & (1 << d)) out.push(d);
        return out;
    }

    function isBlank(ch) {
        return ch === BLANK_CHAR || ch === "0";
    }

    // Board string -> Uint8Array (0 = empty). Input must already be valid.
    function parse(board) {
        const values = new Uint8Array(SIZE);
        for (let i = 0; i < SIZE; i++) {
            values[i] = isBlank(board[i]) ? 0 : board.charCodeAt(i) - 48;
        }
        return values;
    }

    // Uint8Array (0 = empty) -> board string
    function format(values) {
        let s = "";
        for (let i = 0; i < SIZE; i++) {
            s += values[i] ? String.fromCharCode(48 + values[i]) : BLANK_CHAR;
        }
        return s;
    }

    // Bitmask of digits that could still be placed in cell `i`.
    function candidateMask(values, i) {
        let used = 0;
        const peers = PEERS[i];
        for (let k = 0; k < peers.length; k++) {
            used |= 1 << values[peers[k]];
        }
        return ALL_DIGITS_MASK & ~used;
    }

    // Depth-first search over a copy of `values`.
    // Always branches on the empty cell with the fewest candidates.
    // Stops once `limit` solutions were found. If `rng` is given, candidate
    // digits are tried in a random order drawn from it.
    // Returns { count, solution } where solution is the first one found (Uint8Array) or null.
    function search(values, limit, rng) {
        const grid = Uint8Array.from(values);
        let count = 0;
        let solution = null;

        function dfs() {
            let best = -1;
            let bestMask = 0;
            let bestCount = 10;

            for (let i = 0; i < SIZE; i++) {
                if (grid[i] !== 0) continue;
                const mask = candidateMask(grid, i);
                const n = popcount(mask);
                if (n === 0) return; // dead end
                if (n < bestCount) {
                    best = i;
                    bestMask = mask;
                    bestCount = n;
                    if (n === 1) break;
                }
            }

            if (best === -1) {
                // every cell filled and consistent
                count++;
                if (!solution) solution = Uint8Array.from(grid);
                return;
            }

            let digits = digitsOf(bestMask);
            if (rng) shuffle(digits, rng);
            for (const d of digits) {
                grid[best] = d;
                dfs();
                grid[best] = 0;
                if (count >= limit) return;
            }
        }

        dfs();
        return { count, solution };
    }

    // -------------------------
    // Public API
    // -------------------------
    const sudoku = {};

    sudoku.DIGITS = DIGITS;
    sudoku.BLANK_CHAR = BLANK_CHAR;
    sudoku.BLANK_BOARD = BLANK_CHAR.repeat(SIZE);
    sudoku.MIN_GIVENS = MIN_GIVENS;
    sudoku.DIFFICULTY = DIFFICULTY;

    /**
     * Check that `board` is a well-formed 81-character board whose clues do
     * not contradict each other (no digit repeated in a row, column or box).
     * Returns `true` if valid, otherwise a string describing the problem.
     */
    sudoku.validate_board = function (board) {
        if (typeof board !== "string") return "Board must be a string.";
        if (board.length === 0) return "Empty board";
        if (board.length !== SIZE) {
            return (
                "Invalid board size. Board must be exactly " + SIZE + " squares."
            );
        }

        for (let i = 0; i < SIZE; i++) {
            const ch = board[i];
            if (!isBlank(ch) && !DIGITS.includes(ch)) {
                return (
                    "Invalid board character encountered at index " +
                    i +
                    ": " +
                    ch
                );
            }
        }

        for (let n = 0; n < UNITS.length; n++) {
            const seen = new Map();
            for (const i of UNITS[n]) {
                const ch = board[i];
                if (isBlank(ch)) continue;
                if (seen.has(ch)) {
                    return (
                        "Conflict: digit " +
                        ch +
                        " appears more than once in " +
                        unitName(n) +
                        " (" +
                        cellName(seen.get(ch)) +
                        " and " +
                        cellName(i) +
                        ")"
                    );
                }
                seen.set(ch, i);
            }
        }

        return true;
    };

    /**
     * Check that `board` is a complete, valid solution: every cell is filled
     * and no row, column or box repeats a digit.
     * Returns `true` if valid, otherwise a string describing the problem.
     */
    sudoku.validate_solution = function (board) {
        const report = sudoku.validate_board(board);
        if (report !== true) return report;
        for (let i = 0; i < SIZE; i++) {
            if (isBlank(board[i])) {
                return "Solution is incomplete: " + cellName(i) + " is empty.";
            }
        }
        return true;
    };

    function assertValid(board) {
        const report = sudoku.validate_board(board);
        if (report !== true) throw new Error(report);
    }

    /**
     * Count the solutions of `board`, stopping early once `limit` is reached.
     */
    sudoku.count_solutions = function (board, limit = 2) {
        assertValid(board);
        return search(parse(board), limit, null).count;
    };

    /**
     * True if `board` has exactly one solution.
     */
    sudoku.is_unique = function (board) {
        return sudoku.count_solutions(board, 2) === 1;
    };

    /**
     * Solve `board`. Returns the solved board string, or `false` if the
     * board has no solution. Throws if the board is malformed or has fewer
     * than MIN_GIVENS clues.
     */
    sudoku.solve = function (board) {
        assertValid(board);

        const givens = [...board].filter((ch) => !isBlank(ch)).length;
        if (givens < MIN_GIVENS) {
            throw new Error(
                "Too few givens. Minimum givens is " + MIN_GIVENS + "."
            );
        }

        const { solution } = search(parse(board), 1, null);
        return solution ? format(solution) : false;
    };

    /**
     * Generate a puzzle.
     *
     * @param {string|number} [difficulty="easy"] one of the DIFFICULTY names
     *        (easy, medium, expert, master, extreme) or a number of givens
     *        between MIN_GIVENS and 81.
     * @param {boolean} [unique=true] when true, every removed clue must keep
     *        the puzzle's solution unique. The target number of givens may then
     *        not be reachable, in which case the puzzle keeps more clues.
     * @param {number|string} [seed] optional seed. The same seed, difficulty and
     *        unique flag always produce the same puzzle. Omit it for a random puzzle.
     * @returns {string} an 81-character puzzle string
     */
    sudoku.generate = function (difficulty = "easy", unique = true, seed) {
        let target;
        if (typeof difficulty === "string") {
            if (!Object.prototype.hasOwnProperty.call(DIFFICULTY, difficulty)) {
                throw new Error(
                    "Unknown difficulty '" +
                        difficulty +
                        "'. Use one of: " +
                        Object.keys(DIFFICULTY).join(", ") +
                        ", or a number of givens."
                );
            }
            target = DIFFICULTY[difficulty];
        } else if (Number.isInteger(difficulty)) {
            target = difficulty;
        } else {
            throw new TypeError(
                "Difficulty must be a level name or an integer number of givens."
            );
        }
        target = Math.min(SIZE, Math.max(MIN_GIVENS, target));

        let rng = Math.random;
        if (seed !== undefined && seed !== null) {
            const isSeed =
                typeof seed === "string" ||
                (typeof seed === "number" && Number.isFinite(seed));
            if (!isSeed) {
                throw new TypeError("Seed must be a finite number or a string.");
            }
            rng = createRng(seed);
        }

        // 1) random complete solution
        const solution = search(new Uint8Array(SIZE), 1, rng).solution;

        // 2) remove clues in random order, keeping uniqueness if requested
        const puzzle = Uint8Array.from(solution);
        let givens = SIZE;
        for (const idx of shuffle([...Array(SIZE).keys()], rng)) {
            if (givens <= target) break;

            const saved = puzzle[idx];
            puzzle[idx] = 0;

            if (unique && search(puzzle, 2, null).count !== 1) {
                puzzle[idx] = saved; // removing it made the puzzle ambiguous
                continue;
            }
            givens--;
        }

        return format(puzzle);
    };

    // -------------------------
    // Logical steps: hints and grading (naked and hidden singles)
    // -------------------------
    // Candidate bitmask per cell (0 for filled cells).
    function candidateMasks(values) {
        const masks = new Uint16Array(SIZE);
        for (let i = 0; i < SIZE; i++) {
            masks[i] = values[i] ? 0 : candidateMask(values, i);
        }
        return masks;
    }

    // Some empty cell has no candidate left, so the board cannot be solved.
    function hasDeadEnd(values, masks) {
        for (let i = 0; i < SIZE; i++) {
            if (!values[i] && masks[i] === 0) return true;
        }
        return false;
    }

    // Find one logical step: a naked single (a cell with one candidate) is
    // preferred, then a hidden single (a digit with one place in a unit).
    // Returns { index, digit, technique } or null if neither exists.
    function findSingle(values, masks) {
        for (let i = 0; i < SIZE; i++) {
            if (!values[i] && popcount(masks[i]) === 1) {
                return {
                    index: i,
                    digit: digitsOf(masks[i])[0],
                    technique: "naked-single",
                };
            }
        }
        for (const unit of UNITS) {
            for (let d = 1; d <= 9; d++) {
                let place = -1;
                let count = 0;
                for (const i of unit) {
                    if (!values[i] && masks[i] & (1 << d)) {
                        place = i;
                        count++;
                    }
                }
                if (count === 1) {
                    return { index: place, digit: d, technique: "hidden-single" };
                }
            }
        }
        return null;
    }

    /**
     * Suggest the next logical move for `board`. Returns an object
     * { index, cell, digit, technique } where technique is "naked-single" or
     * "hidden-single", or `null` if the board is complete or needs a harder
     * technique. Returns `false` if the board has no solution.
     */
    sudoku.hint = function (board) {
        assertValid(board);
        const values = parse(board);
        const masks = candidateMasks(values);
        if (hasDeadEnd(values, masks)) return false;

        const step = findSingle(values, masks);
        if (!step) return null;
        return {
            index: step.index,
            cell: cellName(step.index),
            digit: String(step.digit),
            technique: step.technique,
        };
    };

    /**
     * Grade how hard `board` is for logical solving with singles only.
     * Repeatedly applies naked and hidden singles and reports the hardest
     * technique needed:
     *   "trivial"       - the board is already complete
     *   "naked-single"  - solved using naked singles only
     *   "hidden-single" - solved, but hidden singles were needed
     *   "advanced"      - singles get stuck; harder techniques are needed
     *   "invalid"       - the board has no solution
     * `steps` is the number of cells filled by singles.
     * @returns {{level: string, steps: number}}
     */
    sudoku.grade = function (board) {
        assertValid(board);
        const values = parse(board);
        let steps = 0;
        let hardest = null;

        for (;;) {
            const masks = candidateMasks(values);
            if (hasDeadEnd(values, masks)) return { level: "invalid", steps };

            const step = findSingle(values, masks);
            if (!step) break;

            values[step.index] = step.digit;
            steps++;
            if (step.technique === "hidden-single") hardest = "hidden-single";
            else if (hardest === null) hardest = "naked-single";
        }

        if (values.every((v) => v !== 0)) {
            return { level: hardest || "trivial", steps };
        }
        return { level: "advanced", steps };
    };

    // -------------------------
    // Conversions and printing
    // -------------------------
    sudoku.board_string_to_grid = function (board) {
        /* Convert a board string into a 9x9 array of characters */
        const rows = [];
        for (let r = 0; r < 9; r++) {
            rows.push([...board.slice(r * 9, r * 9 + 9)]);
        }
        return rows;
    };

    sudoku.board_grid_to_string = function (grid) {
        /* Convert a 9x9 array of characters into a board string */
        let s = "";
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) s += grid[r][c];
        }
        return s;
    };

    sudoku.print_board = function (board) {
        /* Print a board to the console, with box separators */
        assertValid(board);
        let out = "";
        for (let i = 0; i < SIZE; i++) {
            out += board[i] + " ";
            if (i % 3 === 2) out += " ";
            if (i % 9 === 8) out += "\n";
            if (i % 27 === 26 && i !== SIZE - 1) out += "\n";
        }
        console.log(out);
    };

    return Object.freeze(sudoku);
});
