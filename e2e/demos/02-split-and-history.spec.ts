import { test, expect } from "@playwright/test";
import {
  clickNumTile,
  clickVerb,
  defineEpisode,
  demoClick,
  demoSetRange,
  getStageText,
  selectLevel,
  settleUI,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Four plus nineteen is a classic mental-math puzzle. Instead of memorizing the sum, we can break nineteen apart into friendlier pieces.",
  splitOpen:
    "Select nineteen and tap Split to open the slider chooser. Slide it to sixteen plus three so sixteen can pair with four to make a clean twenty.",
  combineAndSolve:
    "Now pair four with sixteen and tap Combine to create a glowing round twenty, then combine twenty and three to solve with all three stars.",
  historyRewind:
    "Every step is logged in the Your Path ribbon on the right. Click any earlier step to rewind immediately, or use Undo and Redo to explore alternate routes.",
  closing:
    "Splitting, grouping, and instant path rewind turn multi-step arithmetic into a playground for discovering your own strategy.",
} as const;

defineEpisode(
  test,
  {
    slug: "02-split-and-history",
    title: "Episode 2 — Splitting, Grouping & Path History",
    testTitle: "Episode 2: Splitting numbers, grouping, and rewinding history",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Episode 2",
      title: "Split & Rewind",
      subtitle: "Break awkward numbers into round pairs and rewind any step in Your Path.",
      commands: ["Split", "Combine", "Your Path", "Undo / Redo"],
    });

    await page.goto(appUrl);
    await waitForGameReady(page);
    await selectLevel(page, "add-03-plus-19", paced);
    expect(await getStageText(page)).toBe("4 + 19");

    await narrator.say(page, NARRATION.intro);
    await settleUI(page);
    await demo.capture(
      page,
      "plus-19-start",
      "Level add-03-plus-19 (4 + 19) ready for multi-step decomposition.",
    );

    await narrator.speakDuring(page, NARRATION.splitOpen, async () => {
      await clickNumTile(page, 19, paced);
      await clickVerb(page, "split", paced);
      await expect(page.locator("#chooser.visible .chooser-panel")).toBeVisible();
      await demoSetRange(page, page.locator("#chooser .chooser-range"), 16, paced);
      await expect(page.locator("#chooser .chooser-slider-preview")).toHaveText(
        "16 + 3",
      );
    });

    await settleUI(page);
    await demo.capture(
      page,
      "split-chooser",
      "Split slider chooser set to 16 + 3 before committing the decomposition of 19.",
    );

    await demoClick(page, page.locator("#chooser .chooser-btn"), paced);
    expect(await getStageText(page)).toBe("4 + 16 + 3");

    await narrator.speakDuring(page, NARRATION.combineAndSolve, async () => {
      await clickNumTile(page, 4, paced);
      await clickNumTile(page, 16, paced);
      await clickVerb(page, "combine", paced);
      expect(await getStageText(page)).toBe("20 + 3");
    });

    await settleUI(page);
    await demo.capture(
      page,
      "round-twenty",
      "Terms 4 and 16 combined into a glowing round 20, leaving 20 + 3.",
    );

    await clickNumTile(page, 20, paced);
    await clickNumTile(page, 3, paced);
    await clickVerb(page, "combine", paced);
    await expect(page.locator(".solved-banner")).toContainText("Solved! = 23");

    await settleUI(page);
    await demo.capture(
      page,
      "solved-with-history",
      "Expression collapsed to 23 with all three stars earned and the full reasoning trail in Your Path.",
    );

    await narrator.speakDuring(page, NARRATION.historyRewind, async () => {
      const targetRow = page.locator("#history .history-row").nth(2);
      await expect(targetRow).toBeVisible();
      await demoClick(page, targetRow, paced);
      expect(await getStageText(page)).toBe("4 + 16 + 3");
      if (paced) await page.waitForTimeout(350);

      await demoClick(
        page,
        page.locator("#toolbar button.tool-btn", { hasText: "Redo" }),
        paced,
      );
      expect(await getStageText(page)).toBe("20 + 3");
      if (paced) await page.waitForTimeout(300);

      await demoClick(
        page,
        page.locator("#toolbar button.tool-btn", { hasText: "Undo" }),
        paced,
      );
      expect(await getStageText(page)).toBe("4 + 16 + 3");
    });

    await settleUI(page);
    await demo.capture(
      page,
      "history-rewind",
      "Rewound back to 4 + 16 + 3 via the clickable Your Path history ribbon and Undo/Redo toolbar.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
