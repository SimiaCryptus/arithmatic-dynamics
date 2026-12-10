# Arithmetic Dynamics — Multiplayer Design

> **Pattern:** 4. Seeded Race (Parallel Independent Solving)  
> **Players:** 2–8 (default 4)  
> **Server Primitives Used:** Monotonic `seq`, `?since=seq` ring-buffer replay, atomic `claimKey` (first-solve / round-advance locks); `turnMode: false`  
> **Hosting / Origin:** Same-origin on `games.cognotik.com` (`/api/mp/*`, `/ws/mp/*`)

---

## 1. Concept & Player Experience

Friends open a shared invite link and receive the **exact same starting expression** (either a seeded sequence of generated puzzles, a curated level, or a host-entered custom expression like `4 + 19 * 2`). Everyone manipulates tiles locally at full 60 fps on their own stage — splitting, factoring, swapping, distributing, canceling, and rewinding freely — while a compact **Race Card** beside the board shows each rival's live status (`solving`, move count, solved badge, and final path length).

When a player collapses the expression down to a single number (`GameSession.isSolved()`), their result (`moveCount`, `elapsedMs`, `verbsUsed`, and step trail) is broadcast to the room. Once the round finishes, players can compare each other's step-by-step paths to see clever shortcuts (e.g., rounding `19 → 20 - 1` vs. direct factoring).

**Explicitly NOT synced:**

- Pointer drags, tile hover/selection states (`selection` in `src/ui/app.js`), radial menu / split-chooser popups, or tile animations.
- Per-keystroke custom input typing or intermediate undo/redo clicks (only throttled move-count heartbeats and final `puzzle:solved` summaries cross the wire).
- Server-side expression evaluation or legality checking (clients independently verify `evaluate(parse(start)) === Number(finalExpr)` on received solves).

---

## 2. Codebase Readiness Audit

| Area                     | Current Implementation                                                                                                                                                                                                      | Multiplayer Readiness & Gaps                                                                                                                                                                                       |
| :----------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Entry & Architecture** | `index.html` → `js/games-arithmatic-dynamics-index.js` → `boot(mount)` in `src/ui/app.js`. Zero-build ES modules (`src/core/*`, `src/game/*`, `src/ui/*`).                                                                  | Clean separation between UI (`Stage`, `History`, `SettingsMenu`) and logic (`GameSession` extends `Emitter`). Need a thin `src/mp/adapter.js` wired from `boot()`.                                                 |
| **Game Modes & Levels**  | Curated packs in `src/game/levels/additive.js` (`add-01-warmup`..`add-04-cancel`) & `multiplicative.js` (`mul-01-warmup`, `mul-02-cancel`), random generator (`loadGenerated()`), and custom text (`loadFromText()`).       | Ready. All three sources produce a plain level object (`{ id, start, allowedVerbs, allowedOps, stars, hint }`) consumed by `startLevel(level, id)`.                                                                |
| **URL Settings**         | `src/urlSettings.js` (`createUrlSettings`) in `src/ui/app.js` syncs `level`, `expr`, `mul`, `diff`, `min`, `max`, `ops`, `threshold`, `factors` while preserving unrelated params (`?room=`, `?theme=`).                    | Ready. `?room=<serverTag>-<roomCode>` coexists cleanly with `urlSettings.write()` and `<cognotik-game-bar>` Share/Invite.                                                                                          |
| **RNG & Seeding**        | **Gap:** `src/game/generator.js` calls unseeded `Math.random()` in 5 places (`randInt`, `pick`, `generateMultiplicative`, `generateMixed`, `generateRandom`) and uses `Date.now()` in level IDs (`rand-add-${Date.now()}`). | **Main technical gap.** Must inject a deterministic PRNG (e.g., Mulberry32) into `generateRandom({ ..., rng })` and derive deterministic IDs (`rand-r${round}-${seed}`) so all clients generate identical puzzles. |
| **Local 2P / AI Hooks**  | None (strictly single-player).                                                                                                                                                                                              | No conflicting local-2P state to untangle.                                                                                                                                                                         |
| **Theme & Game Bar**     | `<cognotik-game-bar>` already loaded in `index.html`; `styles/main.css` respects `--cognotik-bar-height` and `--cognotik-safe-left`; ThemeCAD `tokens.css` + `src/color/themeSync.js` active.                               | Ready. No `<meta Content-Security-Policy>` tag in `index.html`; same-origin `/api/mp/*` and `/ws/mp/*` work without CSP changes.                                                                                   |

