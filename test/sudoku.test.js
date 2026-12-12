const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const sudoku = require("../sudoku.js");

// Wikipedia example puzzle and its unique solution
const PUZZLE =
    "53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79";
const SOLUTION =
    "534678912672195348198342567859761423426853791713924856961537284287419635345286179";

const givens = (board) => [...board].filter((c) => c !== ".").length;

describe("validateBoard", () => {
    test("accepts a well-formed puzzle", () => {
        assert.equal(sudoku.validateBoard(PUZZLE), true);
    });

    test("accepts an empty board", () => {
        assert.equal(sudoku.validateBoard(sudoku.BLANK_BOARD), true);
    });

    test("accepts 0 as an empty cell", () => {
        assert.equal(sudoku.validateBoard(PUZZLE.replaceAll(".", "0")), true);
    });

    test("rejects wrong length", () => {
        assert.match(sudoku.validateBoard(PUZZLE.slice(1)), /Invalid board size/);
    });

    test("rejects invalid characters", () => {
        const bad = "x" + PUZZLE.slice(1);
        assert.match(sudoku.validateBoard(bad), /Invalid board character.*index 0/);
    });

    test("rejects duplicate digits in a row", () => {
        // two 5s in row 1
        const bad = "55" + PUZZLE.slice(2);
        assert.match(sudoku.validateBoard(bad), /Conflict: digit 5 .*row 1/);
    });

    test("rejects duplicate digits in a column", () => {
        // 5 at R1C1 and R4C1: same column, different rows and boxes
        const bad = "5" + ".".repeat(26) + "5" + ".".repeat(53);
        assert.match(sudoku.validateBoard(bad), /Conflict: digit 5 .*column 1/);
    });

    test("rejects duplicate digits in a box", () => {
        // 5 at R1C1 and R2C2: same box, different rows and columns
        const bad = "5" + ".".repeat(9) + "5" + ".".repeat(70);
        assert.match(sudoku.validateBoard(bad), /Conflict: digit 5 .*box 1/);
    });

    test("rejects non-string input", () => {
        assert.match(sudoku.validateBoard(null), /must be a string|Empty/);
        assert.match(sudoku.validateBoard(12345), /must be a string/);
    });
});

describe("validateSolution", () => {
    test("accepts a complete valid grid", () => {
        assert.equal(sudoku.validateSolution(SOLUTION), true);
    });

    test("rejects a puzzle with blanks", () => {
        assert.match(sudoku.validateSolution(PUZZLE), /incomplete/);
    });

    test("rejects a full grid with a conflict", () => {
        const bad = "11" + SOLUTION.slice(2);
        assert.match(sudoku.validateSolution(bad), /Conflict/);
    });
});

describe("solve", () => {
    test("solves the example puzzle", () => {
        assert.equal(sudoku.solve(PUZZLE), SOLUTION);
    });

    test("returns false for a board with no solution", () => {
        // Row 1 holds 1-8 and column 9 holds a 9 below it, so R1C9 has no candidate.
        // Add more non-conflicting clues from the known solution to reach MIN_GIVENS.
        let board = "12345678." + ".".repeat(72);
        board = board.slice(0, 17) + "9" + board.slice(18); // R2C9 = 9
        for (let i = 27; i < 81 && givens(board) < sudoku.MIN_GIVENS; i++) {
            const candidate = board.slice(0, i) + SOLUTION[i] + board.slice(i + 1);
            if (sudoku.validateBoard(candidate) === true) board = candidate;
        }
        assert.ok(givens(board) >= sudoku.MIN_GIVENS);
        assert.equal(sudoku.solve(board), false);
    });

    test("throws on too few givens", () => {
        assert.throws(() => sudoku.solve("1" + ".".repeat(80)), /Too few givens/);
    });

    test("throws on a malformed board", () => {
        assert.throws(() => sudoku.solve("abc"), /Invalid board size/);
    });
});

