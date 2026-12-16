import { expect, test } from "@playwright/test";
import { load, mockWarEra } from "./fixtures/warera";

// Profile hydration queues many WarEra requests behind the app's 250 ms scheduler, hence the long timeouts.

test("a mocked profile renders the trainer instead of an error", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Fila");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("a scouted profile eventually sees all four views (Market gated only by level)", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");
  const nav = page.getByRole("tablist", { name: "Delovi trenera" });
  // The strip shows a two-tab fallback until rules and profile have loaded.
  await expect(nav.getByRole("tab", { name: "Napredak" })).toBeVisible({ timeout: 20_000 });
  await expect(nav.getByRole("tab")).toHaveText(["Sada", "Ekonomija", "Market", "Napredak"]);
});

test("selecting a view writes it to the URL and Back returns", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");
  await page.getByRole("tab", { name: "Ekonomija" }).click();
  await expect(page).toHaveURL(/\?pogled=ekonomija/);
  await page.goBack();
  await expect(page.getByRole("tab", { name: "Sada" })).toHaveAttribute("aria-selected", "true");
});

test("an unrecognised view in the URL falls back to Sada", async ({ page }) => {
  // Only a slug that names no view falls back, e.g. a stale or hand-edited link.
  await mockWarEra(page);
  await page.goto("/Fila?pogled=nepostojece");
  await expect(page.getByRole("tab", { name: "Sada" })).toHaveAttribute("aria-selected", "true", { timeout: 40_000 });
});

test("a valid view in the URL is selected", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=napredak");
  await expect(page.getByRole("tab", { name: "Napredak" })).toHaveAttribute("aria-selected", "true", { timeout: 40_000 });
});

test("the view strip is keyboard navigable", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");
  await page.getByRole("tab", { name: "Sada" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Ekonomija" })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(page.getByRole("tab", { name: "Sada" })).toBeFocused();
});

test("the next move card states the move once with its consequences", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");

  const card = page.locator("[data-next-move-card]");
  await expect(card).toHaveCount(1, { timeout: 20_000 });
  await expect(card.getByText("Moj predlog")).toBeVisible();

  const headline = await card.getByRole("heading", { level: 2 }).textContent();
  expect(headline?.trim().length).toBeGreaterThan(0);

  // The move must not be repeated anywhere else on the page.
  await expect(page.getByText(headline!.trim(), { exact: true })).toHaveCount(1);
});

test("the move slides into the sticky bar only once the card has scrolled away", async ({ page }) => {
  // Short viewport so the page can scroll past the card.
  await page.setViewportSize({ width: 360, height: 520 });
  await mockWarEra(page);
  await page.goto("/Fila");
  await expect(page.locator(".trainer-sticky-move")).toHaveCount(0);
  // The card's IntersectionObserver must be mounted before scrolling past it.
  await expect(page.locator("[data-next-move-card]")).toBeVisible({ timeout: 20_000 });

  await page.mouse.wheel(0, 1200);
  await expect(page.locator(".trainer-sticky-move")).toBeVisible();
  await expect(page.locator("[data-next-move-card]")).not.toBeInViewport();
});

