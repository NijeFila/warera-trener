import { expect, test } from "@playwright/test";
import { mockWarEra } from "./fixtures/warera";

test("feedback remains usable on a short mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto("/");
  await page.getByRole("button", { name: "Komentar" }).click();
  await page.getByRole("button", { name: "Pošalji" }).click();

  await expect(page.getByText("Upiši temu poruke.")).toBeVisible();
  await expect(page.getByText("Upiši poruku.")).toBeVisible();
  await expect(page.getByLabel("Tema")).toBeFocused();
  await expect(page.getByRole("button", { name: "Pošalji" })).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("overflow", "hidden");

  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Komentar" })).toBeFocused();
});

// The wide roadmap table must scroll inside .table-wrap instead of stretching the page grid.
test("no element on /vodic is wider than a phone viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/vodic");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Postavi ekonomiju");
  // The roadmap table renders only after prices and rules have loaded.
  await expect(page.locator(".table-wrap")).toBeVisible({ timeout: 20_000 });

  // The table itself is wider than the viewport by design, so skip everything inside .table-wrap.
  const offenders = await page.evaluate(() => {
    const viewportWidth = window.innerWidth;
    const found: string[] = [];
    document.querySelectorAll("body *").forEach((el) => {
      if (el.closest(".table-wrap")) return;
      const rect = el.getBoundingClientRect();
      if (rect.width > viewportWidth + 1) {
        found.push(`${el.tagName}.${el.className}`);
      }
    });
    return found;
  });

  expect(offenders).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  const tableWrapScrolls = await page.evaluate(() => {
    const wrap = document.querySelector(".table-wrap");
    return wrap ? wrap.scrollWidth > wrap.clientWidth : false;
  });
  expect(tableWrapScrolls).toBe(true);
});

test("stable routes expose crawl policy and unknown routes return 404", async ({ page, request }) => {
  await page.goto("/vodic");
  await expect(page).toHaveTitle(/WarEra vodič/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Postavi ekonomiju");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "index,follow");

  const profile = await request.get("/SomePlayer");
  expect(profile.status()).toBe(200);
  expect(await profile.text()).toContain('content="noindex,follow"');
  expect((await request.get("/missing/nested")).status()).toBe(404);
});

test("skip link bypasses the sticky header", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Preskoči na sadržaj" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});

test("fast route loading does not flash a visible status", async ({ page }) => {
  await page.route(/(?:TrainerPage[^/]*\.js|src\/pages\/TrainerPage\.tsx)/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    await route.continue();
  });

  await page.goto("/TestPlayer", { waitUntil: "domcontentloaded" });
  const loadingStatus = page.getByText("Učitavam stranu…");
  const earlyVisibility = [];

  for (let sample = 0; sample < 6; sample += 1) {
    earlyVisibility.push(await loadingStatus.isVisible());
    await page.waitForTimeout(25);
  }

  expect(earlyVisibility).not.toContain(true);
  await expect(loadingStatus).toBeVisible({ timeout: 900 });
});

test("the guide shows its reference sections and has no country bonus section", async ({ page }) => {
  await page.goto("/vodic");
  await expect(page.getByRole("heading", { name: "Odakle zlato dolazi" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Šta je novo u v0.28" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Matična regija, porezi i vlada" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Državni bonus i specijalizacija" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Pilula, bonusi i ritam" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Šta vredi juriti" })).toBeVisible();
});

test("the header carries profile search and the personal tools drawer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Proveri WarEra nalog" })).toBeVisible();

  await page.getByRole("button", { name: "Moje stvari" }).click();
  await expect(page.getByRole("dialog", { name: "Moje stvari" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Napravi kopiju podataka" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Moje stvari" })).toBeFocused();
});

test("the header search suggestion navigates to the picked profile", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/");
  const searchInput = page.getByRole("combobox", { name: "Proveri WarEra nalog" });
  await searchInput.fill("fi");
  await page.getByRole("option", { name: /Fila/ }).click();
  await expect(page).toHaveURL(/\/Fila$/);

  // The typed text and the dropdown must not stay on screen after navigating.
  await expect(searchInput).toHaveValue("");
  await expect(page.locator("#header-search-results")).toHaveCount(0);
});

test("submitting the header search also clears it", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/");
  const searchInput = page.getByRole("combobox", { name: "Proveri WarEra nalog" });
  await searchInput.fill("Fila");
  await searchInput.press("Enter");
  await expect(page).toHaveURL(/\/Fila$/);
  await expect(searchInput).toHaveValue("");
});

test("the header search suggestion can be picked with the keyboard", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/");
  const searchInput = page.getByRole("combobox", { name: "Proveri WarEra nalog" });
  await searchInput.fill("fi");
  const option = page.getByRole("option", { name: /Fila/ });
  await expect(option).toBeVisible();

  await searchInput.press("ArrowDown");
  await expect(option).toHaveAttribute("aria-selected", "true");
  await expect(searchInput).toHaveAttribute("aria-activedescendant", "header-search-option-0");

  await searchInput.press("Enter");
  await expect(page).toHaveURL(/\/Fila$/);
  await expect(searchInput).toHaveValue("");
});

test("Escape clears the highlighted header search suggestion without closing the list", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/");
  const searchInput = page.getByRole("combobox", { name: "Proveri WarEra nalog" });
  await searchInput.fill("fi");
  const option = page.getByRole("option", { name: /Fila/ });
  await expect(option).toBeVisible();
  await searchInput.press("ArrowDown");
  await expect(option).toHaveAttribute("aria-selected", "true");

  await searchInput.press("Escape");
  await expect(option).toHaveAttribute("aria-selected", "false");
  await expect(option).toBeVisible();
});
