// Compile-time check of the published type declarations.
// Run with `npm run test:types`; this file is not executed.
import sudoku, { generate, grade, hint, Grade, Hint, Seed } from "../sudoku";

const puzzle: string = generate("expert", true, 42);
const seed: Seed = "daily";
const seeded: string = sudoku.generate(40, false, seed);

const h: Hint | null | false = hint(puzzle);
const g: Grade = sudoku.grade(puzzle);
const level: Grade["level"] = g.level;
const targeted: string = sudoku.generate_by_grade("pointing", 7);
const xwing: string = sudoku.generate_by_grade("x-wing", 7);
const level2: Grade["level"] = "hidden-pair";

// a placement hint has a cell and digit; an elimination hint has a list
if (h && "eliminations" in h) {
    const first: string = h.eliminations[0].cell;
} else if (h) {
    const placed: string = h.cell;
}

// @ts-expect-error "easy" is a difficulty name, not a target grade
sudoku.generate_by_grade("easy");

const solved: string | false = sudoku.solve(puzzle);
const valid: true | string = sudoku.validate_board(puzzle);
const count: number = sudoku.count_solutions(puzzle, 2);

// @ts-expect-error unknown difficulty names are rejected at compile time
generate("impossible");

// @ts-expect-error hints are not strings
const notAHint: string = hint(puzzle);

export { puzzle, seeded, h, level, solved, valid, count };

// camelCase aliases (2.3.0)
const aliased: string = sudoku.generateByGrade("naked-single", 1);
const valid2: true | string = sudoku.validateBoard(puzzle);
const unique: boolean = sudoku.isUnique(puzzle);
