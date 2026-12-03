import { test } from "node:test";
import assert from "node:assert/strict";
import sudoku, { generate, solve, validate_board } from "../sudoku.mjs";

test("default ESM import exposes the full API", () => {
    assert.equal(typeof sudoku.generate, "function");
    assert.equal(typeof sudoku.solve, "function");
    assert.equal(typeof sudoku.validate_board, "function");
});

test("named ESM exports work", () => {
    const puzzle = generate("easy");
    assert.equal(validate_board(puzzle), true);
    assert.notEqual(solve(puzzle), false);
});
