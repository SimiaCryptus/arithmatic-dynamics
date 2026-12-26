import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  DEFAULT_CALIBRATION_TIERS,
  DemoNarrator,
  DemoReport,
  DemoTimeline,
  SKILL_PROFILES,
  buildPlaytestConfigUrl,
  createSeededRng,
  createStagnationWatchdog,
  getDifficultyMeta,
  installDemoCursor,
  startStaticServer,
  summarizePlaytestTrials,
  writePlaytestArtifacts,
  type PlaytestConfigSnapshot,
  type PlaytestLiveMetrics,
  type PlaytestTrialRecord,
  type SkillProfileName,
  type TrialOutcome,
} from "@cognotik/e2e-demo-kit";
import {
  DEMO_ROOT,
  harness,
  showIntroSplash,
  showOutroSplash,
} from "../fixtures/demoHarness.ts";

const PLAYTEST_DIR = path.join(DEMO_ROOT, "playtest");
const TRIALS_PER_TIER = Math.max(
  1,
  Number.parseInt(process.env.PLAYTEST_TRIALS ?? "3", 10) || 3,
);
const TIERS = (process.env.PLAYTEST_TIERS ?? DEFAULT_CALIBRATION_TIERS.join(","))
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const MAX_TRIAL_MS = Math.max(
  6_000,
  Number.parseInt(process.env.PLAYTEST_MAX_TRIAL_MS ?? "14000", 10) || 14_000,
);

const NARRATION = {
  intro:
    "Welcome to the Arithmetic Dynamics difficulty calibration report. A fair Playwright player solves generated expressions by clicking visible tiles, choosing radial actions, and typing mental arithmetic answers on hard tiers.",
  grade3:
    "At Grade 3, single-digit non-negative operations with auto-combine let young learners focus on tile structure.",
  normal:
    "At Grade 10 Normal, signed multi-term expressions and mixed order-of-operations chains balance fluency and algebraic manipulation.",
  insane:
    "At Insane difficulty, five-operation compound chains with large terms, hidden hints, and manual combine prompts challenge both algebra and mental math.",
  outro:
    "All trial statistics, difficulty curves, and clickable configuration links are captured in the companion HTML report.",
} as const;

interface ExprNode {
  kind: "num" | "sum" | "product" | "group";
  id: string;
  value?: number;
  neg?: boolean;
  recip?: boolean;
  members?: ExprNode[];
  child?: ExprNode | null;
}

interface ArithVisibleState {
  expr: ExprNode | null;
  exprText: string;
  selection: string[];
  radialOpen: boolean;
  radialVerbs: string[];
  chooserOpen: boolean;
  chooserTitle: string;
}

type PlannedAction =
  | { type: "pair"; a: string; b: string; prefer: "cancel" | "combine" | "distribute" }
  | { type: "single"; id: string; prefer: "factorize" | "ungroup" };

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function collectActions(node: ExprNode | null, out: PlannedAction[]): void {
  if (!node) return;
  if (node.kind === "group") {
    if (node.child) collectActions(node.child, out);
    if (node.child && node.child.kind === "num") {
      out.push({ type: "single", id: node.id, prefer: "ungroup" });
    }
    return;
  }
  if (node.kind === "sum" || node.kind === "product") {
    const members = node.members ?? [];
    // Recurse into inner containers/groups first (innermost-first order of operations)
    for (const m of members) {
      if (m.kind !== "num") collectActions(m, out);
    }

    const nums = members.filter((m) => m.kind === "num");
    if (node.kind === "product") {
      const recips = nums.filter((n) => n.recip);
      const plains = nums.filter((n) => !n.recip);
      // 1. Direct cancellation of equal numerator/denominator
      for (const p of plains) {
        for (const r of recips) {
          if (Math.abs(p.value ?? 0) === Math.abs(r.value ?? 0)) {
            out.push({ type: "pair", a: p.id, b: r.id, prefer: "cancel" });
          }
        }
      }
      // 2. Factorize a composite numerator or denominator that shares a factor with a recip
      for (const p of plains) {
        for (const r of recips) {
          const pv = Math.abs(p.value ?? 0);
          const rv = Math.abs(r.value ?? 0);
          if (pv > 1 && rv > 1 && gcd(pv, rv) > 1) {
            if (pv > rv && pv >= 4) {
              out.push({ type: "single", id: p.id, prefer: "factorize" });
            } else if (rv > pv && rv >= 4) {
              out.push({ type: "single", id: r.id, prefer: "factorize" });
            } else if (pv >= 4) {
              out.push({ type: "single", id: p.id, prefer: "factorize" });
            } else if (rv >= 4) {
              out.push({ type: "single", id: r.id, prefer: "factorize" });
            }
          }
        }
      }
      // 3. Combine two plain factors
      if (plains.length >= 2) {
        out.push({ type: "pair", a: plains[0].id, b: plains[1].id, prefer: "combine" });
      }
      // 4. Combine two reciprocal factors
      if (recips.length >= 2) {
        out.push({ type: "pair", a: recips[0].id, b: recips[1].id, prefer: "combine" });
      }
      // 5. Fallback: distribute a factor over a group
      const grp = members.find((m) => m.kind === "group");
      if (grp && plains.length >= 1) {
        out.push({ type: "pair", a: plains[0].id, b: grp.id, prefer: "distribute" });
      }
    } else if (node.kind === "sum") {
      const plains = nums.filter((n) => !n.recip);
      // 1. Additive inverse cancellation (a + (-a))
      for (let i = 0; i < plains.length; i += 1) {
        for (let j = i + 1; j < plains.length; j += 1) {
          if (plains[i].value === plains[j].value && Boolean(plains[i].neg) !== Boolean(plains[j].neg)) {
            out.push({ type: "pair", a: plains[i].id, b: plains[j].id, prefer: "cancel" });
          }
        }
      }
      // 2. Combine any two plain summands
      if (plains.length >= 2) {
        out.push({ type: "pair", a: plains[0].id, b: plains[1].id, prefer: "combine" });
      }
    }
  }
}

