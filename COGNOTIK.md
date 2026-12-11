# Arithmetic Dynamics

**A tactile puzzle game where you split, swap, and recombine chunky number tiles until a whole math problem shrinks down to a single answer.**

## What is this?

Most early math practice leans heavily on memorization and speed: flashcards,
timed quizzes, and the anxious hunt for a single right answer. Arithmetic
Dynamics flips that around. Here, a math problem isn't a fact you have to
remember on the spot; it's a row of chunky number tiles you can reshape with
your hands. You never have to stare at a blank box wondering what the answer
is — instead, you make small, playful moves until the puzzle simplifies on its
own.

Take `4 + 19`. Rather than reaching for a memorized sum, you might:

1. Break the awkward numbers into friendlier ones — `(5 - 1) + (20 - 1)`;
2. Rearrange the tiles and drop the extra brackets — `20 + 5 - 1 - 1`;
3. Combine the easy pairs — `25 - 2`;
4. Finish — `23`.

A level is solved as soon as every tile collapses down to a single number. A
history panel beside the board records every step you took, turning your path
into a visible trail you can click at any time to rewind and try another route.

## The idea in brief

Every available move is guaranteed to keep the total value exactly the same.
Because you cannot accidentally "break" a puzzle, the only question is whether
a move nudges the tiles into a friendlier shape:

- **Split** a number into an easier sum or difference (`19 → 20 - 1`).
- **Factor** a number into smaller pieces that multiply back together (`12 → 2 × 2 × 3`).
- **Swap** neighboring tiles in a sum or product (`4 + 20 → 20 + 4`).
- **Group / Ungroup** tiles to add or remove parentheses.
- **Combine** two matching neighbors into one tile (`20 + 5 → 25`).
- **Cancel** an opposite pair that wipes itself out (`+3 - 3 → 0`).
- **Distribute** a multiplier across a group, or **Extract** a shared multiplier back out.

Every operation has a matching opposite (`+` with `-`, and `×` with `÷`), so
every build-up move has a matching tear-down move. Round numbers like `5`,
`10`, and `20` glow softly as inviting landing spots, and optional star goals
reward clean or creative paths without ever adding a timer or a fail state.

## Why it's interesting

- **Real math intuition without the textbook jargon.** By sliding and reshaping
  tiles directly, you naturally pick up the habits behind mental math and
  algebra — breaking numbers apart, reordering them, pulling out common pieces,
  and canceling opposites — without ever having to memorize a rule name.
- **No wrong turns, only detours.** Because every legal move keeps the total
  the same, experimenting is completely safe. Unlimited undo, redo, reset, and
  clickable step history make wandering cheap and rewarding.
- **Multiple solutions are the point.** There is rarely one "right" sequence of
  steps. You can hunt for friendly round numbers, pull out shared pieces, or
  cancel opposing tiles in whatever order feels clearest.
- **Scales from first sums to custom puzzles.** Start with curated Plus & Minus
  and Times & Divide levels, generate fresh random puzzles on demand, or type
  in any math problem of your own (like `4 + 19 * 2`) to explore it hands-on.

## Who might enjoy this

- **Kids** who know basic numbers and want to discover clever ways to add,
  subtract, multiply, and divide by moving tiles rather than memorizing rules.
- **Parents and teachers** looking for a calm, playful companion to traditional
  practice that builds real number sense on a tablet or desktop.
- **Puzzle fans of any age** who enjoy tactile logic games and like challenging
  themselves to shrink a messy problem down in as few moves as possible.

## Playing a game

Tap or click a tile to select it and open the radial action menu, or long-press
a tile for quick options. Select two neighboring tiles to **combine**,
**swap**, **group**, **cancel**, **distribute**, or **extract**; you can also
drag one tile onto a neighbor to combine (or cancel) and drag past a neighbor
to swap. Tapping **Split** opens a friendly chooser to break a number into
rounder pieces.

Use the top bar to switch between curated levels, roll a **Random** puzzle,
type your own math problem and click **Load**, or open **Settings** to toggle
`× ÷`, adjust the **Difficulty** (Easy, Medium, Hard, or Custom), set the
random number range and operation count, or pick a color theme. All puzzle and
difficulty settings stay synced in the page URL, so you can bookmark or share
any setup directly — no installs, no accounts, just open and play in your
browser.

## Have an idea? Make it real on GitHub

Arithmetic Dynamics is open source on [GitHub](https://github.com/Simiacryptus/arithmatic-dynamics).
Whether you spotted a bug, want to share feedback, have an idea for a new move,
twist, or puzzle mode, or want to fork the repo and bring your own version to
life, you're warmly invited to jump in — opening an issue with a rough idea
(no coding required!) is just as welcome as a pull request.
