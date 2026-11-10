import { test, expect } from "@playwright/test";
test("idea modal closes after saving; whole card opens; outside click persists", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Tambah ide", exact: true }).click();
  await page.getByLabel("Ide / judul").fill("Test idea");
  await page.getByRole("button", { name: "Save & close" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Bank Ideas", exact: true }).click();
  await page
    .locator("article")
    .filter({ hasText: "Test idea" })
    .click({ position: { x: 15, y: 220 } });
  await expect(page.locator("dialog")).toBeVisible();
  await page.getByLabel("Angle", { exact: true }).fill("Saved angle");
  await page.mouse.click(5, 5);
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: "Bank Ideas", exact: true }).click();
  await page
    .getByRole("button", { name: "Buka Test idea", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Angle", exact: true }),
  ).toHaveValue("Saved angle");
});
test("content navigation, script scrolling and three-version history", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Rencanakan konten", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "IDEA-001 Michelin Guide" }).click();
  await page.getByRole("button", { name: "Buka script", exact: true }).click();
  await page.locator(".tiptap").fill("A long script. ".repeat(600));
  await expect(page.locator(".editor-scroll")).toBeVisible();
  expect(
    await page
      .locator(".editor-scroll")
      .evaluate((e) => e.scrollHeight > e.clientHeight),
  ).toBe(true);
  for (let i = 0; i < 4; i++)
    await page
      .getByRole("button", { name: "Save version", exact: true })
      .click();
  await page.getByRole("button", { name: "Riwayat (3)" }).click();
  await expect(
    page.getByRole("button", { name: "Restore", exact: true }),
  ).toHaveCount(3);
  await page.getByRole("button", { name: "Back ke detail konten" }).click();
  await expect(page.getByLabel("Format TikTok")).toBeVisible();
  await page.getByLabel("Format TikTok").selectOption("Carousel");
  await expect(
    page.getByLabel("Status produksi").locator("option"),
  ).toContainText([
    "Direncanakan",
    "Scripting",
    "Desain",
    "Review",
    "Siap Tayang",
    "Published",
  ]);
  await page.getByRole("button", { name: "Save & close" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await expect(page.getByText("Carousel · TikTok")).toBeVisible();
});
test("mobile and desktop use viewport width and stable navigation", async ({
  page,
}) => {
  for (const width of [390, 1440, 2400]) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Content Overview" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const x = (await page.locator(".page").boundingBox()).x;
    await page.getByRole("button", { name: "Bank Ideas", exact: true }).click();
    expect((await page.locator(".page").boundingBox()).x).toBe(x);
  }
});
test("calendar drag changes date, preserves time, and supports Undo", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Rencanakan konten", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "IDEA-001 Michelin Guide" }).click();
  await page
    .getByLabel("Rencana tayang (WIB)", { exact: true })
    .fill("2026-11-10");
  await page.getByRole("button", { name: "Save & close" }).click();
  await page.getByRole("button", { name: "Kalender", exact: true }).click();
  await page.getByLabel("Tahun kalender").selectOption("2026");
  await page.getByLabel("Pilih minggu").selectOption("2026-11-09");
  await page.locator(".calendar-item").dragTo(page.locator(".day").nth(3));
  await page.locator(".calendar-item").click();
  await expect(
    page.getByLabel("Rencana tayang (WIB)", { exact: true }),
  ).toHaveValue("2026-11-12");
  await expect(page.getByLabel("Jam tayang")).toHaveValue("19:00");
  await page.getByRole("button", { name: "Save & close" }).click();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(
    page.locator(".day").nth(1).locator(".calendar-item"),
  ).toHaveCount(1);
});
test("capture dashboard and mobile script for visual review", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Content Overview" }),
  ).toBeVisible();
  await page.screenshot({ path: "test-results/dashboard.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
  await page.setViewportSize({width:1440,height:1000});
  await page.getByRole('button',{name:'Content Plan',exact:true}).click();
  await page.getByRole('button',{name:'Rencanakan konten',exact:true}).first().click();
  await page.getByRole('button',{name:'IDEA-001 Michelin Guide'}).click();
  await expect(page.locator('.planning-help')).toBeVisible();
  const help=await page.locator('.planning-help').boundingBox();
  const footage=await page.getByLabel('Link folder footage',{exact:true}).boundingBox();
  expect(footage.y-(help.y+help.height)).toBeGreaterThan(20);
  await page.screenshot({path:'test-results/content-modal.png'});
});
