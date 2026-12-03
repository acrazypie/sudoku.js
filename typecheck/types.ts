// Compile-time check of the published type declarations.
// Run with `npm run test:types`; this file is not executed.
import sudoku, { generate, grade, hint, Grade, Hint, Seed } from "../sudoku";

const puzzle: string = generate("expert", true, 42);
const seed: Seed = "daily";
const seeded: string = sudoku.generate(40, false, seed);

const h: Hint | null | false = hint(puzzle);
const g: Grade = sudoku.grade(puzzle);
const level: Grade["level"] = g.level;

const solved: string | false = sudoku.solve(puzzle);
const valid: true | string = sudoku.validate_board(puzzle);
const count: number = sudoku.count_solutions(puzzle, 2);

// @ts-expect-error unknown difficulty names are rejected at compile time
generate("impossible");

// @ts-expect-error hints are not strings
const notAHint: string = hint(puzzle);

export { puzzle, seeded, h, level, solved, valid, count };
