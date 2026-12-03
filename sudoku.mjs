// ES module entry point for @acrazypie/sudoku.js.
// Re-exports the CommonJS/UMD implementation in sudoku.js with named exports.
import sudoku from "./sudoku.js";

export const {
    DIGITS,
    BLANK_CHAR,
    BLANK_BOARD,
    MIN_GIVENS,
    DIFFICULTY,
    validate_board,
    validate_solution,
    count_solutions,
    is_unique,
    solve,
    generate,
    board_string_to_grid,
    board_grid_to_string,
    print_board,
} = sudoku;

export default sudoku;
