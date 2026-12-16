import { expect, test } from "@playwright/test";
import { mockWarEra } from "./fixtures/warera";

// Visual-review captures from the committed fixtures (deterministic, offline, no live API).
// Run: npx playwright test tests/e2e/screenshots.spec.ts. Output: output/playwright/screens/.
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };

const VIEWS = ["sada", "ekonomija", "market", "napredak"] as const;

// A view is rendered once one of its own blocks exists; ".trainer-view" alone also matches the
// loading state.
const READY: Record<string, string> = {
  sada: ".next-move",
  ekonomija: ".economy-figures",
  market: ".market-watch-list, .market-panel, .trainer-card",
  napredak: ".wealth-card, .goal-picker",
};

async function openProfile(page: import("@playwright/test").Page, view: string) {
  await page.goto(view === "sada" ? "/Fila" : `/Fila?pogled=${view}`);
  await expect(page.locator(READY[view]).first()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("tablist", { name: "Delovi trenera" })).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(500);
}

for (const [label, size] of [["phone", PHONE], ["desktop", DESKTOP]] as const) {
  test(`capture ${label}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize(size);
    await mockWarEra(page);

    // Pin the profile so the owner-only views render with their real content.
    await page.goto("/Fila");
    await expect(page.locator(".next-move")).toBeVisible({ timeout: 60_000 });
    const pin = page.getByRole("button", { name: "Ovo je moj nalog" });
    if (await pin.count()) await pin.click({ timeout: 40_000 });

    for (const view of VIEWS) {
      await openProfile(page, view);
      await page.screenshot({ path: `output/playwright/screens/${label}-${view}.png`, fullPage: true });
    }

    await page.goto("/vodic");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 20_000 });
    await page.screenshot({ path: `output/playwright/screens/${label}-vodic.png`, fullPage: true });
  });
}