---

## 3. Multiplayer Modes & Rules

Both modes run with `turnMode: false` and share the host's difficulty (`easy`, `medium`, `hard`, `custom`) and operator rules (`allowMultiply`, `minTerm`, `maxTerm`, `ops`).

### Mode 1: `golf` — Math Golf (Default, 2–8 players)

- **Structure:** Best of `rounds` puzzles (default `5`; `1` if the host starts with a specific `expr` or curated `level`).
- **Gameplay:** All players solve the same expression simultaneously. Unlimited `undo()` / `handleRewind()` is allowed — players can even rewind after solving to hunt for a lower `moveCount` before the round locks.
- **Round End:** Triggered when every connected player has submitted at least one `puzzle:solved`, OR 30 seconds after the first solve (grace timer), OR when the host clicks **Next Round**.
- **Scoring:** Each player's score for the round is their **lowest submitted `moveCount`** (DNF = `maxSolvedMoves + 3`, or `12` if nobody solved). Lowest total strokes across all rounds wins; ties broken by lower cumulative `elapsedMs`, then earlier `seq`.
- **Note on `autoUngroupPass()`:** `src/ui/app.js` currently increments `state.session.moveCount` during automatic `ungroup` splicing. Keep this consistent across all clients (or exclude auto-ungroups from `golfMoves` uniformly on every client) so stroke counts are apples-to-apples.

### Mode 2: `sprint` — Speed Sprint (2–8 players)

- **Structure:** Continuous seeded series of `rounds` puzzles (default `5`). Players advance immediately to round `r + 1` upon solving round `r`.
- **First-Solve Bonus:** Solving round `r` emits `puzzle:solved` plus a `round:first` claim with `claimKey: "round:${r}:first"`. The server atomically awards the first solver (+1 bonus point); later solvers get `409` and continue normally.
- **Win Condition:** First player to solve all `rounds` puzzles (highest total points if playing with first-solve bonuses, or fastest total `elapsedMs` as tiebreaker).

---

## 4. Room Settings, Determinism & URL Format

### `getSettings()` Schema

Returned to `POST /api/mp/rooms` and synchronized via `applyRoomConfig`:

```json
{
  "source": "random",
  "level": "add-01-warmup",
  "expr": "",
  "rounds": 5,
  "allowMultiply": true,
  "difficulty": "medium",
  "minTerm": 1,
  "maxTerm": 30,
  "ops": 3,
  "customThreshold": 10,
  "customFactors": [2, 5]
}
```

### Seeded Determinism

1. The server assigns a 64-bit `seed` on room creation (`POST /api/mp/rooms`).
2. Add a pure `createRng(seed)` (Mulberry32 / SplitMix32) in `src/game/generator.js` and accept an optional `rng = Math.random` parameter in `generateRandom`, `generateAdditive`, `generateMultiplicative`, and `generateMixed`.
3. For round `r` (`0 <= r < rounds`), every client derives `roundRng = createRng((seed ^ Math.imul(r + 1, 0x9e3779b1)) >>> 0)` and calls `generateRandom({ allowMultiply, minTerm, maxTerm, ops, rng: roundRng })`.
4. When `source === "level"` or `source === "expr"`, `rounds` is `1` and all clients load the exact same curated `level` or parsed `expr` string via `loadLevel()` / `loadFromText()`.
5. Single-player `loadGenerated()` continues calling `generateRandom(...)` with default `rng = Math.random` — zero regression.

### Example Share URL

```text
https://games.cognotik.com/games/arithmatic-dynamics/?mul=1&diff=medium&min=1&max=30&ops=3&room=k4x9m2-7p2q8r
```

---

## 5. Event Bus Protocol

