/**
 * Type declarations for @acrazypie/sudoku.js.
 */

/** Named difficulty levels. Each generates a puzzle of the grade in `DIFFICULTY`. */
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

/** Grades accepted by `generateByGrade`. */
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
    /** The grade each named difficulty level generates. */
    readonly DIFFICULTY: Readonly<Record<DifficultyName, TargetGrade>>;

    /**
     * Generate a puzzle as an 81-character string. A level name gives a unique
     * puzzle of that level's grade (see DIFFICULTY); a number gives that many
     * givens. Throws on an unknown difficulty name, a non-integer difficulty,
     * unique=false with a level name, or an invalid seed.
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
    generateByGrade(level: TargetGrade, seed?: Seed): string;

    /** Solve a board. Returns the solution, or `false` if there is none. Throws on malformed boards or fewer than MIN_GIVENS clues. */
    solve(board: string): string | false;

    /** `true` if the board is well formed and has no clue conflicts, otherwise a message. */
    validateBoard(board: string): true | string;

    /** `true` if the board is a complete, valid solution, otherwise a message. */
    validateSolution(board: string): true | string;

    /** Number of solutions, stopping at `limit`. Throws on malformed boards. */
    countSolutions(board: string, limit?: number): number;

    /** `true` if the board has exactly one solution. Throws on malformed boards. */
    isUnique(board: string): boolean;

    /** Next logical move, `null` if none applies, or `false` if the board has no solution. */
    hint(board: string): Hint | null | false;

    /** Hardest single-based technique needed to solve the board. */
    grade(board: string): Grade;

    boardStringToGrid(board: string): string[][];
    boardGridToString(grid: string[][]): string;
    printBoard(board: string): void;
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
export const hint: Sudoku["hint"];
export const grade: Sudoku["grade"];
export const generateByGrade: Sudoku["generateByGrade"];
export const validateBoard: Sudoku["validateBoard"];
export const validateSolution: Sudoku["validateSolution"];
export const countSolutions: Sudoku["countSolutions"];
export const isUnique: Sudoku["isUnique"];
export const boardStringToGrid: Sudoku["boardStringToGrid"];
export const boardGridToString: Sudoku["boardGridToString"];
export const printBoard: Sudoku["printBoard"];
