import { test, expect } from "@playwright/test";
import {
  clickNumTile,
  clickParenTile,
  clickVerb,
  defineEpisode,
  demoClick,
  getStageText,
  loadCustomExpr,
  selectLevel,
  settleUI,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Arithmetic Dynamics also handles multiplication and division as inverse pairs. Let's jump into Times and Divide, where multiplying by five and dividing by five cancel cleanly.",
  distribute:
    "You can type any custom expression in the top bar. Let's load three times ten plus four, select the factor and the group, and Distribute across the sum.",
  distributeSolve:
    "Distributing turns it into three times ten plus three times four. Combine each product into thirty and twelve, then fold them into forty-two.",
  factorize:
    "Composite numbers can also be broken into prime factors. Load twelve times five, tap Factorize on twelve to split it into two times two times three, then pair two with five to make a clean ten.",
  random:
    "Whenever you want a fresh challenge, click Random to generate a new puzzle on demand, complete with a shareable link in the address bar.",
  closing:
    "From inverse cancellation to distribution and prime factoring, every algebraic identity becomes something you can touch.",
} as const;

defineEpisode(
  test,
  {
    slug: "03-multiply-and-custom",
    title: "Episode 3 — Multiplication, Factoring & Custom Expressions",
    testTitle:
      "Episode 3: Multiplicative cancel, distribute, factorize, and random puzzles",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Episode 3",
      title: "Multiply & Factor",
      subtitle: "Inverse division cancel, distribution, prime factoring, and custom puzzles.",
      commands: ["Cancel", "Distribute", "Factorize", "Random"],
    });

    await page.goto(appUrl);
    await waitForGameReady(page);

    await narrator.speakDuring(page, NARRATION.intro, async () => {
      await selectLevel(page, "mul-02-cancel", paced);
      expect(await getStageText(page)).toBe("( 6 × 5 ) ÷ 5");
      await clickParenTile(page, "(", paced);
      await clickVerb(page, "ungroup", paced);
      expect(await getStageText(page)).toBe("6 × 5 ÷ 5");
      await clickNumTile(page, 5, paced, 0);
      await clickNumTile(page, 5, paced, 1);
      await clickVerb(page, "cancel", paced);
      await expect(page.locator(".solved-banner")).toContainText("Solved! = 6");
    });

    await settleUI(page);
    await demo.capture(
      page,
      "mul-cancel-solved",
      "Level mul-02-cancel solved by ungrouping (6 × 5) ÷ 5 and cancelling the ×5 / ÷5 pair to 6.",
    );

    await narrator.speakDuring(page, NARRATION.distribute, async () => {
      await loadCustomExpr(page, "3 * (10 + 4)", paced);
      expect(await getStageText(page)).toBe("3 × ( 10 + 4 )");
      await clickNumTile(page, 3, paced);
      await clickParenTile(page, "(", paced);
      await clickVerb(page, "distribute", paced);
      expect(await getStageText(page)).toBe("( ( 3 × 10 ) + ( 3 × 4 ) )");
    });

    await settleUI(page);
    await demo.capture(
      page,
      "distributed",
      "Custom expression 3 × (10 + 4) distributed into 3 × 10 + 3 × 4.",
    );

    await narrator.speakDuring(page, NARRATION.distributeSolve, async () => {
      await clickNumTile(page, 3, paced, 0);
      await clickNumTile(page, 10, paced, 0);
      await clickVerb(page, "combine", paced);
      await clickNumTile(page, 3, paced, 0);
      await clickNumTile(page, 4, paced, 0);
      await clickVerb(page, "combine", paced);
      expect(await getStageText(page)).toBe("( 30 + 12 )");
      await clickNumTile(page, 30, paced);
      await clickNumTile(page, 12, paced);
      await clickVerb(page, "combine", paced);
      await expect(page.locator(".solved-banner")).toContainText("Solved! = 42");
    });

    await settleUI(page);
    await demo.capture(
      page,
      "distribute-solved",
      "Distributed products combined into 30 + 12 and solved to 42.",
    );

    await narrator.speakDuring(page, NARRATION.factorize, async () => {
      await loadCustomExpr(page, "12 * 5", paced);
      expect(await getStageText(page)).toBe("12 × 5");
      await clickNumTile(page, 12, paced);
      await clickVerb(page, "factorize", paced);
      expect(await getStageText(page)).toBe("2 × 2 × 3 × 5");
    });

    await settleUI(page);
    await demo.capture(
      page,
      "factorized",
      "12 × 5 prime-factorized into 2 × 2 × 3 × 5 so 2 and 5 can pair into a round 10.",
    );

    await clickNumTile(page, 2, paced, 0);
    await clickNumTile(page, 5, paced, 0);
    await clickVerb(page, "combine", paced);
    await clickNumTile(page, 2, paced, 0);
    await clickNumTile(page, 3, paced, 0);
    await clickVerb(page, "combine", paced);
    await clickNumTile(page, 10, paced, 0);
    await clickNumTile(page, 6, paced, 0);
    await clickVerb(page, "combine", paced);
    await expect(page.locator(".solved-banner")).toContainText("Solved! = 60");

    await narrator.speakDuring(page, NARRATION.random, async () => {
      await demoClick(
        page,
        page.locator(".level-bar button.tool-btn", { hasText: "Random" }),
        paced,
      );
      await waitForGameReady(page);
      const customVal = await page.locator(".level-custom-input").inputValue();
      expect(customVal.length).toBeGreaterThan(0);
    });

    await settleUI(page);
    await demo.capture(
      page,
      "random-puzzle",
      "Fresh procedurally generated puzzle rolled via Random and synced to the expression bar and URL.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