All payloads stay well below the 4 KB frame cap (typical < 400 B) and well under the 10 events/sec sustained limit.

| `type`           | Direction   | `claimKey` / `turnMode`                         | Payload JSON                                                                                                                                               | Rate / Trigger                                           |
| :--------------- | :---------- | :---------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------- |
| `match:start`    | Host → Room | `claimKey: "match:start"`                       | `{ "startedAt": 1765396512000, "rounds": 5 }`                                                                                                              | Once per match                                           |
| `round:start`    | Host → Room | `claimKey: "round:<r>:start"`                   | `{ "round": 0, "startExpr": "4 + 19 * 2", "startedAt": 1765396512000 }`                                                                                    | Once per round (`golf` mode)                             |
| `progress:moves` | Any → Room  | none                                            | `{ "round": 0, "moves": 3, "nodes": 4 }`                                                                                                                   | Throttled ≤ 0.5 Hz (every ≥ 2s on `session` `'changed'`) |
| `puzzle:solved`  | Any → Room  | none (allows better stroke re-submit in `golf`) | `{ "round": 0, "moveCount": 4, "elapsedMs": 14200, "finalExpr": "42", "verbsUsed": ["split","combine"], "path": ["4 + 19","4 + (20 - 1)","24 - 1","23"] }` | 1–3× per round per player                                |
| `round:first`    | Any → Room  | `claimKey: "round:<r>:first"`                   | `{ "round": 0, "elapsedMs": 8100 }`                                                                                                                        | At most once per round (`sprint` mode)                   |
| `match:rematch`  | Host → Room | `claimKey: "rematch:<n>"`                       | `{ "nextSeed": 918273645, "rounds": 5 }`                                                                                                                   | Optional post-match restart                              |

**Reconnect & Replay (`?since=seq`):**

- On WebSocket reconnect, the SDK replays all missed events from the server's ~500-event ring buffer.
- Because a 5-round, 8-player match emits at most ~150–250 total events, the entire match fits inside the ring buffer without needing `state:snapshot`.
- The client folds replayed `match:start`, `round:start`, `puzzle:solved`, and `round:first` events into a pure `matchState` reducer, re-derives the current round's puzzle from `(seed, currentRound)`, and restores the scoreboard immediately.

---

## 6. Client Integration Plan

### Files to Add / Modify

1. **`src/game/generator.js` (modify):** Add `createRng(seed)` (Mulberry32) and optional `rng` + `idPrefix` parameters to `generateRandom`, `generateAdditive`, `generateMultiplicative`, and `generateMixed`.
2. **`src/mp/adapter.js` (new):** Implements `initMultiplayer(hooks)`, match state reducer, throttled `progress:moves` emitter, path verification (`evaluate(parse(startExpr)) === Number(finalExpr)`), and the compact Race Card UI.
3. **`src/ui/app.js` (modify):** Expose hooks from `boot()` (`getSettings`, `startSeededRound`, `lockControls`, `getHistorySteps`, `onSessionChanged`, `onSessionSolved`) to `initMultiplayer(...)` when `window.CognotikMultiplayer` is present.
4. **`styles/main.css` (modify):** Add `.mp-race-panel` styles using existing ThemeCAD tokens (`--panel`, `--color-border`, `--color-brand`, `--color-success`, `--color-text`, `--color-text-muted`) and respecting `--cognotik-bar-height` / `--cognotik-safe-left`.

### Registration Sketch (`src/mp/adapter.js`)

