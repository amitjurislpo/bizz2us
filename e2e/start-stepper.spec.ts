import { expect, test, type Page } from "@playwright/test";

/* Onboarding stepper + building panel: the current step is highlighted, earlier steps are
   green, later steps are locked; going back turns the later steps locked again.
   Needs the local database (a new test customer is created for the payment run). */

const PASSWORD = "NovaLabs2026x";
const STEPS = [
  "Your business",
  "State & type",
  "Company name",
  "What's next",
  "Your account",
];

async function states(page: Page): Promise<string[]> {
  return page.locator(".po-hst").evaluateAll((els) =>
    els.map((e) => {
      if (e.classList.contains("po-on")) return "on";
      if (e.classList.contains("po-ok")) return "ok";
      return "lock";
    }),
  );
}

async function expectStep(page: Page, current: number) {
  const want = STEPS.map((_, i) =>
    i + 1 === current ? "on" : i + 1 < current ? "ok" : "lock",
  );
  await expect.poll(() => states(page)).toEqual(want);
  // Only the current step has aria-current; locked ones are disabled; floors = current step.
  await expect(page.locator(".po-hst[aria-current='step']")).toHaveCount(1);
  await expect(page.locator(".po-hst.po-lock")).toHaveCount(
    STEPS.length - current,
  );
  for (const b of await page.locator(".po-hst.po-lock").all()) {
    await expect(b).toBeDisabled();
  }
  await expect(page.locator(".po-ffl.po-flon")).toHaveCount(current);
  await expect(page.locator(".po-bp-ft span")).toHaveText(
    `${Math.round(((current - 1) / 5) * 100)}% complete`,
  );
}

const cont = (page: Page) => page.getByRole("button", { name: "Continue" });

test("stepper is consistent from welcome to the account step, back and forth", async ({
  page,
}) => {
  await page.goto("/start?plan=start");
  // Welcome: no stepper, no building.
  await expect(page.locator(".po-hs")).toHaveCount(0);
  await page.getByRole("button", { name: "Get started" }).click();

  await expectStep(page, 1);
  await page.selectOption("#ind", "E-Commerce");
  await cont(page).click();

  await expectStep(page, 2);
  await expect(page.locator(".po-hst.po-ok small")).toHaveText("E-Commerce");
  await page.getByRole("button", { name: /Delaware · LLC/ }).click();
  await cont(page).click();

  await expectStep(page, 3);
  await expect(page.locator(".po-bp-gr")).toContainText("Delaware");
  await expect(page.locator(".po-bp-gr")).toContainText("E-Commerce");
  await page.fill("#cname", "Nova Labs");
  await page.selectOption("#cend", "LLC");
  await expect(page.locator(".po-bp-hd b")).toHaveText("Nova Labs LLC");
  await cont(page).click();

  await expectStep(page, 4);
  await cont(page).click();
  await expectStep(page, 5);
  await expect(
    page.getByRole("heading", { name: "Finish your account setup" }),
  ).toBeVisible();

  // Click a green step: it becomes current, everything after it is locked again.
  await page.getByRole("button", { name: /^.*Your business/ }).click();
  await expectStep(page, 1);
  await expect(page.locator("#ind")).toHaveValue("E-Commerce");
  // Locked steps cannot be clicked.
  await expect(
    page.locator(".po-hst", { hasText: "Your account" }),
  ).toBeDisabled();

  // Continue walks forward again, one step at a time.
  await cont(page).click();
  await expectStep(page, 2);
  await expect(
    page.getByRole("button", { name: /Delaware · LLC/ }),
  ).toHaveAttribute("aria-pressed", "true");

  // Browser Back / Forward keep the stepper in step with the page.
  await page.goBack();
  await expectStep(page, 1);
  await page.goForward();
  await expectStep(page, 2);

  // Reload keeps the answers and the stepper in step with the URL.
  await page.reload();
  await expectStep(page, 2);
  await expect(page.locator(".po-hst.po-ok small")).toHaveText("E-Commerce");
});

test("deep links cannot skip steps that are not answered", async ({ page }) => {
  await page.goto("/start?step=account");
  await expect(
    page.getByRole("heading", { name: "What are you building?" }),
  ).toBeVisible();
  await expectStep(page, 1);
});

test("stepper to payment success", async ({ page }) => {
  await page.goto("/start?plan=start");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.selectOption("#ind", "IT & SaaS");
  await cont(page).click();
  await page.getByRole("button", { name: /Wyoming · LLC/ }).click();
  await cont(page).click();
  await cont(page).click(); // company name is optional
  await expectStep(page, 4);
  await cont(page).click();
  await expectStep(page, 5);
  await page.fill("#fn", "Sam");
  await page.fill("#ln", "Smith");
  await page.fill(
    "#em",
    `e2e+stepper-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`,
  );
  await page.fill("#pw", PASSWORD);
  await page.fill("#pw2", PASSWORD);
  await page.getByRole("button", { name: "Done" }).click();
  await page.waitForURL("**/start/checkout");
  await page.fill("#cc", "4242424242424242");
  await page.fill("#exp", "1230");
  await page.fill("#cvc", "123");
  await page.locator("#payBtn").click();
  await page.waitForURL("**/start/success**");
  await expect(
    page.getByRole("heading", { name: "Payment successful" }),
  ).toBeVisible();
});
