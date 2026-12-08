# Arithmetic Dynamics

**A touch-first puzzle game where you bend, break, and recombine numbers until an expression collapses into its simplest shape.**

## What is this?

Most early math practice leans heavily on memorization and rapid recall:
flashcards, timed quizzes, and the anxious hunt for a single right answer.
Arithmetic Dynamics inverts that priority. Here, a problem is not a fact to be
retrieved; it is a shape to be reshaped. You never have to stare at a blank box
wondering what the answer is — instead, you apply small, playful
transformations to chunky tiles until the expression simplifies on its own.

Consider `4 + 19`. Rather than reaching for a memorized sum, you might:

1. Split the awkward numbers into friendlier ones — `(5 - 1) + (20 - 1)`;
2. Reorder and flatten the grouping — `20 + 5 - 1 - 1`;
3. Combine the easy pairs — `25 - 2`;
4. Finish — `23`.

A level is solved as soon as the entire expression collapses down to a single
number. A history panel alongside the stage records every step you took,
turning your reasoning into a visible trail you can click at any time to rewind
and try another route.

## The idea in brief

Every available move is guaranteed by the engine to preserve the expression's
value. Because you cannot accidentally "break" the math, the only open question
is whether a move nudges the puzzle into a friendlier shape:

- **Split** a number into an equivalent sum or difference (`19 → 20 - 1`).
- **Factorize** a composite number into its prime factors (`12 → 2 × 2 × 3`).
- **Swap** terms across an addition or multiplication (`4 + 20 → 20 + 4`).
- **Group / Ungroup** terms to add or remove parentheses.
- **Combine** two sibling numbers into one (`20 + 5 → 25`).
- **Cancel** an inverse pair that nets to nothing (`+3 - 3 → 0`).
- **Distribute** a factor across a grouped sum, or **Extract** a shared factor.

Operations are treated as inverse pairs (`+` with `-`, and `×` with `÷`), so
every build-up move has a matching tear-down move. Round numbers like `5`,
`10`, and `20` glow subtly as inviting landing spots, and optional star goals
reward clean or creative paths without ever adding a timer or a fail state.

## Why it's interesting

- **Deep algebra ideas without the jargon.** By moving tiles directly, players
  internalize decomposition, commutativity, associativity, factoring,
  distribution, and inverse cancellation long before they ever meet those words
  in a textbook.
- **No wrong turns, only detours.** Because every legal transformation
  preserves equality, experimentation is completely safe. Unlimited undo, redo,
  reset, and clickable step history make wandering cheap and rewarding.
- **Multiple solutions are the point.** There is rarely one "right" sequence of
  steps. Players can hunt for round numbers, factor out common pieces, or
  cancel opposing terms in whatever order feels clearest.
- **Scales from first sums to custom expressions.** Start with curated Plus &
  Minus and Times & Divide levels, generate fresh random puzzles on demand, or
  type in any custom expression (like `4 + 19 * 2`) to explore it hands-on.

## Who might enjoy this

- **Kids** comfortable with basic numbers and what each operation does,
  discovering arithmetic strategies by touching tiles rather than reading
  rules.
- **Parents and educators** looking for a calm, exploratory complement to
  traditional drills that builds genuine number sense on a tablet or desktop.
- **Puzzle fans and math-curious players** who enjoy seeing how arithmetic
  mechanics fit together and challenging themselves to solve expressions in
  fewer moves.

## Playing a game

Tap a tile to select it and open the radial action menu, or long-press a tile
for quick options. Select two sibling tiles to **combine**, **swap**,
**group**, **cancel**, **distribute**, or **extract**; you can also drag one
tile onto a neighbor to combine (or cancel) and drag past a neighbor to swap.
Tapping **Split** opens a friendly chooser to break a number into rounder
pieces.

Use the top bar to switch between curated levels, roll a **Random** puzzle,
type your own expression and click **Load**, or open **Settings** to toggle
`× ÷`, adjust the **Difficulty** (Easy, Medium, Hard, or Custom
threshold/factors), set the random number range and operation count, or pick a
color theme. All puzzle and difficulty settings stay synced in the page URL, so
you can bookmark or share any setup directly — zero installs, completely
browser-native.
