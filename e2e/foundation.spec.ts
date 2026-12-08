import { expect, test } from "@playwright/test";

test("home page renders the hero with one main action", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Your USA Business. Built Beyond Borders.",
    }),
  ).toBeVisible();
  const heroLinks = page.locator("#hero .ctas a");
  await expect(heroLinks).toHaveCount(1);
  await expect(heroLinks.first()).toHaveText(/Start your business/);
  await expect(page.locator("#hero")).not.toContainText("Manage your business");
  await expect(page.locator("#hero")).not.toContainText("Global plan");
});

test("pick your business shows three cards with the Start price", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#whoTabs button")).toHaveText([
    "E-Commerce",
    "IT Services",
    "Startups & Founders",
  ]);
  await expect(page.locator("#whoPanel .who-price")).toContainText("$");
  const hrefs = await page
    .locator("#whoPanel a")
    .evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
  expect(hrefs.every((h) => !h.startsWith("#"))).toBe(true);
});

test("onboard your own business is the last section", async ({ page }) => {
  await page.goto("/");
  const last = await page.locator(".home-wrap > section").evaluateAll(
    (ss) =>
      ss
        .map((s) => ({ id: s.id, order: Number(getComputedStyle(s).order) }))
        .sort((a, b) => a.order - b.order)
        .at(-1)?.id,
  );
  expect(last).toBe("onboard");
  await expect(page.locator("#onboard a")).toHaveAttribute("href", "/start");
});