describe("solution counting", () => {
    test("isUnique is true for the example puzzle", () => {
        assert.equal(sudoku.isUnique(PUZZLE), true);
    });

    test("isUnique is false for an empty board", () => {
        assert.equal(sudoku.isUnique(sudoku.BLANK_BOARD), false);
    });

    test("countSolutions stops at the limit", () => {
        assert.equal(sudoku.countSolutions(sudoku.BLANK_BOARD, 2), 2);
        assert.equal(sudoku.countSolutions(PUZZLE, 5), 1);
    });
});

describe("generate", () => {
    for (const [name, grade] of Object.entries(sudoku.DIFFICULTY)) {
        test(`${name} puzzle is valid, unique and has grade ${grade}`, () => {
            for (let k = 0; k < 5; k++) {
                const puzzle = sudoku.generate(name, true, k);
                assert.equal(puzzle.length, 81);
                assert.equal(sudoku.validateBoard(puzzle), true);
                assert.equal(sudoku.isUnique(puzzle), true);
                assert.equal(sudoku.grade(puzzle).level, grade);
            }
        });
    }

    test("level names reject unique=false", () => {
        assert.throws(() => sudoku.generate("easy", false), /unique=false/);
    });

    test("the generated puzzle is solvable to a valid solution", () => {
        const puzzle = sudoku.generate("medium");
        const solved = sudoku.solve(puzzle);
        assert.equal(sudoku.validateSolution(solved), true);
        for (let i = 0; i < 81; i++) {
            if (puzzle[i] !== ".") assert.equal(puzzle[i], solved[i]);
        }
    });

    test("numeric difficulty sets the number of givens when unique is false", () => {
        assert.equal(givens(sudoku.generate(40, false)), 40);
        assert.equal(givens(sudoku.generate(81, false)), 81);
    });

    test("default difficulty is easy", () => {
        assert.equal(sudoku.grade(sudoku.generate()).level, sudoku.DIFFICULTY.easy);
    });

    test("rejects unknown difficulty names", () => {
        assert.throws(() => sudoku.generate("impossible"), /Unknown difficulty/);
    });

    test("rejects non-integer difficulty", () => {
        assert.throws(() => sudoku.generate(4.5), TypeError);
    });
});

describe("seeded generation", () => {
    test("the same seed gives the same puzzle", () => {
        assert.equal(
            sudoku.generate("expert", true, 42),
            sudoku.generate("expert", true, 42)
        );
    });

    test("string seeds are deterministic", () => {
        assert.equal(
            sudoku.generate("medium", true, "daily-2026-12-03"),
            sudoku.generate("medium", true, "daily-2026-12-03")
        );
    });

    test("different seeds give different puzzles", () => {
        const puzzles = new Set(
            [1, 2, 3, 4, 5].map((seed) => sudoku.generate("medium", true, seed))
        );
        assert.equal(puzzles.size, 5);
    });

    test("seeded puzzles are still valid and unique", () => {
        const puzzle = sudoku.generate("master", true, 7);
        assert.equal(sudoku.validateBoard(puzzle), true);
        assert.equal(sudoku.isUnique(puzzle), true);
    });

    test("unseeded generation is still random", () => {
        assert.notEqual(sudoku.generate("easy"), sudoku.generate("easy"));
    });

    test("rejects seeds that are not numbers or strings", () => {
        assert.throws(() => sudoku.generate("easy", true, {}), TypeError);
        assert.throws(() => sudoku.generate("easy", true, NaN), TypeError);
    });
});

// A board with no solution: R1C9 has no candidate left
const UNSOLVABLE =
    (() => {
        let board = "12345678." + ".".repeat(72);
        board = board.slice(0, 17) + "9" + board.slice(18);
        for (let i = 27; i < 81 && givens(board) < sudoku.MIN_GIVENS; i++) {
            const candidate = board.slice(0, i) + SOLUTION[i] + board.slice(i + 1);
            if (sudoku.validateBoard(candidate) === true) board = candidate;
        }
        return board;
    })();

