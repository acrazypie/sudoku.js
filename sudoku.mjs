// ES module entry point for @acrazypie/sudoku.js.
// Re-exports the CommonJS/UMD implementation in sudoku.js with named exports.
import sudoku from "./sudoku.js";

export const {
    DIGITS,
    BLANK_CHAR,
    BLANK_BOARD,
    MIN_GIVENS,
    DIFFICULTY,
    solve,
    hint,
    grade,
    generate,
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
