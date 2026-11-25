import { test, expect } from "@playwright/test";
import { seed } from "../src/lib/model.js";

const dateField = (page, label) =>
  page
    .locator("label.field")
    .filter({ hasText: label })
    .locator('input[type="date"]');

test.beforeEach(async ({ page }) => {
  const token = "A".repeat(43); // An inert test token; never points to a real workspace.
  let workspace = seed();
  let revision = 1;
  workspace.ideas = [
    "Michelin Guide",
    "Godzilla",
    "Underdog Effect",
    "Kota & Emosi",
  ].map((title, index) => ({
    id: `test-idea-${index + 1}`,
    code: `IDEA-${String(index + 1).padStart(3, "0")}`,
    title,
    angle: "",
    concept: "",
    reference: "",
    createdAt: "2026-11-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
  }));
  await page.addInitScript((value) => {
    localStorage.setItem("aditya-private-workspace-token", value);
  }, token);
  await page.route("**/rpc/get_shared_workspace", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([{ snapshot: workspace, revision }]),
    }),
  );
  await page.route("**/rpc/save_shared_workspace", (route) => {
    workspace = route.request().postDataJSON().new_snapshot;
    revision += 1;
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(revision),
    });
  });
});

test("idea modal closes after saving; whole card opens; outside click persists", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add idea", exact: true }).click();
  await page.getByLabel("Idea / title").fill("Test idea");
  await page.getByRole("button", { name: "Save & close" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Idea Bank", exact: true }).click();
  await page
    .locator("article")
    .filter({ hasText: "Test idea" })
    .click({ position: { x: 15, y: 220 } });
  await expect(page.locator("dialog")).toBeVisible();
  await page.getByLabel("Angle", { exact: true }).fill("Saved angle");
  await page.mouse.click(5, 5);
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: "Idea Bank", exact: true }).click();
  await page
    .getByRole("button", { name: "Open Test idea", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Angle", exact: true }),
  ).toHaveValue("Saved angle");
});
test("content navigation and script scrolling", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Plan content", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "IDEA-001 Michelin Guide" }).click();
  await page.getByRole("button", { name: "Open script", exact: true }).click();
  await page.locator(".tiptap").fill("A long script. ".repeat(600));
  await expect(page.locator(".editor-scroll")).toBeVisible();
  expect(
    await page
      .locator(".editor-scroll")
      .evaluate((e) => e.scrollHeight > e.clientHeight),
  ).toBe(true);
  await expect(page.getByRole("button", { name: "Restore" })).toHaveCount(0);
  await page.getByRole("button", { name: "Back to content details" }).click();
  await expect(
    page.locator('summary[aria-label="TikTok format"]'),
  ).toBeVisible();
  await page.locator('summary[aria-label="TikTok format"]').click();
  await page
    .getByRole("listbox", { name: "TikTok format" })
    .getByRole("option", { name: "Carousel" })
    .click();
  await page.locator('summary[aria-label="Production status"]').click();
  await expect(
    page
      .getByRole("listbox", { name: "Production status" })
      .getByRole("option"),
  ).toContainText(["Planned", "Scripting", "Review", "Ready", "Published"]);
  await page.getByRole("button", { name: "Save & close" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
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
    await page.getByRole("button", { name: "Idea Bank", exact: true }).click();
    expect((await page.locator(".page").boundingBox()).x).toBe(x);
  }
});
test("calendar drag changes date and preserves time without an undo banner", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => {
    window.nativeDragCount = 0;
    document.addEventListener("dragstart", () => window.nativeDragCount++);
  });
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Plan content", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "IDEA-001 Michelin Guide" }).click();
  await page
    .locator('label.field:has-text("Scheduled date (WIB)") input[type="date"]')
    .fill("2026-11-10", { force: true });
  await page.getByRole("button", { name: "Save & close" }).click();
  await page.getByRole("button", { name: "Calendar", exact: true }).click();
  await page.locator('summary[aria-label="Calendar year"]').click();
  await page
    .getByRole("listbox", { name: "Calendar year" })
    .getByRole("option", { name: "2026" })
    .click();
  await page.locator('summary[aria-label="Choose week"]').click();
  await page
    .getByRole("listbox", { name: "Choose week" })
    .getByRole("option", { name: "9–15 Nov" })
    .click();
  const card = page.locator(".day .calendar-item");
  const start = await card.boundingBox();
  await page.mouse.move(start.x + 25, start.y + 25);
  await page.mouse.down();
  await page.mouse.move(start.x + 55, start.y + 55, { steps: 5 });
  const preview = page.locator(".calendar-drag-preview");
  await expect(preview).toBeVisible();
  await expect(preview.locator(".cover")).toBeVisible();
  const target = await page.locator(".day").nth(3).boundingBox();
  await page.mouse.move(target.x + target.width / 2, target.y + 80, {
    steps: 12,
  });
  await preview.screenshot({ path: "test-results/calendar-drag-card.png" });
  await page.screenshot({ path: "test-results/calendar-drag-page.png" });
  await page.mouse.up();
  await expect(preview).toHaveCount(0);
  expect(await page.evaluate(() => window.nativeDragCount)).toBe(0);
  await expect(
    page.locator(".day").nth(3).locator(".calendar-item"),
  ).toHaveCount(1);
  // The drag handler briefly suppresses the release click.
  await page.waitForTimeout(150);
  await page.locator(".calendar-item").click();
  await expect(dateField(page, "Scheduled date (WIB)")).toHaveValue(
    "2026-11-12",
  );
  await expect(page.getByLabel("Scheduled time")).toHaveValue("19:00");
  await page.getByRole("button", { name: "Save & close" }).click();
  await expect(
    page.getByRole("button", { name: "Undo", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Dismiss", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.locator(".day").nth(3).locator(".calendar-item"),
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
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Plan content", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "IDEA-001 Michelin Guide" }).click();
  await expect(page.locator(".planning-help")).toBeVisible();
  const help = await page.locator(".planning-help").boundingBox();
  const footage = await page
    .getByLabel("Footage folder link", { exact: true })
    .boundingBox();
  expect(footage.y - (help.y + help.height)).toBeGreaterThan(20);
  await page.screenshot({ path: "test-results/content-modal.png" });
});
test("status menu closes outside and on Escape, while selections stay checked", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page.locator(".status-filters summary").click();
  await page
    .locator(".filter-options label")
    .filter({ hasText: "Editing" })
    .locator("input")
    .check();
  await expect(page.locator(".status-filters")).toHaveAttribute("open", "");
  await page
    .getByRole("heading", { name: "Content Plan", exact: true })
    .click();
  await expect(page.locator(".status-filters")).not.toHaveAttribute("open", "");
  await page.locator(".status-filters summary").click();
  await expect(
    page
      .locator(".filter-options label")
      .filter({ hasText: "Editing" })
      .locator("input"),
  ).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.locator(".status-filters")).not.toHaveAttribute("open", "");
});
test("pipeline explains its denominator", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".pipeline-help")).toContainText(
    "Share of all 0 posts",
  );
});
test("production rhythm updates when a post moves out of Ready", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Plan content", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "IDEA-001 Michelin Guide" }).click();
  await page.locator('summary[aria-label="Production status"]').click();
  await page
    .getByRole("listbox", { name: "Production status" })
    .getByRole("option", { name: "Ready" })
    .click();
  await dateField(page, "Actual completion date").fill("2026-11-11", {
    force: true,
  });
  await page.getByRole("button", { name: "Save & close" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Dashboard", exact: true }).click();
  await page.locator('summary[aria-label="Calendar year"]').click();
  await page
    .getByRole("listbox", { name: "Calendar year" })
    .getByRole("option", { name: "2026" })
    .click();
  await page.locator('summary[aria-label="Choose week"]').click();
  await page
    .getByRole("listbox", { name: "Choose week" })
    .getByRole("option", { name: "9 Nov – 15 Nov" })
    .click();
  await expect(
    page.locator(".chart-group").last().locator(".bars span").first(),
  ).toHaveText("1");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page.locator(".content-row").click({ position: { x: 190, y: 70 } });
  await page.locator('summary[aria-label="Production status"]').click();
  await page
    .getByRole("listbox", { name: "Production status" })
    .getByRole("option", { name: "Editing" })
    .click();
  await page.getByRole("button", { name: "Save & close" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Dashboard", exact: true }).click();
  await expect(
    page.locator(".chart-group").last().locator(".bars span").first(),
  ).toHaveText("0");
});
test("idea picker height stays fixed and mobile dialogs keep screen gutters", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Plan content", exact: true })
    .first()
    .click();
  const before = await page.locator("dialog").boundingBox();
  await page.getByLabel("Search source ideas").fill("mi");
  const after = await page.locator("dialog").boundingBox();
  expect(Math.abs(after.height - before.height)).toBeLessThan(1);
  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = await page.locator("dialog").boundingBox();
  expect(mobile.y).toBeGreaterThanOrEqual(12);
  expect(mobile.y + mobile.height).toBeLessThanOrEqual(832);
  await page.screenshot({ path: "test-results/idea-picker-mobile.png" });
  await page.getByRole("button", { name: "IDEA-001 Michelin Guide" }).click();
  const contentModal = await page.locator("dialog").boundingBox();
  expect(contentModal.y).toBeGreaterThanOrEqual(12);
  expect(contentModal.y + contentModal.height).toBeLessThanOrEqual(832);
  await page.screenshot({ path: "test-results/content-modal-mobile.png" });
});
test("avatar backgrounds, filter width, and selection toolbar stay stable", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(".profile").click();
  await expect(page.locator(".avatar-option")).toHaveCount(6);
  await page.getByRole("button", { name: "Choose avatar 5" }).click();
  await page.getByRole("button", { name: "Choose avatar 2" }).click();
  await expect(
    page.getByRole("button", { name: "Choose avatar 5" }),
  ).toHaveAttribute("aria-pressed", "false");
  expect(
    await page
      .getByRole("button", { name: "Choose avatar 5" })
      .evaluate((element) => getComputedStyle(element).boxShadow),
  ).not.toContain("129, 89, 166");
  await expect(page.getByRole("button", { name: "Choose avatar 5" })).toHaveCSS(
    "outline-style",
    "none",
  );
  await page.getByRole("button", { name: "Choose avatar 5" }).click();
  await page.getByRole("button", { name: "Choose background #c8dfd8" }).click();
  await expect(
    page.getByRole("button", { name: "Choose avatar 5" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".avatar-colors button")).toHaveCount(12);
  const colorRows = await page
    .locator(".avatar-colors button")
    .evaluateAll((buttons) =>
      buttons.map((button) => Math.round(button.getBoundingClientRect().top)),
    );
  expect(new Set(colorRows).size).toBe(2);
  expect(colorRows.filter((y) => y === colorRows[0])).toHaveLength(6);
  await expect(page.locator(".avatar-option").nth(4)).toHaveCSS(
    "background-color",
    "rgb(200, 223, 216)",
  );
  await page.screenshot({ path: "test-results/settings-avatar.png" });
  await page.getByRole("button", { name: "Save & close" }).click();
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page.locator(".search input").click();
  await expect(page.locator(".search input")).toHaveCSS(
    "outline-style",
    "none",
  );
  const filter = page.locator(".status-filters");
  const width = (await filter.boundingBox()).width;
  await filter.locator("summary").click();
  await page
    .locator(".filter-options label")
    .filter({ hasText: "Editing" })
    .locator("input")
    .check();
  expect((await filter.boundingBox()).width).toBe(width);
  await page
    .getByRole("heading", { name: "Content Plan", exact: true })
    .click();
  await filter.locator("summary").click();
  await page
    .locator(".filter-options label")
    .filter({ hasText: "Editing" })
    .locator("input")
    .uncheck();
  await page
    .getByRole("heading", { name: "Content Plan", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Plan content", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "IDEA-001 Michelin Guide" }).click();
  await page.evaluate(() => {
    window.pickerCalls = 0;
    HTMLInputElement.prototype.showPicker = function () {
      window.pickerCalls++;
    };
  });
  await page
    .locator('label.field:has-text("Scheduled date (WIB)") input[type="date"]')
    .click({ position: { x: 20, y: 18 } });
  expect(await page.evaluate(() => window.pickerCalls)).toBe(1);
  await dateField(page, "Scheduled date (WIB)").fill("2026-11-11", {
    force: true,
  });
  await page.getByRole("button", { name: "Save & close" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(page.locator(".toast")).toHaveCount(0, { timeout: 1800 });
  const card = await page.locator(".content-row").boundingBox();
  const actions = await page.locator(".content-actions").boundingBox();
  expect(
    Math.abs(card.y + card.height / 2 - actions.y - actions.height / 2),
  ).toBeLessThan(4);
  await page.screenshot({ path: "test-results/content-list.png" });
  await page.getByRole("button", { name: "Calendar", exact: true }).click();
  await page.locator('summary[aria-label="Calendar year"]').click();
  await page
    .getByRole("listbox", { name: "Calendar year" })
    .getByRole("option", { name: "2026" })
    .click();
  await page.locator('summary[aria-label="Choose week"]').click();
  await page
    .getByRole("listbox", { name: "Choose week" })
    .getByRole("option", { name: "9–15 Nov" })
    .click();
  await page.screenshot({ path: "test-results/calendar.png" });
  await page.getByRole("button", { name: "Dashboard", exact: true }).click();
  const chartPanel = await page
    .locator(".dashboard-grid > .panel")
    .first()
    .boundingBox();
  const chart = await page.locator(".chart").boundingBox();
  expect(
    chartPanel.y + chartPanel.height - chart.y - chart.height,
  ).toBeLessThan(26);
  await expect(page.locator(".attention-card")).toHaveCount(1);
  await expect(page.locator(".attention-card")).toHaveCSS(
    "border-top-style",
    "solid",
  );
  await expect(page.locator(".dashboard-grid .compact-row").last()).toHaveCSS(
    "border-top-style",
    "solid",
  );
  await page.screenshot({
    path: "test-results/dashboard-content.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page.getByRole("button", { name: "List", exact: true }).click();
  const cover = await page
    .locator(".content-cover-trigger .cover")
    .boundingBox();
  const info = await page.locator(".content-info").boundingBox();
  const status = await page.locator(".content-info .status").boundingBox();
  const title = await page.locator(".content-info h2").boundingBox();
  expect(info.x).toBeGreaterThan(cover.x + cover.width);
  expect(status.y + status.height).toBeLessThan(title.y);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/content-list-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Idea Bank", exact: true }).click();
  const before = await page.locator(".selection-bar").boundingBox();
  await page.getByLabel("Select all ideas").check();
  const after = await page.locator(".selection-bar").boundingBox();
  expect(after.height).toBe(before.height);
});
test("source idea can change and script toggle explains action", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Plan content", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "IDEA-001 Michelin Guide" }).click();
  await page.locator('summary[aria-label="Source idea"]').click();
  await page
    .getByRole("listbox", { name: "Source idea" })
    .getByRole("option", { name: "IDEA-002 · Godzilla" })
    .click();
  await expect(page.getByLabel("Internal title")).toHaveValue("Michelin Guide");
  await page.getByRole("button", { name: "Open script" }).click();
  await page.locator(".tiptap").fill("A short script");
  await expect(page.getByRole("button", { name: "Save version" })).toHaveCount(
    0,
  );
  await page.getByRole("switch", { name: "Mark as final" }).click();
  await expect(
    page.getByRole("switch", { name: "Mark as draft" }),
  ).toBeVisible();
});
test("pasting Markdown and rich HTML keeps script formatting", async ({
  page,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Plan content", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "IDEA-001 Michelin Guide" }).click();
  await page.getByRole("button", { name: "Open script" }).click();
  await page.locator(".tiptap").evaluate((element) => {
    const data = new DataTransfer();
    data.setData(
      "text/plain",
      "## Hook\n\n**Bold idea** and *italic angle*\n\n- First point",
    );
    element.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await expect(page.locator(".tiptap h2")).toHaveText("Hook");
  await expect(page.locator(".tiptap strong")).toHaveText("Bold idea");
  await expect(page.locator(".tiptap em")).toHaveText("italic angle");
  await expect(page.locator(".tiptap li")).toHaveText("First point");
  await page.locator(".tiptap").evaluate((element) => {
    const data = new DataTransfer();
    data.setData("text/plain", "Rich from AI");
    data.setData("text/html", "<p><strong>Rich from AI</strong></p>");
    element.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await expect(page.locator(".tiptap strong")).toHaveCount(2);
  await page.evaluate(() => {
    window.ClipboardItem = class {
      constructor(items) {
        this.items = items;
      }
    };
    navigator.clipboard.write = async (items) => {
      window.copiedItems = items;
    };
  });
  await page.getByRole("button", { name: "Copy script" }).click();
  await expect(page.locator("dialog .toast")).toContainText(
    "Script copied with formatting.",
  );
  const copiedHtml = await page.evaluate(async () => {
    return window.copiedItems[0].items["text/html"].text();
  });
  expect(copiedHtml).toContain("<strong>Bold idea</strong>");
});
test("bulk deletion confirms linked plans and removes them", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Plan content", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "IDEA-001 Michelin Guide" }).click();
  await page.getByRole("button", { name: "Save & close" }).click();
  await page.getByRole("button", { name: "Idea Bank", exact: true }).click();
  await page.getByLabel("Select idea IDEA-001").check();
  await page.getByLabel("Select idea IDEA-002").check();
  await page.getByRole("button", { name: "Delete selected" }).click();
  await expect(page.locator("dialog")).toContainText("1 linked posts");
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("2 ideas deleted.")).toBeVisible();
  await expect(page.locator(".idea-card")).toHaveCount(2);
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await expect(page.locator(".content-row")).toHaveCount(0);
});

test("placeholder cover follows its idea across bank, list, and calendar", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Idea Bank", exact: true }).click();
  const ideaCover = await page
    .locator(".idea-card")
    .nth(1)
    .locator(".cover")
    .getAttribute("class");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Plan content", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "IDEA-002 Godzilla" }).click();
  await expect(page.locator("dialog .cover").first()).toHaveClass(/cover-1/);
  await page
    .locator('label.field:has-text("Scheduled date (WIB)") input[type="date"]')
    .fill("2026-11-10", { force: true });
  await page.getByRole("button", { name: "Save & close" }).click();
  const listCover = await page
    .locator(".content-row .cover")
    .getAttribute("class");
  await page.getByRole("button", { name: "Calendar", exact: true }).click();
  await page.locator('summary[aria-label="Calendar year"]').click();
  await page
    .getByRole("listbox", { name: "Calendar year" })
    .getByRole("option", { name: "2026" })
    .click();
  await page.locator('summary[aria-label="Choose week"]').click();
  await page
    .getByRole("listbox", { name: "Choose week" })
    .getByRole("option", { name: "9–15 Nov" })
    .click();
  const calendarCover = await page
    .locator(".calendar-item .cover")
    .getAttribute("class");
  for (const cover of [listCover, calendarCover])
    expect(cover).toContain("cover-1");
  expect(ideaCover).toContain("cover-1");
});

test("status filter has select all and unselect all at the top", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await page.locator(".status-filters summary").click();
  await page.getByRole("button", { name: "Select all" }).click();
  await expect(page.locator(".filter-options input:checked")).toHaveCount(7);
  await page.getByRole("button", { name: "Unselect all" }).click();
  await expect(page.locator(".filter-options input:checked")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Clear filters" })).toHaveCount(
    0,
  );
});

test("content list sorts by ID and scheduled release date", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  for (const [idea, date] of [
    ["IDEA-001 Michelin Guide", "2026-11-13"],
    ["IDEA-002 Godzilla", "2026-11-10"],
  ]) {
    await page
      .getByRole("button", { name: "Plan content", exact: true })
      .first()
      .click();
    await page.getByRole("button", { name: idea }).click();
    await dateField(page, "Scheduled date (WIB)").fill(date, { force: true });
    await page.getByRole("button", { name: "Save & close" }).click();
  }
  const codes = () => page.locator(".content-row .id-chip").allTextContents();
  await expect.poll(codes).toEqual(["CONTENT-001", "CONTENT-002"]);
  await page.locator('summary[aria-label="Sort content"]').click();
  await page
    .getByRole("listbox", { name: "Sort content" })
    .getByRole("option", { name: "Release · Earliest" })
    .click();
  await expect.poll(codes).toEqual(["CONTENT-002", "CONTENT-001"]);
  await page.locator('summary[aria-label="Sort content"]').click();
  await page
    .getByRole("listbox", { name: "Sort content" })
    .getByRole("option", { name: "Release · Latest" })
    .click();
  await expect.poll(codes).toEqual(["CONTENT-001", "CONTENT-002"]);
  await page.locator('summary[aria-label="Sort content"]').click();
  await page
    .getByRole("listbox", { name: "Sort content" })
    .getByRole("option", { name: "ID · Newest" })
    .click();
  await expect.poll(codes).toEqual(["CONTENT-002", "CONTENT-001"]);
});