test("Sada shows the next skill and offers the pin; the fix list only when there is something to fix", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");

  await expect(page.getByRole("heading", { name: "Sledeći skill poen", exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Ovo je moj nalog" })).toBeVisible();

  // The fixture account has 10 companies and a limit of 6, so the only fix is the disabled four.
  const fixList = page.locator("section", { has: page.getByRole("heading", { name: "Ovo prvo popravi" }) });
  await expect(fixList.getByText("4 firme su isključene")).toBeVisible();
  await expect(fixList.locator(".improvement-tip")).toHaveCount(1);
});

test("pinning unlocks the owner views and survives a reload", async ({ page }) => {
  // Hydrates the profile twice (initial load and reload), so extend the 30 s default.
  test.setTimeout(60_000);
  await mockWarEra(page);
  await page.goto("/Fila");
  await page.getByRole("button", { name: "Ovo je moj nalog" }).click({ timeout: 20_000 });

  const nav = page.getByRole("tablist", { name: "Delovi trenera" });
  await expect(nav.getByRole("tab", { name: "Napredak" })).toBeVisible({ timeout: 20_000 });

  await page.reload();
  await expect(nav.getByRole("tab", { name: "Napredak" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Ovo je moj nalog" })).toHaveCount(0);
});

test("the fix list never shows more than three items", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");
  const tips = page.locator(".improvement-tip");
  expect(await tips.count()).toBeLessThanOrEqual(3);
});

test("Ekonomija shows a day of self-work first, then the four chain figures", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=ekonomija");

  // Scoped to the figures card: "Bruto izlaz" also appears in each company card's detail.
  const figures = page.locator(".economy-figures");
  await expect(figures).toBeVisible({ timeout: 20_000 });
  await expect(figures.getByText("Ostaje ti za prodaju")).toBeVisible();
  await expect(figures.getByText("Fali ti dnevno")).toBeVisible();
  await expect(figures.getByText("Bruto izlaz")).toBeVisible();
  await expect(figures.getByText("Pokriven ulaz")).toBeVisible();
  await expect(figures.locator("p").first()).toContainText("Samostalni rad");
});

test("the full resource table is open by default, and a reader's choice to collapse it is remembered", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=ekonomija");

  const table = page.getByRole("table", { name: "Proizvodnja i potrošnja po resursu" });
  await expect(table).toBeVisible({ timeout: 20_000 });

  await page.locator("summary", { hasText: "Svi resursi" }).click();
  await expect(table).toBeHidden();

  await page.reload();
  await expect(page.getByText("Ostaje ti za prodaju")).toBeVisible({ timeout: 20_000 });
  await expect(table).toBeHidden();
});

test("the company sort and filter controls narrow and reorder the list", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=ekonomija");
  await expect(page.getByText("Ostaje ti za prodaju")).toBeVisible({ timeout: 20_000 });

  const cards = page.locator(".company-card");
  await expect(cards.first()).toBeVisible();
  const totalCount = await cards.count();
  expect(totalCount).toBeGreaterThan(1);

  // "order" (problem companies first) is the default sort.
  await expect(page.getByLabel("Sortiraj")).toHaveValue("order");

  await page.getByLabel("Filtriraj").selectOption("disabled");
  const disabledCount = await cards.count();
  expect(disabledCount).toBeGreaterThan(0);
  expect(disabledCount).toBeLessThan(totalCount);

  await page.getByLabel("Sortiraj").selectOption("automation");
  await expect(cards).toHaveCount(disabledCount);
});

test("companies list problem accounts first and open on demand", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=ekonomija");

  const cards = page.locator(".company-card");
  await expect(cards.first()).toBeVisible({ timeout: 20_000 });
  expect(await cards.count()).toBeGreaterThan(0);

  // The fixture has 4 disabled companies among 10, so the first card must be a problem company,
  // not the first in profile.companies order.
  await expect(cards.first().locator(".company-chip.is-bad, .company-chip.is-warn").first()).toBeVisible();

  await expect(cards.first().locator(".company-detail")).toBeHidden();
  await cards.first().locator("summary").click();
  await expect(cards.first().locator(".company-detail")).toBeVisible();
});

test("Energija i rad sits in Ekonomija right after the daily figures, not on Sada, with no job-pay section", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=ekonomija");
  await expect(page.getByRole("heading", { name: "Energija i rad" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Plata od rada" })).toHaveCount(0);

  const headings = await page.locator(".trainer-card > h3").allTextContents();
  expect(headings.indexOf("Energija i rad")).toBe(headings.indexOf("Šta ti ekonomija donosi dnevno") + 1);

  await page.goto("/Fila");
  await expect(page.getByRole("heading", { name: "Energija i rad" })).toHaveCount(0);
});

test("Napredak carries levels, goal, trend and one report with a range switch", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");
  await page.getByRole("button", { name: "Ovo je moj nalog" }).click({ timeout: 20_000 });
  await page.getByRole("tab", { name: "Napredak" }).click();

  await expect(page.getByRole("heading", { name: "Sledeći nivoi" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Moj cilj" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Vrednost naloga" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "7 dana" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "30 dana" })).toBeVisible();

  // The breakdown comes from the profile's wealth object; the mocked history has the 4 points the
  // trend gate requires.
  await page.locator("summary", { hasText: "Detalji" }).click();
  await expect(page.getByText("Keš 2.505 G")).toBeVisible();
});

test("unpinning keeps Napredak visible but reverts it to the public-only view", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");
  await page.getByRole("button", { name: "Ovo je moj nalog" }).click({ timeout: 20_000 });

  const nav = page.getByRole("tablist", { name: "Delovi trenera" });
  await nav.getByRole("tab", { name: "Napredak" }).click();
  await expect(page.getByRole("heading", { name: "Moj cilj" })).toBeVisible({ timeout: 20_000 });

  await nav.getByRole("tab", { name: "Sada" }).click();
  await page.getByRole("button", { name: "Ovo nije moj nalog" }).click();

  await nav.getByRole("tab", { name: "Napredak" }).click();
  await expect(nav.getByRole("tab", { name: "Napredak" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Moj cilj" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ovo je moj nalog" })).toBeVisible();
});

