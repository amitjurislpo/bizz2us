import { expect, test, type Page } from "@playwright/test";
import {
  STEPS,
  STEP_T,
  ease,
} from "../apps/web/components/marketing/journey/geometry";

/** Scrolls the journey track to a share of its scroll length (0..1). */
async function scrollJourney(page: Page, share: number) {
  // Wait until JourneyEnhancer has run (it sets the progress and the header offset).
  await page.waitForSelector("#jstory[data-progress]", { state: "attached" });
  await page.evaluate((s) => {
    document.documentElement.style.scrollBehavior = "auto";
    // The stage pins just below the site header, so the pinned range starts there.
    const head =
      document.querySelector("header.site")?.getBoundingClientRect().height ??
      0;
    const t = document.getElementById("jyTrack") as HTMLElement;
    const r = t.getBoundingClientRect();
    const stageH = (t.firstElementChild as HTMLElement).getBoundingClientRect()
      .height;
    window.scrollTo({
      top: r.top + scrollY - head + s * (r.height - stageH),
      behavior: "instant",
    });
  }, share);
}

/** How many steps the design says are reached at this scroll share. */
const expectedSteps = (share: number) =>
  STEP_T.filter((t) => ease(share) >= t - 0.004).length;

test.describe("Home journey section", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#jstory")).toBeAttached();
  });

  test("shows the six steps as real text", async ({ page }) => {
    for (const s of STEPS)
      await expect(page.locator("#jyCards")).toContainText(s.title);
  });

  for (const share of [0.15, 0.6]) {
    test(`activates the right cards and stars at ${share * 100}%`, async ({
      page,
    }) => {
      await scrollJourney(page, share);
      const n = expectedSteps(share);
      await expect(page.locator(".jy-card.on")).toHaveCount(n);
      // Stars outside the skyline light up with their step.
      for (let k = 0; k < STEPS.length - 1; k++) {
        const star = page.locator(`.jy-st[data-k="${k}"]`);
        if (k < n) await expect(star).toHaveClass(/\bon\b/);
        else await expect(star).not.toHaveClass(/\bon\b/);
      }
      await expect(page.locator("#jyDone")).toHaveAttribute("opacity", "0");
    });
  }

  test("arrives at 100%: ready text shows, skyline stars hide after the flash", async ({
    page,
  }) => {
    await scrollJourney(page, 1);
    await expect(page.locator(".jy-card.on")).toHaveCount(STEPS.length);
    await expect(page.locator("#jyDay")).toHaveText("07");
    await expect(page.locator("#jyDone")).toHaveAttribute("opacity", "1");
    await page.waitForTimeout(2000);
    for (const k of [STEPS.length - 1, STEPS.length]) {
      await expect(page.locator(`.jy-st[data-k="${k}"]`)).toHaveAttribute(
        "opacity",
        "0",
      );
    }
  });

  test("reduced motion shows the finished journey without movement", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const ctx = await browser.newContext({
      reducedMotion: "reduce",
      viewport: { width: 1440, height: 900 },
    });
    const page = await ctx.newPage();
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".jy-card.on")).toHaveCount(STEPS.length);
    await expect(page.locator("#jyDone")).toHaveAttribute("opacity", "1");
    await ctx.close();
  });
});