```js
export function initMultiplayer(hooks) {
  if (!window.CognotikMultiplayer) return null; // 100% offline/anonymous fallback

  window.CognotikMultiplayer.registerGame({
    gameId: 'arithmatic-dynamics',
    modes: [
      { id: 'golf', label: 'Math Golf (Fewest Moves)', minPlayers: 2, maxPlayers: 8 },
      { id: 'sprint', label: 'Speed Sprint (Race)', minPlayers: 2, maxPlayers: 8 },
    ],
    getSettings: () => hooks.getSettings(),
    applyRoomConfig: ({ settings, seed, mode, isHost, players }) => {
      match.reset({ settings, seed, mode, isHost, players });
      hooks.applySettings(settings);
      renderRacePanel();
      if (isHost) {
        const round0 = hooks.generateRoundLevel(settings, seed, 0);
        window.CognotikMultiplayer.send(
          'round:start',
          { round: 0, startExpr: round0.start, startedAt: Date.now() },
          { claimKey: 'round:0:start' },
        );
      }
    },
    onPresence: (players) => {
      match.setPlayers(players);
      renderRacePanel();
    },
    onEvent: (ev) => {
      match.applyEvent(ev); // handles round:start, progress:moves, puzzle:solved, round:first
      if (ev.type === 'round:start') hooks.loadRound(ev.payload.round, ev.payload.startExpr);
      renderRacePanel();
    },
  });
}
```

### Minimal HUD / UI Additions

- **Placement:** Mount `.mp-race-panel` inside `.main` (above `#history` in the right sidebar on desktop, or as a collapsible strip below `#status` on narrow viewports) — leaving `.level-bar` top-left (`--cognotik-safe-left`) and `<cognotik-game-bar>` completely unobstructed.
- **Contents:** Round badge (`Round 2 / 5`), compact player rows (name, live move count, `✓ 4 moves (12.4s)` badge, expandable step path after round lock), and a host-only **Next Round / Rematch** button.
- **Multiplayer Lock:** While in an active room, disable the `#levelbar` level dropdown, `🎲 Random`, and `⌨ Load` controls so players stay synchronized on the room's puzzle.

---

## 7. Edge Cases & Verification

- **Disconnect / Reconnect:** Rejoining with `?since=seq` replays all room events and restores the exact round puzzle from `(seed, round)` plus the full leaderboard. Local in-progress tile state resets to the round's `startExpr` (clean, no desync).
- **Race Conditions:** Simultaneous `round:first` solves in `sprint` mode are resolved atomically by `claimKey: "round:<r>:first"` (first writer wins; runner-up ignores `409`). Simultaneous `round:start` or `match:rematch` clicks are deduplicated by `claimKey`.
- **Host Leaving:** If the host disconnects mid-match, the lowest-seat remaining player is deterministically promoted to acting host (derived from `onPresence` player list order) so **Next Round** and **Rematch** never stall; the 30s grace timer also auto-advances `golf` rounds.
- **Tampered Solve Payloads:** Clients check `evaluate(parse(roundStartExpr)) === Number(ev.payload.finalExpr)` and ignore malformed `puzzle:solved` events.
- **Single-Player Isolation:** When `?room=` is absent and the user has not opened Multiplayer, `js/multiplayer.js` is not loaded, `initMultiplayer` is a no-op, and all curated/random/custom play works 100% anonymously and offline.

### 2-Player Playwright E2E Test Plan

Run against local static server + `cargo run` Rust relay (two isolated browser contexts `hostCtx` and `guestCtx` with mock signed session cookies):

1. **Room Creation & Seeded Sync:** `hostCtx` opens `/games/arithmatic-dynamics/?mul=1&diff=easy&ops=2`, creates a `golf` room, copies the `?room=` URL. `guestCtx` opens the URL. Assert both pages render the **exact same starting expression** (`#stage`) and both players appear in `.mp-race-panel`.
2. **Parallel Solve & Stroke Comparison:** `hostCtx` solves via `combine` moves in 3 moves; `guestCtx` splits first and solves in 5 moves. Assert both panels receive `puzzle:solved`, rank `hostCtx` #1 (`3 moves`) over `guestCtx` #2 (`5 moves`), and display each player's path.
3. **Reconnect Replay:** Close and reopen `guestCtx` on the same `?room=` URL; assert `?since=0` replay restores the completed Round 1 scores and current Round 2 expression.
4. **Sprint `claimKey` Race:** In `sprint` mode, trigger simultaneous solves from both contexts on Round 0; assert exactly one player receives the `round:first` bonus and the other gracefully handles `409`.
5. **Offline Single-Player Sanity:** Open `/games/arithmatic-dynamics/` in a third context with no cookies and network blocked for `/api/mp/*`; assert `🎲 Random`, curated levels, and custom expressions work with zero console errors.