test("Market appears once the profile's own level clears the gate, regardless of pin state", async ({ page }) => {
  await mockWarEra(page);
  // Level 4 is below the fixture's marketMinLevel of 7 (gameConfig.getGameConfig.json).
  await page.route("https://api2.warera.io/trpc/user.getUserById**", async (route) => {
    const payload = load("user.getUserById");
    payload.result.data.leveling.level = 4;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
  });

  await page.goto("/Fila");
  const nav = page.getByRole("tablist", { name: "Delovi trenera" });
  await expect(nav.getByRole("tab", { name: "Napredak" })).toBeVisible({ timeout: 20_000 });
  await expect(nav.getByRole("tab", { name: "Market" })).toHaveCount(0);

  // Pinning does not bypass the level gate.
  await page.getByRole("button", { name: "Ovo je moj nalog" }).click();
  await expect(nav.getByRole("tab", { name: "Market" })).toHaveCount(0);
});

test("an unspent skill point shows the skill-saving tip on Sada", async ({ page }) => {
  await mockWarEra(page);
  // The tip needs an active beginner skill plan (level <= 25); the base fixture is level 45.
  await page.route("https://api2.warera.io/trpc/user.getUserById**", async (route) => {
    const payload = load("user.getUserById");
    payload.result.data.leveling.level = 14;
    payload.result.data.leveling.availableSkillPoints = 2;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
  });

  await page.goto("/Fila");
  await expect(page.getByRole("heading", { name: "Sledeći skill poen", exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".trainer-tip")).toContainText("neraspoređen");
});

test("the sticky header shows the username while the profile is still loading", async ({ page }) => {
  await mockWarEra(page);
  await page.route("https://api2.warera.io/trpc/user.getUserById**", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });

  await page.goto("/Fila", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Fila");
  // The loading section has no ARIA "status" role, so assert on its text.
  await expect(page.getByText("Pregledam tvoj nalog")).toBeVisible();
});

test("an API failure shows one recoverable message", async ({ page }) => {
  // gameConfig.getGameConfig always fails, so useRulesQuery retries 3 times with exponential backoff
  // behind the shared request scheduler. It settles after about 24 s, past the default test and
  // assertion timeouts.
  test.setTimeout(60_000);
  await mockWarEra(page);
  await page.route("https://api2.warera.io/trpc/gameConfig.getGameConfig**", (route) =>
    route.fulfill({ status: 500, contentType: "application/json", body: "{}" }));

  await page.goto("/Fila");
  await expect(page.getByRole("alert")).toHaveCount(1, { timeout: 40_000 });
  await expect(page.getByRole("button", { name: "Probaj ponovo" })).toBeVisible();
});

test("a username the mock cannot resolve shows a not-found message that still names the profile", async ({ page }) => {
  test.setTimeout(30_000);
  await mockWarEra(page);
  // An empty userIds list from search.searchAnything means "no such account": profileQuery.data
  // resolves to null instead of erroring.
  await page.route("https://api2.warera.io/trpc/search.searchAnything**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ result: { data: { userIds: [] } } }) }));

  await page.goto("/NeplostojiOvakavIgrac");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NeplostojiOvakavIgrac", { timeout: 20_000 });
  await expect(page.getByRole("alert")).toContainText("NeplostojiOvakavIgrac");
});

test("no element on the profile page is wider than a phone viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockWarEra(page);
  await page.goto("/Fila");
  await expect(page.getByRole("heading", { name: "Sledeći skill poen", exact: true })).toBeVisible({ timeout: 20_000 });

  const offenders = await page.evaluate(() => {
    const viewportWidth = window.innerWidth;
    const found: string[] = [];
    document.querySelectorAll("body *").forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width > viewportWidth + 1) {
        found.push(`${el.tagName}.${el.className}`);
      }
    });
    return found;
  });

  expect(offenders).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("switching views while scrolled brings the new view's content out from under the sticky header", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockWarEra(page);
  await page.goto("/Fila");
  await expect(page.getByRole("heading", { name: "Sledeći skill poen", exact: true })).toBeVisible({ timeout: 20_000 });

  await page.mouse.wheel(0, 800);
  await page.getByRole("tab", { name: "Ekonomija" }).click();

  const stickyBottom = await page.evaluate(() => document.querySelector(".trainer-sticky-group")!.getBoundingClientRect().bottom);
  const figuresTop = await page.evaluate(() => document.querySelector(".economy-figures")!.getBoundingClientRect().top);
  expect(figuresTop).toBeGreaterThanOrEqual(stickyBottom);
});

