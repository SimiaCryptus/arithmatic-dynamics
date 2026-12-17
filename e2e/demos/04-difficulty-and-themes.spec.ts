import { test, expect } from "@playwright/test";
import {
  clickNumTile,
  clickVerb,
  closeSettings,
  defineEpisode,
  demoClick,
  demoSelect,
  demoType,
  openSettings,
  selectLevel,
  settleUI,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Open the Settings menu to tailor Arithmetic Dynamics to any learner — from difficulty gates and random generator bounds to perceptual color themes.",
  hardMode:
    "In Hard difficulty, tiles never auto-combine. Instead, combining twenty-five minus two opens an answer prompt so you calculate the result yourself.",
  hardSolved:
    "Enter twenty-three and click Check to confirm the move and earn the star.",
  customDifficulty:
    "Custom difficulty lets you set your own auto-combine threshold and allowed factors, while keeping every setting synced directly in the page address.",
  themes:
    "Every theme is built with perceptual OKLab color tokens. Switch from Main Menu to neon Synthwave, warm parchment Quest Log, or deep ocean Hydro Zone with a single click.",
  closing:
    "Shareable links, zero installs, and adaptive palettes — Arithmetic Dynamics is ready to play in any browser.",
} as const;

defineEpisode(
  test,
  {
    slug: "04-difficulty-and-themes",
    title: "Episode 4 — Difficulty Gates, Settings & ThemeCAD Themes",
    testTitle:
      "Episode 4: Hard and custom difficulty modes, URL settings, and ThemeCAD themes",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Episode 4",
      title: "Difficulty & Themes",
      subtitle: "Manual-entry Hard mode, custom gates, URL sync, and ThemeCAD palettes.",
      commands: ["Settings", "Hard Mode", "Custom", "Themes"],
    });

    await page.goto(appUrl);
    await waitForGameReady(page);

    await narrator.speakDuring(page, NARRATION.intro, async () => {
      await openSettings(page, paced);
    });

    await settleUI(page);
    await demo.capture(
      page,
      "settings-open",
      "Settings panel open showing multiply toggle, difficulty selector, generator bounds, and ThemeCAD swatches.",
    );

    await narrator.speakDuring(page, NARRATION.hardMode, async () => {
      await demoSelect(page, page.locator(".settings-difficulty"), "hard", paced);
      await closeSettings(page, paced);
      await clickNumTile(page, 25, paced);
      await clickNumTile(page, 2, paced);
      await clickVerb(page, "combine", paced);
      await expect(page.locator("#chooser.visible .chooser-panel")).toBeVisible();
    });

    await settleUI(page);
    await demo.capture(
      page,
      "hard-mode-prompt",
      "Hard difficulty prompts the player to type the answer when combining tiles.",
    );

    await narrator.speakDuring(page, NARRATION.hardSolved, async () => {
      await demoType(page, page.locator("#chooser .chooser-input"), "23", paced);
      await demoClick(page, page.locator("#chooser .chooser-btn"), paced);
      await expect(page.locator(".solved-banner")).toContainText("Solved! = 23");
    });

    await settleUI(page);
    await demo.capture(
      page,
      "hard-mode-solved",
      "Manual answer 23 verified and accepted, completing the level in Hard mode.",
    );

    await narrator.speakDuring(page, NARRATION.customDifficulty, async () => {
      await selectLevel(page, "add-03-plus-19", paced);
      await openSettings(page, paced);
      await demoSelect(page, page.locator(".settings-difficulty"), "custom", paced);
      await expect(page.locator("#settings-custom-row")).toBeVisible();
      expect(page.url()).toContain("difficulty=custom");
    });

    await narrator.speakDuring(page, NARRATION.themes, async () => {
      await demoClick(
        page,
        page.locator('.theme-chip[data-theme-id="synthwave"]'),
        paced,
      );
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        "synthwave",
      );
      if (paced) await page.waitForTimeout(450);
    });

    await settleUI(page);
    await demo.capture(
      page,
      "theme-synthwave",
      "Synthwave dark theme applied live with neon magenta and cyan OKLab accents.",
    );

    await demoClick(
      page,
      page.locator('.theme-chip[data-theme-id="questLog"]'),
      paced,
    );
    await expect(page.locator("html")).toHaveAttribute("data-theme", "questLog");
    if (paced) await page.waitForTimeout(400);

    await settleUI(page);
    await demo.capture(
      page,
      "theme-questlog",
      "Quest Log warm parchment light theme applied live via the ThemeCAD swatch picker.",
    );

    await demoClick(
      page,
      page.locator('.theme-chip[data-theme-id="hydroZone"]'),
      paced,
    );
    await expect(page.locator("html")).toHaveAttribute("data-theme", "hydroZone");
    await closeSettings(page, paced);

    await settleUI(page);
    await demo.capture(
      page,
      "theme-hydrozone",
      "Hydro Zone deep ocean theme on the main play stage with Settings closed.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
