/**
 * Type declarations for @acrazypie/sudoku.js.
 */

/** Named difficulty levels, mapped to target clue counts. */
export type DifficultyName = "easy" | "medium" | "expert" | "master" | "extreme";

/** Seed for reproducible puzzle generation. */
export type Seed = number | string;

/** A cell that a logical move fills with a digit. */
export interface PlacementHint {
    /** Cell index in row-major order, 0..80. */
    index: number;
    /** Cell name such as "R5C5". */
    cell: string;
    /** The digit to place, as a one-character string. */
    digit: string;
    technique: "naked-single" | "hidden-single";
}

/** A candidate that a logical move removes from a cell. */
export interface Elimination {
    index: number;
    cell: string;
    digit: string;
}

/** A logical move that removes candidates instead of placing a digit. */
export interface EliminationHint {
    technique: "pointing" | "naked-pair" | "hidden-pair" | "naked-triple" | "x-wing";
    eliminations: Elimination[];
}

/** A logical move suggested by `hint`. */
export type Hint = PlacementHint | EliminationHint;

/** Grade levels, from easiest to hardest. */
export type GradeLevel =
    | "trivial"
    | "naked-single"
    | "hidden-single"
    | "pointing"
    | "naked-pair"
    | "hidden-pair"
    | "naked-triple"
    | "x-wing"
    | "advanced"
    | "invalid";

/** Result of `grade`. */
export interface Grade {
    /**
     * - "trivial": already complete
     * - "naked-single" / "hidden-single": solved by singles
     * - "pointing": pointing or claiming was needed
     * - "naked-pair": naked pairs were needed
     * - "hidden-pair": hidden pairs were needed
     * - "naked-triple": naked triples were needed
     * - "x-wing": X-wings were needed
     * - "advanced": no technique above can finish the board
     * - "invalid": the board has no solution
     */
    level: GradeLevel;
    /** Number of logical steps applied. */
    steps: number;
}

/** Grades accepted by `generate_by_grade`. */
export type TargetGrade =
    | "naked-single"
    | "hidden-single"
    | "pointing"
    | "naked-pair"
    | "hidden-pair"
    | "naked-triple"
    | "x-wing"
    | "advanced";

export interface Sudoku {
    readonly DIGITS: "123456789";
    readonly BLANK_CHAR: ".";
    readonly BLANK_BOARD: string;
    readonly MIN_GIVENS: number;
    readonly DIFFICULTY: Readonly<Record<DifficultyName, number>>;

    /**
     * Generate a puzzle as an 81-character string. Throws on an unknown
     * difficulty name, a non-integer difficulty or an invalid seed.
     */
    generate(
        difficulty?: DifficultyName | number,
        unique?: boolean,
        seed?: Seed
    ): string;

    /**
     * Generate a unique puzzle whose grade is exactly `level`. Throws if no
     * puzzle with that grade is found; try another seed.
     */
    generate_by_grade(level: TargetGrade, seed?: Seed): string;

    /** Solve a board. Returns the solution, or `false` if there is none. Throws on malformed boards or fewer than MIN_GIVENS clues. */
    solve(board: string): string | false;

    /** `true` if the board is well formed and has no clue conflicts, otherwise a message. */
    validate_board(board: string): true | string;

    /** `true` if the board is a complete, valid solution, otherwise a message. */
    validate_solution(board: string): true | string;

    /** Number of solutions, stopping at `limit`. Throws on malformed boards. */
    count_solutions(board: string, limit?: number): number;

    /** `true` if the board has exactly one solution. Throws on malformed boards. */
    is_unique(board: string): boolean;

    /** Next logical move, `null` if none applies, or `false` if the board has no solution. */
    hint(board: string): Hint | null | false;

    /** Hardest single-based technique needed to solve the board. */
    grade(board: string): Grade;

    board_string_to_grid(board: string): string[][];
    board_grid_to_string(grid: string[][]): string;
    print_board(board: string): void;

    /* camelCase aliases (2.3.0): the same functions as the snake_case names above. */
    generateByGrade: Sudoku["generate_by_grade"];
    validateBoard: Sudoku["validate_board"];
    validateSolution: Sudoku["validate_solution"];
    countSolutions: Sudoku["count_solutions"];
    isUnique: Sudoku["is_unique"];
    boardStringToGrid: Sudoku["board_string_to_grid"];
    boardGridToString: Sudoku["board_grid_to_string"];
    printBoard: Sudoku["print_board"];
}

declare const sudoku: Sudoku;
export default sudoku;

export const DIGITS: Sudoku["DIGITS"];
export const BLANK_CHAR: Sudoku["BLANK_CHAR"];
export const BLANK_BOARD: Sudoku["BLANK_BOARD"];
export const MIN_GIVENS: Sudoku["MIN_GIVENS"];
export const DIFFICULTY: Sudoku["DIFFICULTY"];
export const generate: Sudoku["generate"];
export const generate_by_grade: Sudoku["generate_by_grade"];
export const solve: Sudoku["solve"];
export const validate_board: Sudoku["validate_board"];
export const validate_solution: Sudoku["validate_solution"];
export const count_solutions: Sudoku["count_solutions"];
export const is_unique: Sudoku["is_unique"];
export const hint: Sudoku["hint"];
export const grade: Sudoku["grade"];
export const board_string_to_grid: Sudoku["board_string_to_grid"];
export const board_grid_to_string: Sudoku["board_grid_to_string"];
export const print_board: Sudoku["print_board"];
export const generateByGrade: Sudoku["generateByGrade"];
export const validateBoard: Sudoku["validateBoard"];
export const validateSolution: Sudoku["validateSolution"];
export const countSolutions: Sudoku["countSolutions"];
export const isUnique: Sudoku["isUnique"];
export const boardStringToGrid: Sudoku["boardStringToGrid"];
export const boardGridToString: Sudoku["boardGridToString"];
export const printBoard: Sudoku["printBoard"];