test("the profile page has no embedded manual accordion", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");

  // The manual lives on /vodic (GuidePage.tsx), not inline on the profile page.
  await expect(page.getByRole("heading", { name: "Priručnik za početak i kasnije nedoumice" })).toHaveCount(0);
});

test("the guide nudge points at the manual once, and never reappears once dismissed", async ({ page }) => {
  // Two profile hydrations (initial load and reload); each can take ~24 s under parallel load.
  test.setTimeout(120_000);
  await mockWarEra(page);
  await page.goto("/Fila");

  const nudge = page.getByRole("button", { name: "Otvori priručnik" });
  await expect(nudge).toBeVisible({ timeout: 40_000 });
  await page.getByRole("button", { name: "Kasnije" }).click();
  await expect(nudge).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Sledeći skill poen", exact: true })).toBeVisible({ timeout: 40_000 });
  await expect(nudge).toHaveCount(0);
});

test("opening the guide nudge navigates to the manual and never shows again", async ({ page }) => {
  // Two profile hydrations, as in the test above.
  test.setTimeout(120_000);
  await mockWarEra(page);
  await page.goto("/Fila");

  await page.getByRole("button", { name: "Otvori priručnik" }).click({ timeout: 40_000 });
  await expect(page).toHaveURL(/\/vodic$/);

  await page.goto("/Fila");
  await expect(page.getByRole("heading", { name: "Sledeći skill poen", exact: true })).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole("button", { name: "Otvori priručnik" })).toHaveCount(0);
});

test("Sada shows the war/eco path, general warnings and alternative-move scenarios", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");
  await expect(page.getByRole("heading", { name: "Sledeći skill poen", exact: true })).toBeVisible({ timeout: 20_000 });

  await expect(page.getByText("Ako ideš u rat", { exact: true })).toBeVisible();
  await expect(page.getByText("Ako ostaješ na ekonomiji", { exact: true })).toBeVisible();

  // CollapsibleSection defaults to open, so the content is already visible without a click.
  await expect(page.getByText("Opšta upozorenja")).toBeVisible();
  await expect(page.locator(".warning-list li").first()).toBeVisible();

  const scenarioHeading = page.getByText("Šta ako izabereš drugi potez");
  if (await scenarioHeading.count()) {
    await expect(page.locator(".scenario-row").first()).toBeVisible();
  }
});

test("the sticky header carries market status and the current bottleneck", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");
  const figures = page.locator(".trainer-sticky-figures");
  await expect(figures).toBeVisible({ timeout: 20_000 });
  await expect(figures.getByText(/^market:/)).toBeVisible();
  await expect(figures.getByText(/^koči:/)).toBeVisible();
});