/** Parse a visible manual-combine prompt like "14 + -6 = ?" or "7 × 9 = ?". */
function evaluateVisiblePrompt(title: string): number | null {
  const cleaned = title.replace(/=\s*\?$/, "").trim();
  // Match "<num> <op> <num>" where op is +, −, -, ×, *
  const m = cleaned.match(/^\(?(-?\d+)\)?\s*([+\-−×*])\s*\(?(-?\d+)\)?$/);
  if (!m) return null;
  const a = Number(m[1]);
  const op = m[2];
  const b = Number(m[3]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  if (op === "+") return a + b;
  if (op === "-" || op === "−") return a - b;
  if (op === "×" || op === "*") return a * b;
  return null;
}

async function runArithTrial(
  page: Page,
  appUrl: string,
  difficultyId: string,
  seed: string,
  skill: SkillProfileName,
  options?: { maxMs?: number; captureMid?: (label: string) => Promise<void> },
): Promise<PlaytestTrialRecord> {
  const profile = SKILL_PROFILES[skill];
  const rng = createSeededRng(`${difficultyId}:${seed}:${skill}`);
  const maxMs = options?.maxMs ?? MAX_TRIAL_MS;
  const queryUrl = buildPlaytestConfigUrl(appUrl, {
    difficultyId,
    seed,
    extraParams: { autostart: 1 },
  });

  await page.goto(queryUrl, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean((window as any).__cognotikPlaytest));
  await page.waitForSelector("#stage .expr-row .tile");

  // Dismiss welcome overlay if open
  const playBtn = page.locator("#welcome-play-btn");
  if (await playBtn.isVisible().catch(() => false)) {
    await playBtn.click().catch(() => {});
  }

  // Generate a fresh difficulty-calibrated random puzzle via real 'n' shortcut
  await page.keyboard.press("n");
  await page.waitForTimeout(160);

  const watchdog = createStagnationWatchdog({
    maxStagnantMs: 5_000,
    maxTotalMs: maxMs,
  });

  let outcome: TrialOutcome = "timeout";
  let capturedMid = false;
  let lastActionKey = "";
  let retryCount = 0;

  while (true) {
    const snap = await page.evaluate(() => {
      const pt = (window as any).__cognotikPlaytest;
      if (!pt) return null;
      return {
        phase: pt.getPhase() as string,
        metrics: pt.getMetrics() as PlaytestLiveMetrics,
        visible: pt.getVisibleState() as ArithVisibleState,
      };
    });
    if (!snap) break;

    if (snap.phase === "won") {
      outcome = "won";
      break;
    }

    // Handle manual arithmetic answer chooser if open (Hard / Very Hard / Insane)
    if (snap.visible.chooserOpen) {
      const ans = evaluateVisiblePrompt(snap.visible.chooserTitle);
      const input = page.locator("#chooser .chooser-input").first();
      if (ans !== null && (await input.isVisible().catch(() => false))) {
        const makeSlip = rng() < profile.mistakeRate && retryCount === 0;
        const typed = makeSlip ? ans + 1 : ans;
        await input.fill(String(typed));
        await page.locator("#chooser .chooser-btn").first().click().catch(() => {});
        retryCount = makeSlip ? 1 : 0;
        await page.waitForTimeout(140);
        continue;
      } else {
        await page.keyboard.press("Escape");
        await page.waitForTimeout(100);
        continue;
      }
    }

    // Clear any stale selection first
    if (snap.visible.selection.length > 0) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(60);
    }

    const actions: PlannedAction[] = [];
    collectActions(snap.visible.expr, actions);

    if (actions.length === 0) {
      outcome = "softlock";
      break;
    }

    // Pick first viable action (with slight human variation when multiple exist)
    let chosenIdx = 0;
    if (actions.length > 1 && rng() < profile.mistakeRate * 0.5) {
      chosenIdx = Math.min(actions.length - 1, 1);
    }
    const action = actions[chosenIdx];
    const actionKey =
      action.type === "pair"
        ? `${action.prefer}:${action.a}:${action.b}`
        : `${action.prefer}:${action.id}`;

    if (actionKey === lastActionKey) {
      retryCount += 1;
    } else {
      lastActionKey = actionKey;
      retryCount = 0;
    }

    if (action.type === "pair") {
      const tileA = page.locator(`#stage .tile[data-id="${action.a}"]`).first();
      const tileB = page.locator(`#stage .tile[data-id="${action.b}"]`).first();
      if ((await tileA.isVisible().catch(() => false)) && (await tileB.isVisible().catch(() => false))) {
        await tileA.click().catch(() => {});
        await page.waitForTimeout(45);
        await tileB.click().catch(() => {});
        await page.waitForTimeout(65);
        const preferredBtn = page.locator(`#radial .radial-btn[data-verb="${action.prefer}"]`).first();
        if (await preferredBtn.isVisible().catch(() => false)) {
          await preferredBtn.click().catch(() => {});
        } else {
          // Fallback to any combine/cancel button offered by the radial menu
          const fallbackBtn = page
            .locator('#radial .radial-btn[data-verb="combine"], #radial .radial-btn[data-verb="cancel"]')
            .first();
          if (await fallbackBtn.isVisible().catch(() => false)) {
            await fallbackBtn.click().catch(() => {});
          }
        }
      }
    } else {
      const tile = page.locator(`#stage .tile[data-id="${action.id}"]`).first();
      if (await tile.isVisible().catch(() => false)) {
        await tile.click().catch(() => {});
        await page.waitForTimeout(65);
        const btn = page.locator(`#radial .radial-btn[data-verb="${action.prefer}"]`).first();
        if (await btn.isVisible().catch(() => false)) {
          await btn.click().catch(() => {});
        }
      }
    }

    await page.waitForTimeout(140);

    if (!capturedMid && options?.captureMid && watchdog.elapsedMs() >= Math.min(1_800, maxMs * 0.35)) {
      capturedMid = true;
      await options.captureMid(`${difficultyId} (${seed})`);
    }

    const fp = `${snap.visible.exprText}:${snap.metrics.moves}:${snap.visible.chooserOpen}`;
    const status = watchdog.tick(fp);
    if (status !== "ok") {
      outcome = status;
      break;
    }
  }

  const finalSnap = await page.evaluate(() => {
    const pt = (window as any).__cognotikPlaytest;
    return {
      cfg: pt.getConfig() as PlaytestConfigSnapshot,
      metrics: pt.getMetrics() as PlaytestLiveMetrics,
    };
  });

  return {
    gameId: "arithmatic-dynamics",
    difficultyId,
    difficultyRank: getDifficultyMeta(difficultyId).rank,
    levelOrMode: finalSnap.cfg.levelOrMode ?? "random-sig",
    seed,
    skillProfile: skill,
    outcome,
    score: finalSnap.metrics.score,
    elapsedMs: Math.max(finalSnap.metrics.elapsedMs, watchdog.elapsedMs()),
    moves: finalSnap.metrics.moves ?? 0,
    progress: finalSnap.metrics.progress ?? 0,
    mistakes: finalSnap.metrics.mistakes ?? 0,
    configUrl: finalSnap.cfg.shareUrl || buildPlaytestConfigUrl("../../index.html", { difficultyId }),
    params: finalSnap.cfg.params,
    custom: finalSnap.metrics.custom,
    timestamp: new Date().toISOString(),
  };
}