describe("hint", () => {
    test("suggests a correct naked single for the example puzzle", () => {
        assert.deepEqual(sudoku.hint(PUZZLE), {
            index: 40,
            cell: "R5C5",
            digit: "5",
            technique: "naked-single",
        });
    });

    test("every hint agrees with the solution", () => {
        for (let seed = 0; seed < 50; seed++) {
            const puzzle = sudoku.generate(42, true, seed);
            const solved = sudoku.solve(puzzle);
            const h = sudoku.hint(puzzle);
            assert.ok(h, "42-given puzzles should have a single-step hint");
            assert.equal(solved[h.index], h.digit);
            assert.equal(puzzle[h.index], ".");
        }
    });

    test("returns null for a complete board", () => {
        assert.equal(sudoku.hint(SOLUTION), null);
    });

    test("returns null when only harder techniques apply", () => {
        const hard =
            "8..........36......7..9.2...5...7.......457.....1...3...1....68..85...1..9....4..";
        assert.equal(sudoku.hint(hard), null);
    });

    test("returns false for a board with no solution", () => {
        assert.equal(sudoku.hint(UNSOLVABLE), false);
    });

    test("throws on a malformed board", () => {
        assert.throws(() => sudoku.hint("nope"), /Invalid board size/);
    });
});

describe("grade", () => {
    test("a complete board is trivial", () => {
        assert.deepEqual(sudoku.grade(SOLUTION), { level: "trivial", steps: 0 });
    });

    test("the example puzzle is solvable with naked singles alone", () => {
        assert.deepEqual(sudoku.grade(PUZZLE), {
            level: "naked-single",
            steps: 51,
        });
    });

    test("a puzzle that needs hidden singles is graded as such", () => {
        const puzzle = sudoku.generate("medium", true, 1);
        assert.equal(sudoku.grade(puzzle).level, "hidden-single");
    });

    test("no logical technique applies, so the grade is advanced", () => {
        const hard =
            "8..........36......7..9.2...5...7.......457.....1...3...1....68..85...1..9....4..";
        assert.deepEqual(sudoku.grade(hard), { level: "advanced", steps: 0 });
    });

    test("a board with no solution is graded as invalid", () => {
        assert.equal(sudoku.grade(UNSOLVABLE).level, "invalid");
    });
});

// Fill in placement hints until the next hint is an elimination (or none is left).
function advanceToElimination(puzzle) {
    let board = puzzle;
    let h = sudoku.hint(board);
    while (h && h.index !== undefined) {
        board = board.slice(0, h.index) + h.digit + board.slice(h.index + 1);
        h = sudoku.hint(board);
    }
    return { board, hint: h };
}

describe("pointing and naked pairs", () => {
    test("hint suggests a pointing elimination once singles run out", () => {
        const puzzle = sudoku.generateByGrade("pointing", 1);
        const solved = sudoku.solve(puzzle);
        const { board, hint: h } = advanceToElimination(puzzle);
        assert.equal(h.technique, "pointing");
        assert.ok(h.eliminations.length > 0);
        for (const e of h.eliminations) {
            assert.notEqual(solved[e.index], e.digit, `${e.cell} cannot be ${e.digit}`);
            assert.equal(board[e.index], ".");
        }
    });

    test("eliminations from a naked-pair puzzle are sound", () => {
        const puzzle = sudoku.generateByGrade("naked-pair", 1);
        const solved = sudoku.solve(puzzle);
        const { hint: h } = advanceToElimination(puzzle);
        assert.ok(h, "a naked-pair puzzle should reach an elimination hint");
        for (const e of h.eliminations) {
            assert.notEqual(solved[e.index], e.digit);
        }
    });

    test("grade reports pointing and naked-pair when needed", () => {
        assert.equal(sudoku.grade(sudoku.generateByGrade("pointing", 1)).level, "pointing");
        assert.equal(sudoku.grade(sudoku.generateByGrade("naked-pair", 1)).level, "naked-pair");
    });
});

// Boards where singles have run out and the first elimination is one of the
// 2.4.0 techniques (found by searching generated puzzles). The board strings
// are the puzzle after all placements from singles.
const HIDDEN_PAIR_BOARD =
    "..34..1.2126793485....2.7.3357.4.618214586937689317254..2....41.......79931874526";
const X_WING_BOARD =
    "81.7......9..2...3.5.9..4..16...274...8.7.6...75.9...1.8..69..2.3.2.89.....5.78..";

