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
    const MAX_GENERATION_ATTEMPTS = 300;

    // Number of givens for each named difficulty level.
    const DIFFICULTY = Object.freeze({
        easy: 62,
        medium: 52,
        expert: 42,
        master: 32,
        extreme: 22,
    });

    // Grade levels, ordered from easiest to hardest.
    const GRADE_RANK = Object.freeze({
        trivial: 0,
        "naked-single": 1,
        "hidden-single": 2,
        pointing: 3,
        "naked-pair": 4,
        "hidden-pair": 5,
        "naked-triple": 6,
        "x-wing": 7,
        advanced: 8,
    });
    const GRADE_NAMES = Object.freeze(Object.keys(GRADE_RANK));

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
    const ROW_UNITS = 0; // UNITS[0..8]
    const COL_UNITS = 9; // UNITS[9..17]
    const BOX_UNITS = 18; // UNITS[18..26]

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

    function boxIndexOf(index) {
        return Math.floor(Math.floor(index / 9) / 3) * 3 + Math.floor((index % 9) / 3);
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

    // Math.random when no seed is given; otherwise a seeded generator.
    function makeRng(seed) {
        if (seed === undefined || seed === null) return Math.random;
        const isSeed =
            typeof seed === "string" ||
            (typeof seed === "number" && Number.isFinite(seed));
        if (!isSeed) {
            throw new TypeError("Seed must be a finite number or a string.");
        }
        return createRng(seed);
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

        const rng = makeRng(seed);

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

    /**
     * Generate a unique puzzle whose grade is exactly `level`, i.e. the
     * hardest technique needed to solve it is `level`. Accepted levels are
     * "naked-single", "hidden-single", "pointing", "naked-pair", "hidden-pair",
     * "naked-triple", "x-wing" and "advanced".
     * Clues are removed only while the puzzle stays unique and no harder than
     * `level`. Throws if no puzzle with that grade is found.
     *
     * @param {string} level target grade (see grade())
     * @param {number|string} [seed] optional seed, as for generate()
     * @returns {string} an 81-character puzzle string
     */
    sudoku.generate_by_grade = function (level, seed) {
        const limit = GRADE_RANK[level];
        if (typeof limit !== "number" || level === "trivial") {
            throw new Error(
                "Unknown grade '" +
                    level +
                    "'. Use one of: " +
                    GRADE_NAMES.filter((g) => g !== "trivial").join(", ") +
                    "."
            );
        }

        const rng = makeRng(seed);
        for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt++) {
            const solution = search(new Uint8Array(SIZE), 1, rng).solution;
            const puzzle = Uint8Array.from(solution);

            for (const idx of shuffle([...Array(SIZE).keys()], rng)) {
                const saved = puzzle[idx];
                puzzle[idx] = 0;
                const keep =
                    search(puzzle, 2, null).count === 1 &&
                    gradeValues(puzzle).rank <= limit;
                if (!keep) puzzle[idx] = saved;
            }

            const board = format(puzzle);
            if (gradeValues(puzzle).level === level) return board;
        }
        throw new Error(
            "Could not generate a '" + level + "' puzzle. Try another seed."
        );
    };

    // -------------------------
    // Logical steps: candidate elimination and placement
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

    // Place `digit` in cell `index` and remove it from the peers' candidates.
    // Keeps any other eliminations already recorded in `masks`.
    function applyPlacement(values, masks, index, digit) {
        values[index] = digit;
        masks[index] = 0;
        for (const p of PEERS[index]) masks[p] &= ~(1 << digit);
    }

    // Naked single (cell with one candidate) or hidden single (digit with one
    // possible place in a unit). Returns { index, digit, technique } or null.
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

    // Pointing and claiming (box-line reduction). If a digit's candidates in a
    // box all lie in one row or column, remove it from the rest of that line
    // (pointing). If a digit's candidates in a row or column all lie in one
    // box, remove it from the rest of that box (claiming).
    // Returns { technique, eliminations: [{ index, digit }] } or null.
    function findPointing(values, masks) {
        for (let b = BOX_UNITS; b < BOX_UNITS + 9; b++) {
            const box = UNITS[b];
            for (let d = 1; d <= 9; d++) {
                const bit = 1 << d;
                const cells = box.filter((i) => !values[i] && masks[i] & bit);
                if (cells.length < 2) continue;

                const rows = new Set(cells.map((i) => Math.floor(i / 9)));
                const cols = new Set(cells.map((i) => i % 9));
                let line = null;
                if (rows.size === 1) line = UNITS[ROW_UNITS + [...rows][0]];
                else if (cols.size === 1) line = UNITS[COL_UNITS + [...cols][0]];
                if (!line) continue;

                const eliminations = line
                    .filter((i) => !box.includes(i) && !values[i] && masks[i] & bit)
                    .map((i) => ({ index: i, digit: d }));
                if (eliminations.length) {
                    return { technique: "pointing", eliminations };
                }
            }
        }

        for (let u = 0; u < BOX_UNITS; u++) {
            const line = UNITS[u];
            for (let d = 1; d <= 9; d++) {
                const bit = 1 << d;
                const cells = line.filter((i) => !values[i] && masks[i] & bit);
                if (cells.length < 2) continue;

                const boxes = new Set(cells.map(boxIndexOf));
                if (boxes.size !== 1) continue;
                const box = UNITS[BOX_UNITS + [...boxes][0]];

                const eliminations = box
                    .filter((i) => !line.includes(i) && !values[i] && masks[i] & bit)
                    .map((i) => ({ index: i, digit: d }));
                if (eliminations.length) {
                    return { technique: "pointing", eliminations };
                }
            }
        }
        return null;
    }

    // Naked pair: two cells in a unit with the same two candidates. Those two
    // digits can be removed from every other cell in the unit.
    // Returns { technique, eliminations: [{ index, digit }] } or null.
    function findNakedPair(values, masks) {
        for (const unit of UNITS) {
            const cells = unit.filter((i) => !values[i] && popcount(masks[i]) === 2);
            for (let a = 0; a < cells.length; a++) {
                for (let b = a + 1; b < cells.length; b++) {
                    const pair = masks[cells[a]];
                    if (masks[cells[b]] !== pair) continue;

                    const eliminations = [];
                    for (const i of unit) {
                        if (i === cells[a] || i === cells[b]) continue;
                        if (values[i] || !(masks[i] & pair)) continue;
                        for (const d of digitsOf(masks[i] & pair)) {
                            eliminations.push({ index: i, digit: d });
                        }
                    }
                    if (eliminations.length) {
                        return { technique: "naked-pair", eliminations };
                    }
                }
            }
        }
        return null;
    }

    // Hidden pair: two digits whose only places in a unit are the same two
    // cells. Those cells can hold nothing but the two digits, so any other
    // candidate in them is removed. Returns { technique, eliminations } or null.
    function findHiddenPair(values, masks) {
        for (const unit of UNITS) {
            const placesOf = [];
            for (let d = 1; d <= 9; d++) {
                const bit = 1 << d;
                placesOf[d] = unit.filter((i) => !values[i] && masks[i] & bit);
            }
            for (let d1 = 1; d1 <= 9; d1++) {
                if (placesOf[d1].length !== 2) continue;
                for (let d2 = d1 + 1; d2 <= 9; d2++) {
                    const p1 = placesOf[d1];
                    const p2 = placesOf[d2];
                    if (p2.length !== 2 || p1[0] !== p2[0] || p1[1] !== p2[1]) continue;

                    const keep = (1 << d1) | (1 << d2);
                    const eliminations = [];
                    for (const i of p1) {
                        for (const d of digitsOf(masks[i] & ~keep)) {
                            eliminations.push({ index: i, digit: d });
                        }
                    }
                    if (eliminations.length) {
                        return { technique: "hidden-pair", eliminations };
                    }
                }
            }
        }
        return null;
    }

    // Naked triple: three cells in a unit whose candidates together use only
    // three digits. Those digits can be removed from the other cells in the
    // unit. Returns { technique, eliminations } or null.
    function findNakedTriple(values, masks) {
        for (const unit of UNITS) {
            const cells = unit.filter(
                (i) => !values[i] && popcount(masks[i]) >= 2 && popcount(masks[i]) <= 3
            );
            for (let a = 0; a < cells.length; a++) {
                for (let b = a + 1; b < cells.length; b++) {
                    for (let c = b + 1; c < cells.length; c++) {
                        const union = masks[cells[a]] | masks[cells[b]] | masks[cells[c]];
                        if (popcount(union) !== 3) continue;

                        const trio = [cells[a], cells[b], cells[c]];
                        const eliminations = [];
                        for (const i of unit) {
                            if (trio.includes(i) || values[i] || !(masks[i] & union)) continue;
                            for (const d of digitsOf(masks[i] & union)) {
                                eliminations.push({ index: i, digit: d });
                            }
                        }
                        if (eliminations.length) {
                            return { technique: "naked-triple", eliminations };
                        }
                    }
                }
            }
        }
        return null;
    }

    // X-wing: for one digit, two rows whose only places are the same two
    // columns (or two columns whose only places are the same two rows). The
    // digit must go to one of those cells in each line, so it can be removed
    // from the rest of those two columns (or rows).
    // Returns { technique, eliminations } or null.
    function findXWing(values, masks) {
        for (let d = 1; d <= 9; d++) {
            const bit = 1 << d;
            for (const orientation of ["rows", "cols"]) {
                // lineOf(k) gives the 9 cell indices of line k; crossOf(i) gives
                // the line-position of cell i (its column for rows, row for cols).
                const lineOf = (k) =>
                    orientation === "rows"
                        ? UNITS[ROW_UNITS + k]
                        : UNITS[COL_UNITS + k];
                const crossOf = (i) =>
                    orientation === "rows" ? i % 9 : Math.floor(i / 9);

                const places = [];
                for (let k = 0; k < 9; k++) {
                    places[k] = lineOf(k).filter((i) => !values[i] && masks[i] & bit);
                }
                for (let a = 0; a < 9; a++) {
                    if (places[a].length !== 2) continue;
                    for (let b = a + 1; b < 9; b++) {
                        if (places[b].length !== 2) continue;
                        const x1 = crossOf(places[a][0]);
                        const x2 = crossOf(places[a][1]);
                        if (crossOf(places[b][0]) !== x1 || crossOf(places[b][1]) !== x2) continue;

                        const eliminations = [];
                        for (let k = 0; k < 9; k++) {
                            if (k === a || k === b) continue;
                            for (const cross of [x1, x2]) {
                                const i =
                                    orientation === "rows" ? k * 9 + cross : cross * 9 + k;
                                if (!values[i] && masks[i] & bit) {
                                    eliminations.push({ index: i, digit: d });
                                }
                            }
                        }
                        if (eliminations.length) {
                            return { technique: "x-wing", eliminations };
                        }
                    }
                }
            }
        }
        return null;
    }

    // Next logical step: a placement from singles if any, otherwise an
    // elimination from the first technique (in difficulty order) that applies.
    // Returns null if none applies.
    function findStep(values, masks) {
        return (
            findSingle(values, masks) ||
            findPointing(values, masks) ||
            findNakedPair(values, masks) ||
            findHiddenPair(values, masks) ||
            findNakedTriple(values, masks) ||
            findXWing(values, masks) ||
            null
        );
    }

    // Grade computed on candidate-level values. Applies logical steps until
    // none apply. `rank` and `level` report the hardest technique used.
    function gradeValues(input) {
        const values = Uint8Array.from(input); // work on a copy
        const masks = candidateMasks(values);
        let steps = 0;
        let rank = GRADE_RANK.trivial;

        for (;;) {
            if (hasDeadEnd(values, masks)) {
                return { level: "invalid", rank: Infinity, steps };
            }
            const step = findStep(values, masks);
            if (!step) break;

            steps++;
            if (step.eliminations) {
                for (const e of step.eliminations) masks[e.index] &= ~(1 << e.digit);
            } else {
                applyPlacement(values, masks, step.index, step.digit);
            }
            rank = Math.max(rank, GRADE_RANK[step.technique]);
        }

        if (values.every((v) => v !== 0)) {
            return { level: GRADE_NAMES[rank], rank, steps };
        }
        return { level: "advanced", rank: GRADE_RANK.advanced, steps };
    }

    /**
     * Suggest the next logical move for `board`.
     *
     * A placement hint is { index, cell, digit, technique } with technique
     * "naked-single" or "hidden-single". An elimination hint is
     * { technique, eliminations } with technique "pointing", "naked-pair",
     * "hidden-pair", "naked-triple" or "x-wing"
     * and eliminations as a list of { index, cell, digit } candidates that
     * can be removed. Returns `null` if the board is complete or needs a
     * harder technique, and `false` if the board has no solution.
     */
    sudoku.hint = function (board) {
        assertValid(board);
        const values = parse(board);
        const masks = candidateMasks(values);
        if (hasDeadEnd(values, masks)) return false;

        const step = findStep(values, masks);
        if (!step) return null;

        if (step.eliminations) {
            return {
                technique: step.technique,
                eliminations: step.eliminations.map((e) => ({
                    index: e.index,
                    cell: cellName(e.index),
                    digit: String(e.digit),
                })),
            };
        }
        return {
            index: step.index,
            cell: cellName(step.index),
            digit: String(step.digit),
            technique: step.technique,
        };
    };

    /**
     * Grade how hard `board` is to solve logically. Applies naked singles,
     * hidden singles, pointing (box-line reduction), naked pairs, hidden
     * pairs, naked triples and X-wings until none apply, and reports the
     * hardest technique needed:
     *   "trivial"       - the board is already complete
     *   "naked-single"  - solved using naked singles only
     *   "hidden-single" - hidden singles were needed
     *   "pointing"      - pointing / claiming was needed
     *   "naked-pair"    - naked pairs were needed
     *   "hidden-pair"   - hidden pairs were needed
     *   "naked-triple"  - naked triples were needed
     *   "x-wing"        - X-wings were needed
     *   "advanced"      - no technique above can finish the board
     *   "invalid"       - the board has no solution
     * `steps` is the number of logical steps applied.
     * @returns {{level: string, steps: number}}
     */
    sudoku.grade = function (board) {
        assertValid(board);
        const { level, steps } = gradeValues(parse(board));
        return { level, steps };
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

    // camelCase aliases (2.3.0). Each is the same function as its snake_case name.
    sudoku.generateByGrade = sudoku.generate_by_grade;
    sudoku.validateBoard = sudoku.validate_board;
    sudoku.validateSolution = sudoku.validate_solution;
    sudoku.countSolutions = sudoku.count_solutions;
    sudoku.isUnique = sudoku.is_unique;
    sudoku.boardStringToGrid = sudoku.board_string_to_grid;
    sudoku.boardGridToString = sudoku.board_grid_to_string;
    sudoku.printBoard = sudoku.print_board;

    return Object.freeze(sudoku);
});