test.describe("Arithmetic Dynamics — Fair Playtest & Difficulty Calibration", () => {
  test("runs multi-seed difficulty benchmark and builds narrated HTML analysis report", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const server = await (harness.config.startServer
      ? harness.config.startServer()
      : startStaticServer({
          rootDir: harness.config.repoRoot,
          ...(harness.config.server ?? {}),
        }));

    const timeline = new DemoTimeline({
      slug: "playtest",
      title: "Arithmetic Dynamics — Difficulty Playtest & Calibration",
    });
    const report = new DemoReport({
      demoDir: PLAYTEST_DIR,
      demoRoot: DEMO_ROOT,
      slug: "playtest",
      title: "Arithmetic Dynamics — Difficulty Playtest & Calibration Report",
      projectName: "Arithmetic Dynamics",
      tokensCssPath: harness.config.tokensCssPath,
      timeline,
    });
    const narrator = new DemoNarrator({
      demoDir: PLAYTEST_DIR,
      ...(harness.config.narrator ?? {}),
    });

    report.init();
    await installDemoCursor(page);
    await narrator.prerender(Object.values(NARRATION));
    narrator.start();

    const trials: PlaytestTrialRecord[] = [];

    try {
      await showIntroSplash(page, narrator, {
        badge: "Playtest Analysis",
        title: "Arithmetic Dynamics",
        subtitle: "Fair Simulated Player · Empirical Difficulty Calibration",
        commands: ["playtest:bench", "playtest:report"],
      });

      report.startSection("Empirical Benchmark Sweep");
      report.logNarration(NARRATION.intro);

      const showcaseTiers = new Set(["grade-3", "grade-10", "insane"]);
      for (const tier of TIERS) {
        for (let i = 0; i < TRIALS_PER_TIER; i += 1) {
          const seed = `cal-${String(i + 1).padStart(2, "0")}`;
          const isShowcase = i === 0 && showcaseTiers.has(tier);
          const rec = await runArithTrial(page, server.url, tier, seed, "average", {
            captureMid: isShowcase
              ? async (label) => {
                  await report.capture(
                    page,
                    `mid-${tier}`,
                    `Live fair-bot expression reduction at ${label}.`,
                  );
                }
              : undefined,
          });
          trials.push(rec);
        }
      }
      report.endSection("passed");

      report.startSection("Difficulty Contrast Showcase");
      for (const [tier, line] of [
        ["grade-3", NARRATION.grade3],
        ["grade-10", NARRATION.normal],
        ["insane", NARRATION.insane],
      ] as const) {
        report.logNarration(line);
        await narrator.speakDuring(page, line, async () => {
          await runArithTrial(page, server.url, tier, "showcase-01", "average", {
            maxMs: narrator.enabled ? 6_500 : 3_000,
          });
        });
        await report.capture(
          page,
          `showcase-${tier}`,
          `End-of-clip state at ${getDifficultyMeta(tier).label}.`,
        );
      }
      report.endSection("passed");

      const summary = summarizePlaytestTrials(trials, {
        gameId: "arithmatic-dynamics",
        gameTitle: "Arithmetic Dynamics",
        archetype: "Puzzle & Math · Algebraic Expression Reduction",
        scoringMode: "completion-time",
        notes: [
          `Fair tile-clicking player (average profile: ${Math.round(SKILL_PROFILES.average.mistakeRate * 100)}% manual-entry arithmetic slip rate).`,
          `Tested ${TRIALS_PER_TIER} generated random puzzles across ${TIERS.length} difficulty tiers.`,
        ],
      });
      writePlaytestArtifacts(PLAYTEST_DIR, trials, summary);
      report.attachPlaytestSummary(summary);

      report.startSection("Calibration Summary");
      report.logNarration(NARRATION.outro);
      await narrator.say(page, NARRATION.outro);
      await showOutroSplash(page, narrator);
      report.endSection("passed");

      expect(trials.length).toBeGreaterThan(0);
    } finally {
      const video = page.video();
      await page.close().catch(() => {});
      const rawVideoPath = video ? await video.path().catch(() => undefined) : undefined;
      if (narrator.enabled && rawVideoPath) {
        const composed = narrator.composeVideo(rawVideoPath);
        if (composed) {
          report.setVideo(composed);
        }
      }
      report.write();
      await server.stop();
    }
  });
});
