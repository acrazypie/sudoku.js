import { test } from "node:test";
import assert from "node:assert/strict";
import sudoku, { generate, solve, validateBoard } from "../sudoku.mjs";

test("default ESM import exposes the full API", () => {
    assert.equal(typeof sudoku.generate, "function");
    assert.equal(typeof sudoku.solve, "function");
    assert.equal(typeof sudoku.validateBoard, "function");
});

test("named ESM exports work", () => {
    const puzzle = generate("easy");
    assert.equal(validateBoard(puzzle), true);
    assert.notEqual(solve(puzzle), false);
});

test("named ESM exports include grade, hint and the camelCase API", async () => {
    const mod = await import("../sudoku.mjs");
    for (const name of ["grade", "hint", "generateByGrade", "validateBoard",
        "validateSolution", "countSolutions", "isUnique", "boardStringToGrid",
        "boardGridToString", "printBoard"]) {
        assert.equal(typeof mod[name], "function", name);
    }
    assert.equal(mod.validateBoard, mod.default.validateBoard);
});

test("snake_case names are no longer exported (3.0.0)", async () => {
    const mod = await import("../sudoku.mjs");
    for (const name of ["validate_board", "validate_solution", "count_solutions", "is_unique",
        "generate_by_grade", "board_string_to_grid", "board_grid_to_string", "print_board"]) {
        assert.equal(mod[name], undefined, name);
        assert.equal(mod.default[name], undefined, name);
    }
});
