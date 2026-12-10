import { test, expect } from "@playwright/test";
import {
  clickNumTile,
  clickParenTile,
  clickVerb,
  defineEpisode,
  getStageText,
  selectLevel,
  settleUI,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Welcome to Arithmetic Dynamics, a tactile math puzzle where you reshape chunky number tiles until an expression collapses to a single answer.",
  combine:
    "Every legal move preserves the exact value. Select twenty-five and two, then choose Combine from the radial menu to fold them into twenty-three.",
  swap:
    "In three plus twenty, addition is commutative. Select both tiles and tap Swap to put the glowing round twenty first, then combine them for two stars.",
  cancel:
    "Next, let's unwrap a grouped expression. Tap the parenthesis to Ungroup seven plus three minus three, then select the opposing threes to Cancel them out.",
  closing:
    "No timers, no wrong answers — just safe, value-preserving moves that turn arithmetic into intuition.",
} as const;

defineEpisode(
  test,
  {
    slug: "01-core-moves",
    title: "Episode 1 — Core Moves: Combine, Swap & Cancel",
    testTitle: "Episode 1: Core moves — combine, swap, ungroup, and cancel",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Episode 1",
      title: "Core Moves",
      subtitle: "Combine, swap, ungroup, and cancel tiles with zero-risk moves.",
      commands: ["Combine", "Swap", "Ungroup", "Cancel"],
    });

    await page.goto(appUrl);
    await waitForGameReady(page);
    expect(await getStageText(page)).toBe("25 − 2");

    await narrator.say(page, NARRATION.intro);
    await settleUI(page);
    await demo.capture(
      page,
      "opening-warmup",
      "Opening warmup level (25 − 2) with round-number glow on 25 and hint bar above the stage.",
    );

    await narrator.speakDuring(page, NARRATION.combine, async () => {
      await clickNumTile(page, 25, paced);
      await clickNumTile(page, 2, paced);
      await clickVerb(page, "combine", paced);
      await expect(page.locator(".solved-banner")).toContainText("Solved! = 23");
    });

    await settleUI(page);
    await demo.capture(
      page,
      "warmup-solved",
      "Warmup solved in one combine move, displaying the Solved! = 23 banner and earned star.",
    );

    await narrator.speakDuring(page, NARRATION.swap, async () => {
      await selectLevel(page, "add-02-swap", paced);
      expect(await getStageText(page)).toBe("3 + 20");
      await clickNumTile(page, 3, paced);
      await clickNumTile(page, 20, paced);
      await clickVerb(page, "swap", paced);
      expect(await getStageText(page)).toBe("20 + 3");
      await clickNumTile(page, 20, paced);
      await clickNumTile(page, 3, paced);
      await clickVerb(page, "combine", paced);
      await expect(page.locator(".solved-banner")).toContainText("Solved! = 23");
    });

    await settleUI(page);
    await demo.capture(
      page,
      "swap-solved",
      "Level add-02-swap solved by swapping 3 + 20 into 20 + 3 and combining for two golden stars.",
    );

    await narrator.speakDuring(page, NARRATION.cancel, async () => {
      await selectLevel(page, "add-04-cancel", paced);
      expect(await getStageText(page)).toBe("( 7 + 3 ) − 3");
      await clickParenTile(page, "(", paced);
      await clickVerb(page, "ungroup", paced);
      expect(await getStageText(page)).toBe("7 + 3 − 3");
      await clickNumTile(page, 3, paced, 0);
      await clickNumTile(page, 3, paced, 1);
      await clickVerb(page, "cancel", paced);
      await expect(page.locator(".solved-banner")).toContainText("Solved! = 7");
    });

    await settleUI(page);
    await demo.capture(
      page,
      "cancel-solved",
      "Ungrouped (7 + 3) − 3 and cancelled the inverse +3 / −3 pair straight to 7.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
