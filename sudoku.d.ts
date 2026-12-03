/**
 * Type declarations for @acrazypie/sudoku.js.
 */

/** Named difficulty levels, mapped to target clue counts. */
export type DifficultyName = "easy" | "medium" | "expert" | "master" | "extreme";

/** Seed for reproducible puzzle generation. */
export type Seed = number | string;

/** A single logical move suggested by `hint`. */
export interface Hint {
    /** Cell index in row-major order, 0..80. */
    index: number;
    /** Cell name such as "R5C5". */
    cell: string;
    /** The digit to place, as a one-character string. */
    digit: string;
    technique: "naked-single" | "hidden-single";
}

/** Result of `grade`. */
export interface Grade {
    /**
     * - "trivial": already complete
     * - "naked-single": solved with naked singles only
     * - "hidden-single": solved, but hidden singles were needed
     * - "advanced": singles get stuck; harder techniques are needed
     * - "invalid": the board has no solution
     */
    level: "trivial" | "naked-single" | "hidden-single" | "advanced" | "invalid";
    /** Number of cells filled by singles. */
    steps: number;
}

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
}

declare const sudoku: Sudoku;
export default sudoku;

export const DIGITS: Sudoku["DIGITS"];
export const BLANK_CHAR: Sudoku["BLANK_CHAR"];
export const BLANK_BOARD: Sudoku["BLANK_BOARD"];
export const MIN_GIVENS: Sudoku["MIN_GIVENS"];
export const DIFFICULTY: Sudoku["DIFFICULTY"];
export const generate: Sudoku["generate"];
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
