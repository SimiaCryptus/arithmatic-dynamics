import path from "node:path";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import {
  createDemoHarness,
  demoClick,
  demoClickCanvas,
  demoClickPoint,
  demoDragCanvas,
  demoHoverPoint,
  demoPressKey,
  demoSelect,
  demoSetRange,
  demoType,
  installDemoCursor,
  type EpisodeContext,
} from "@cognotik/e2e-demo-kit";

export {
  demoClick,
  demoClickCanvas,
  demoClickPoint,
  demoDragCanvas,
  demoHoverPoint,
  demoPressKey,
  demoSelect,
  demoSetRange,
  demoType,
  installDemoCursor,
  type EpisodeContext,
};

const E2E_ROOT = path.resolve(import.meta.dirname, "..");
const REPO_ROOT = path.resolve(E2E_ROOT, "..");

export const harness = createDemoHarness({
  projectName: "Arithmetic Dynamics",
  brandLabel: "Arithmetic Dynamics",
  repoRoot: REPO_ROOT,
  repoUrl: "https://games.cognotik.com/games/arithmatic-dynamics/",
  installCmd: "python3 -m http.server 8766",
  tokensCssPath: path.join(REPO_ROOT, "tokens.css"),
  defaultTheme: "mainMenu",
});

export const {
  DEMO_ROOT,
  SERIES_DIR,
  setupEpisode,
  defineEpisode,
  showIntroSplash,
  showOutroSplash,
  buildSeriesIndex,
} = harness;

// --- Game-specific helpers ---

/** Wait until the stage has rendered at least one tile and settled. */
export async function waitForGameReady(page: Page): Promise<void> {
  await expect(page.locator("#stage .expr-row .tile").first()).toBeVisible();
  const welcomeOverlay = page.locator("#welcome-overlay");
  if (await welcomeOverlay.isVisible()) {
    await page.locator("#welcome-play-btn").click();
    await expect(welcomeOverlay).toBeHidden();
  }
  await settleUI(page);
}

/** Wait for pending FLIP transitions and finite CSS entrance animations to finish. */
export async function settleUI(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await new Promise<void>((r) =>
      requestAnimationFrame(() => requestAnimationFrame(() => r())),
    );
    const anims = document.getAnimations().filter((a) => {
      const timing = a.effect?.getTiming();
      return timing && timing.iterations !== Infinity;
    });
    await Promise.allSettled(anims.map((a) => a.finished));
  });
}

/** Read the currently rendered expression tiles as a single normalized string. */
export async function getStageText(page: Page): Promise<string> {
  return page.evaluate(() => {
    const tiles = [...document.querySelectorAll("#stage .expr-row .tile")];
    return tiles.map((t) => (t.textContent || "").trim()).join(" ");
  });
}

/** Select a curated level from the top bar dropdown. */
export async function selectLevel(
  page: Page,
  levelId: string,
  paced: boolean,
): Promise<void> {
  await demoSelect(page, page.locator(".level-select"), levelId, paced);
  await waitForGameReady(page);
}

/** Type a custom expression into the top bar input and click Load. */
export async function loadCustomExpr(
  page: Page,
  expr: string,
  paced: boolean,
): Promise<void> {
  await demoType(page, page.locator(".level-custom-input"), expr, paced);
  await demoClick(
    page,
    page.locator(".level-bar button.tool-btn", { hasText: "Load" }),
    paced,
  );
  await waitForGameReady(page);
}

/** Click a number tile matching exact value (optionally picking the nth match). */
export async function clickNumTile(
  page: Page,
  value: number | string,
  paced: boolean,
  nth = 0,
): Promise<void> {
  const escaped = String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const tile = page
    .locator("#stage .tile-num")
    .filter({ hasText: new RegExp(`^${escaped}$`) })
    .nth(nth);
  await expect(tile).toBeVisible();
  await demoClick(page, tile, paced);
}

/** Click an opening or closing parenthesis tile to select its group. */
export async function clickParenTile(
  page: Page,
  which: "(" | ")" = "(",
  paced: boolean,
  nth = 0,
): Promise<void> {
  const escaped = which === "(" ? "\\(" : "\\)";
  const tile = page
    .locator("#stage .tile-paren")
    .filter({ hasText: new RegExp(`^${escaped}$`) })
    .nth(nth);
  await expect(tile).toBeVisible();
  await demoClick(page, tile, paced);
}

/** Click a verb button in the open radial action menu. */
export async function clickVerb(
  page: Page,
  verb: string,
  paced: boolean,
): Promise<void> {
  const btn = page.locator(`#radial .radial-btn[data-verb="${verb}"]`);
  await expect(btn).toBeVisible();
  await demoClick(page, btn, paced);
  if (paced) {
    await page.waitForTimeout(320);
  }
}

/** Ensure the Settings panel is open. */
export async function openSettings(page: Page, paced: boolean): Promise<void> {
  const panel = page.locator(".settings-panel");
  if (!(await panel.isVisible())) {
    await demoClick(
      page,
      page.locator("#settings-menu > button.tool-btn"),
      paced,
    );
    await expect(panel).toBeVisible();
  }
}

/** Ensure the Settings panel is closed. */
export async function closeSettings(page: Page, paced: boolean): Promise<void> {
  const panel = page.locator(".settings-panel");
  if (await panel.isVisible()) {
    await demoClick(
      page,
      page.locator("#settings-menu > button.tool-btn"),
      paced,
    );
    await expect(panel).toBeHidden();
  }
}