test("a company card's detail shows home region, break room and what that means for employees", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=ekonomija");
  const cards = page.locator(".company-card");
  await expect(cards.first()).toBeVisible({ timeout: 20_000 });
  // The fixture player is a Serbian citizen whose companies all stand abroad.
  await expect(cards.first().locator(".company-chip", { hasText: "van matične regije" })).toBeVisible();
  await cards.first().locator("summary").click();
  const detail = cards.first().locator(".company-detail");
  await expect(detail).toBeVisible();
  await expect(detail).toContainText("Matična regija");
  await expect(detail).toContainText("Break room");
  await expect(detail).toContainText("nije u matičnoj regiji tvoje države");
  await expect(detail).not.toContainText(/Bonus se sastoji|maksimum za ovaj proizvod/);
});

test("Ostale veštine includes Menadžment with its value and a level bar", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");
  await expect(page.getByRole("heading", { name: "Sledeći skill poen", exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Ostale veštine")).toBeVisible();
  const list = page.locator(".other-skills-list");
  await expect(list.getByText("Menadžment")).toBeVisible();
  await expect(list.locator("li", { hasText: "Menadžment" }).locator(".skill-level-bar")).toBeVisible();
  // Each box carries its level number so state does not rely on colour alone (skillPresentation.ts).
  await expect(list.locator("li", { hasText: "Menadžment" }).locator(".skill-level-box").first()).toHaveText("1");
});

test("the focus skill renders as the full game-like card with its level meter", async ({ page }) => {
  await mockWarEra(page);
  // The level-45 base fixture is past the level-25 plan window, where SkillFocusCard shows its
  // "no plan" fallback.
  await page.route("https://api2.warera.io/trpc/user.getUserById**", async (route) => {
    const payload = load("user.getUserById");
    payload.result.data.leveling.level = 14;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
  });

  await page.goto("/Fila");
  const focusSection = page.locator("section", { has: page.getByRole("heading", { name: "Sledeći skill poen", exact: true }) });
  await expect(focusSection.locator(".skill-game-card")).toBeVisible({ timeout: 20_000 });
  await expect(focusSection.locator(".skill-level-bar .skill-level-box")).toHaveCount(10);
});

test("the resource table columns carry explanatory tooltips", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=ekonomija");
  await expect(page.getByText("Ostaje ti za prodaju")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Objašnjenje: Praviš" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Objašnjenje: Trošiš" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Objašnjenje: Saldo" })).toBeVisible();
});

test("Energija i rad prices a day of self-work and shows the energy bar", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=ekonomija");
  const card = page.locator("section", { has: page.getByRole("heading", { name: "Energija i rad" }) });
  await expect(card).toBeVisible({ timeout: 20_000 });

  await expect(card.locator(".work-pay-figure").first()).toContainText("dnevno od samostalnog rada");
  await expect(card.getByText("Po jednom radu")).toBeVisible();
  await expect(card.getByText("Energija sada")).toBeVisible();
  await expect(card.getByText("Puna za")).toBeVisible();
  await expect(card.getByText(/Tri kandidata za posao i trening zaposlenog troše po 10 energije/)).toBeVisible();
});

test("a level-10+ profile sees a manager pay estimate from the live wage band", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=ekonomija");
  const card = page.locator("section", { has: page.getByRole("heading", { name: "Energija i rad" }) });
  await expect(card.getByRole("heading", { name: "Posao menadžera" })).toBeVisible({ timeout: 20_000 });
  await expect(card.getByText(/dnevno kao menadžer/)).toBeVisible();
  await expect(card.getByText("Po satu")).toBeVisible();
  await expect(card.getByText(/ide uz samostalni rad/)).toBeVisible();
});

test("below level 10 the manager job says when it opens", async ({ page }) => {
  await mockWarEra(page);
  await page.route("https://api2.warera.io/trpc/user.getUserById**", async (route) => {
    const payload = load("user.getUserById");
    payload.result.data.leveling.level = 8;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
  });

  await page.goto("/Fila?pogled=ekonomija");
  const card = page.locator("section", { has: page.getByRole("heading", { name: "Energija i rad" }) });
  await expect(card.getByText(/Otključava se na nivou 10/)).toBeVisible({ timeout: 20_000 });
  await expect(card.getByText(/dnevno kao menadžer/)).toHaveCount(0);
});

