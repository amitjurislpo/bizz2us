import { expect, test, type Page } from "@playwright/test";

/* New Pricing → onboarding → account → checkout → success flow (mock payment provider).
   Needs the local database (every run creates new test customers with unique emails). */

const PASSWORD = "NovaLabs2026x";

function uniqueEmail(tag: string): string {
  return `e2e+${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

async function onboard(page: Page, email: string) {
  await expect(
    page.getByRole("heading", { name: "Start your US company" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Get started" }).click();

  await expect(
    page.getByRole("heading", { name: "What are you building?" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.selectOption("#ind", "E-Commerce");
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("button", { name: /Delaware · LLC/ }).click();
  await expect(
    page.getByRole("button", { name: /Delaware · LLC/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Continue" }).click();

  // Name validation from the prototype.
  await page.fill("#cname", "Nova Labs LLC");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.locator("#nameErr")).toContainText("Entity ending");
  await page.fill("#cname", "Nova Labs");
  await page.selectOption("#cend", "LLC");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(
    page.getByRole("heading", { name: "Here's what happens next" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(
    page.getByRole("heading", { name: "Finish your account setup" }),
  ).toBeVisible();
  await page.fill("#fn", "Sam");
  await page.fill("#ln", "Smith");
  await page.fill("#em", email);
  await page.fill("#pw", PASSWORD);
  await page.fill("#pw2", "Different123");
  await expect(page.locator("#pwErr")).toHaveText("Passwords do not match");
  await expect(page.getByRole("button", { name: "Done" })).toBeDisabled();
  await page.fill("#pw2", PASSWORD);
  await page.getByRole("button", { name: "Done" }).click();
  await page.waitForURL("**/start/checkout");
}

async function payByCard(page: Page) {
  await page.fill("#cc", "4242424242424242");
  await page.fill("#exp", "1230");
  await page.fill("#cvc", "123");
  await page.locator("#payBtn").click();
  await page.waitForURL("**/start/success**");
  await expect(
    page.getByRole("heading", { name: "Payment successful" }),
  ).toBeVisible();
}

test("logged-out visitor: pricing → onboarding → account → pay → add registered agent", async ({
  page,
}) => {
  await page.goto("/pricing");
  await expect(
    page.getByRole("heading", {
      name: "The only two products you need to start and run your company.",
    }),
  ).toBeVisible();
  // No login wall: the start flow opens for a logged-out visitor.
  await page.getByRole("link", { name: "Get started" }).first().click();
  await page.waitForURL("**/start**");
  await onboard(page, uniqueEmail("agent"));

  const summary = page.getByTestId("order-summary");
  await expect(summary).toContainText("Start · LLC · Delaware");
  await expect(summary).toContainText("$399");
  await expect(summary).toContainText("−$300");
  await expect(page.getByTestId("total-today")).toHaveText("$99");
  // INR is display only.
  await page.getByRole("button", { name: /₹/ }).click();
  await expect(page.getByTestId("total-today")).toHaveText("₹8,365.50");
  await page.getByRole("button", { name: /\$99/ }).first().click();

  await payByCard(page);
  await expect(page.getByTestId("receipt")).toContainText("$99 · Card");
  await expect(page.getByText("REQUIRED TO FILE YOUR COMPANY")).toBeVisible();
  await page
    .getByRole("button", { name: "Add registered agent · Pay $289" })
    .click();
  await expect(page.getByText("Registered agent added ✓")).toBeVisible();
});

test("skipping the registered agent shows 'Action needed' in the dashboard", async ({
  page,
}) => {
  await page.goto("/start?plan=start");
  await onboard(page, uniqueEmail("skip"));
  await payByCard(page);
  await page.getByRole("button", { name: "I'll decide later" }).click();
  await expect(
    page.getByText(
      "we can't file your company until a registered agent is added",
    ),
  ).toBeVisible();
  await page.getByRole("link", { name: /Go to my dashboard/ }).click();
  await page.waitForURL("**/account/dashboard**");
  await expect(
    page.getByRole("heading", { name: "Action needed: add registered agent" }),
  ).toBeVisible();
});

test("Bizz2US One pay-once total is $1,999", async ({ page }) => {
  await page.goto("/pricing");
  await page.getByRole("button", { name: /Pay once/ }).click();
  await page.getByRole("link", { name: "Start with Bizz2US One" }).click();
  await page.waitForURL("**/start**");
  await onboard(page, uniqueEmail("one"));

  const summary = page.getByTestId("order-summary");
  await expect(summary).toContainText(
    "Bizz2US One · 12 months · LLC · Delaware",
  );
  await expect(summary).toContainText("$2,388");
  await expect(summary).toContainText("Pay-once saving");
  await expect(summary).toContainText("−$389");
  await expect(page.getByTestId("total-today")).toHaveText("$1,999");
  await payByCard(page);
  await expect(
    page.getByText("Registered agent: included in your plan ✓"),
  ).toBeVisible();
});
