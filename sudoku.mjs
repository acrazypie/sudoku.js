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
    hint,
    grade,
    generate,
    generate_by_grade,
    board_string_to_grid,
    board_grid_to_string,
    print_board,
    // camelCase aliases (2.3.0)
    validateBoard,
    validateSolution,
    countSolutions,
    isUnique,
    generateByGrade,
    boardStringToGrid,
    boardGridToString,
    printBoard,
} = sudoku;

export default sudoku;