test("Zaposleni counts employee slots and sends companies abroad home", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=ekonomija");
  const card = page.locator("section", { has: page.getByRole("heading", { name: "Zaposleni" }) });
  await expect(card).toBeVisible({ timeout: 20_000 });
  await expect(card.getByText("Mesta za zaposlene")).toBeVisible();
  await expect(card.getByText("Van matične regije")).toBeVisible();
  await expect(card.getByText(/u matičnu regiju svoje države/)).toBeVisible();
  await expect(card.getByText("Pravila za zaposlene")).toBeVisible();
});

test("the market watchlist tracks a resource, shows its price and lets you save a price target", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=market");
  await expect(page.getByRole("heading", { name: "Prati važne cene" })).toBeVisible({ timeout: 20_000 });

  const watchOptions = page.locator(".watch-options label");
  const extra = watchOptions.nth(3).locator("input[type=checkbox]");
  await extra.check();
  await expect(extra).toBeChecked();

  const list = page.locator(".market-watch-list li");
  await expect(list).toHaveCount(4);
  await expect(list.last().locator("small")).toContainText("Nema još dovoljno zapisa");

  await list.last().locator("input[type=number]").fill("1.5");
  await list.last().locator("input[type=number]").blur();
  await expect(page.getByText(/Javiću ti kada/)).toBeVisible();

  // Wait for the persisted value before reloading so the reload does not race the localStorage write.
  await page.waitForFunction(() => {
    const raw = window.localStorage.getItem("warera-trener-workspace-696f63df2b85f46da385ad36-market-items");
    return raw !== null && JSON.parse(raw).length === 4;
  });

  await page.reload();
  await expect(page.getByRole("heading", { name: "Prati važne cene" })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".market-watch-list li")).toHaveCount(4);
});

test("the next affordable move reminder is created and listed in Moje stvari", async ({ page }) => {
  await mockWarEra(page);
  // The default fixture is at its company cap, so recommend.ts yields no nextInvestment (see
  // needsCompanySlotForEcoExpansion). Two companies leave room for a "build the next company" plan,
  // and zero money keeps it unaffordable.
  await page.route("https://api2.warera.io/trpc/company.getCompanies**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ result: { data: { items: ["6a216faacd5f7939501617d7", "6a25f70d9cb6a6b9f90e210a"] } } }),
    }));
  await page.route("https://api2.warera.io/trpc/user.getUserById**", async (route) => {
    const payload = load("user.getUserById");
    payload.result.data.stats.wealth.money = 0;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
  });

  await page.goto("/Fila");
  await page.getByRole("button", { name: "Ovo je moj nalog" }).click({ timeout: 20_000 });

  const button = page.getByRole("button", { name: /Podseti me za sledeći potez/ });
  await expect(button).toBeVisible({ timeout: 20_000 });
  await button.click();
  await expect(page.getByText("Podsetnik je sačuvan.")).toBeVisible();

  await page.getByRole("button", { name: "Moje stvari" }).click();
  await expect(page.getByRole("dialog", { name: "Moje stvari" })).toBeVisible();
  await expect(page.getByText(/Proveri da li sada možeš da uradiš potez/)).toBeVisible();
});

test("the energy-full reminder is created from Energija i rad and listed in Moje stvari", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila");
  await page.getByRole("button", { name: "Ovo je moj nalog" }).click({ timeout: 20_000 });
  await page.getByRole("tab", { name: "Ekonomija" }).click();
  await expect(page.getByRole("heading", { name: "Energija i rad" })).toBeVisible({ timeout: 20_000 });

  const button = page.getByRole("button", { name: /Podseti me kad se energija napuni/ });
  await expect(button).toBeVisible({ timeout: 20_000 });
  await button.click();
  await expect(page.getByText("Podsetnik je sačuvan.")).toBeVisible();

  await page.getByRole("button", { name: "Moje stvari" }).click();
  await expect(page.getByRole("dialog", { name: "Moje stvari" })).toBeVisible();
  await expect(page.getByText(/Energija ti je puna/)).toBeVisible();
});