describe("hidden pairs and X-wings", () => {
    test("hint suggests a sound hidden-pair elimination", () => {
        const solved = sudoku.solve(HIDDEN_PAIR_BOARD);
        const h = sudoku.hint(HIDDEN_PAIR_BOARD);
        assert.equal(h.technique, "hidden-pair");
        assert.ok(h.eliminations.length > 0);
        for (const e of h.eliminations) {
            assert.notEqual(solved[e.index], e.digit, `${e.cell} cannot be ${e.digit}`);
            assert.equal(HIDDEN_PAIR_BOARD[e.index], ".");
        }
    });

    test("hint suggests a sound X-wing elimination", () => {
        const solved = sudoku.solve(X_WING_BOARD);
        const h = sudoku.hint(X_WING_BOARD);
        assert.equal(h.technique, "x-wing");
        assert.ok(h.eliminations.length > 0);
        for (const e of h.eliminations) {
            assert.notEqual(solved[e.index], e.digit, `${e.cell} cannot be ${e.digit}`);
        }
    });

    for (const level of ["hidden-pair", "naked-triple", "x-wing"]) {
        test(`${level} puzzles have exactly that grade and a unique solution`, () => {
            const puzzle = sudoku.generateByGrade(level, 1);
            assert.equal(sudoku.validateBoard(puzzle), true);
            assert.equal(sudoku.isUnique(puzzle), true);
            assert.equal(sudoku.grade(puzzle).level, level);
        });
    }
});

describe("generateByGrade", () => {
    for (const level of ["naked-single", "hidden-single", "pointing", "naked-pair", "advanced"]) {
        test(`${level} puzzles have exactly that grade and a unique solution`, () => {
            const puzzle = sudoku.generateByGrade(level, 5);
            assert.equal(sudoku.validateBoard(puzzle), true);
            assert.equal(sudoku.isUnique(puzzle), true);
            assert.equal(sudoku.grade(puzzle).level, level);
        });
    }

    test("is deterministic for a seed", () => {
        assert.equal(
            sudoku.generateByGrade("pointing", "abc"),
            sudoku.generateByGrade("pointing", "abc")
        );
    });

    test("rejects unknown and trivial grades", () => {
        assert.throws(() => sudoku.generateByGrade("easy"), /Unknown grade/);
        assert.throws(() => sudoku.generateByGrade("trivial"), /Unknown grade/);
    });
});

describe("conversions", () => {
    test("grid round-trip", () => {
        const grid = sudoku.boardStringToGrid(PUZZLE);
        assert.equal(grid.length, 9);
        assert.equal(grid[0].length, 9);
        assert.equal(sudoku.boardGridToString(grid), PUZZLE);
    });
});

describe("camelCase API (3.0.0)", () => {
    const camelNames = [
        "generateByGrade",
        "validateBoard",
        "validateSolution",
        "countSolutions",
        "isUnique",
        "boardStringToGrid",
        "boardGridToString",
        "printBoard",
    ];
    const removedSnakeNames = [
        "generate_by_grade",
        "validate_board",
        "validate_solution",
        "count_solutions",
        "is_unique",
        "board_string_to_grid",
        "board_grid_to_string",
        "print_board",
    ];

    for (const name of camelNames) {
        test(`${name} is a function`, () => {
            assert.equal(typeof sudoku[name], "function");
        });
    }

    for (const name of removedSnakeNames) {
        test(`${name} is no longer exported (removed in 3.0.0)`, () => {
            assert.equal(sudoku[name], undefined);
        });
    }

    test("the camelCase functions work", () => {
        assert.equal(sudoku.validateBoard(PUZZLE), true);
        assert.equal(sudoku.validateSolution(SOLUTION), true);
        assert.equal(sudoku.countSolutions(PUZZLE), 1);
        assert.equal(sudoku.isUnique(PUZZLE), true);
        assert.equal(sudoku.boardGridToString(sudoku.boardStringToGrid(PUZZLE)), PUZZLE);
    });

    test("the API object is still frozen", () => {
        assert.ok(Object.isFrozen(sudoku));
    });
});