test("the mentor summary button copies a share summary to the clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await mockWarEra(page);
  await page.goto("/Fila");
  await page.getByRole("button", { name: "Ovo je moj nalog" }).click({ timeout: 20_000 });
  await page.getByRole("tab", { name: "Napredak" }).click();

  const button = page.getByRole("button", { name: "Kopiraj sažetak za mentora" });
  await expect(button).toBeVisible({ timeout: 20_000 });
  await button.click();
  await expect(page.getByText("Sažetak je kopiran.")).toBeVisible();

  const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboardText).toContain("Fila, nivo");
});

test("the wealth trend section always shows the breakdown, even before the sparkline has enough history", async ({ page }) => {
  await mockWarEra(page);
  await page.route("**/api/wealth-history**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ history: [] }) }));

  await page.goto("/Fila");
  await page.getByRole("button", { name: "Ovo je moj nalog" }).click({ timeout: 20_000 });
  await page.getByRole("tab", { name: "Napredak" }).click();

  await expect(page.getByRole("heading", { name: "Vrednost naloga" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Trend će se pojaviti kada se pronađu bar 4 stvarna dnevna zapisa.")).toBeVisible();

  await page.locator("summary", { hasText: "Detalji" }).click();
  await expect(page.getByText(/^Keš /)).toBeVisible();
});

test("without a connected account, Zaposleni explains how to connect one and focuses the key field", async ({ page }) => {
  await mockWarEra(page);
  await page.goto("/Fila?pogled=ekonomija");
  const card = page.locator("section", { has: page.getByRole("heading", { name: "Zaposleni" }) });
  await expect(card.getByText(/Poveži WarEra nalog i ovde ćeš videti zaposlene po firmama/)).toBeVisible({ timeout: 20_000 });
  const guide = card.locator("summary", { hasText: "Kako da povežem nalog?" });
  await expect(guide).toBeVisible({ timeout: 20_000 });
  await guide.click();
  await expect(page.getByText("Create an API key")).toBeVisible();

  await page.getByRole("button", { name: "Unesi kopirani ključ" }).click();
  await expect(page.locator("#warera-api-key-input")).toBeFocused();
});

async function connectKey(page: import("@playwright/test").Page) {
  await page.addInitScript(() => window.localStorage.setItem("warera-trener-api-key", "test-key"));
}

test("with a connected account, Zaposleni shows the workforce and what to fix", async ({ page }) => {
  await mockWarEra(page);
  await connectKey(page);
  await page.goto("/Fila?pogled=ekonomija");
  const card = page.locator("section", { has: page.getByRole("heading", { name: "Zaposleni" }) });
  await expect(card.getByText("Rade")).toBeVisible({ timeout: 20_000 });
  await expect(card.getByText("6 od 6 mesta")).toBeVisible();
  await expect(card.getByText("Odlaze u penziju za 3 dana ili manje")).toBeVisible();
  await expect(card.getByText(/Ana Đurić, Dragan Kostić/)).toBeVisible();
  await expect(card.getByText("4 u isključenim firmama")).toBeVisible();
  await expect(card.getByText("Alat je skoro istrošen")).toBeVisible();
  const table = card.getByRole("table", { name: "Zaposleni po firmama" });
  await expect(table.getByRole("row")).toHaveCount(8);
  await expect(table.getByRole("rowheader", { name: "Isključene (4)" })).toBeVisible();
});

test("a rejected key says so instead of showing an empty workforce", async ({ page }) => {
  await mockWarEra(page);
  await connectKey(page);
  await page.route("https://api2.warera.io/trpc/employee.getCompanyRoster**", (route) =>
    route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: { message: "API token required" } }) }),
  );
  await page.goto("/Fila?pogled=ekonomija");
  const card = page.locator("section", { has: page.getByRole("heading", { name: "Zaposleni" }) });
  await expect(card.getByText("WarEra nije prihvatio sačuvani ključ. Proveri ga u zaglavlju.")).toBeVisible({ timeout: 20_000 });
});

test("Sada points a connected player at the most urgent workforce problem", async ({ page }) => {
  await mockWarEra(page);
  await connectKey(page);
  await page.goto("/Fila");
  const nudge = page.locator(".trainer-warning", { hasText: "Zaposleni:" });
  await expect(nudge).toBeVisible({ timeout: 20_000 });
  await nudge.getByRole("button", { name: "Otvori zaposlene" }).click();
  await expect(page).toHaveURL(/pogled=ekonomija/);
});
