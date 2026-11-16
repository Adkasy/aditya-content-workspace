import { test, expect } from "@playwright/test";
import { seed, newContent } from "../src/lib/model.js";

test("idea and content list pagination supports direct page entry and page selection", async ({ page }) => {
  const workspace = seed();
  workspace.ideas = Array.from({ length: 17 }, (_, index) => ({
    id: `idea-${index + 1}`,
    code: `IDEA-${String(index + 1).padStart(3, "0")}`,
    title: `Idea ${String(index + 1).padStart(2, "0")}`,
    angle: "",
    concept: "",
    reference: "",
  }));
  workspace.contents = [];
  for (let index = 0; index < 17; index++) {
    workspace.contents.push(
      newContent(workspace.ideas[index < 15 ? index : 0], workspace.contents),
    );
  }
  await page.route("**/rpc/get_shared_workspace", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify([{ snapshot: workspace, revision: 1 }]),
    }),
  );
  await page.route("**/rpc/save_shared_workspace", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: "2",
    }),
  );
  await page.goto("/#workspace=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
  await page.getByRole("button", { name: "Idea Bank", exact: true }).click();

  await expect(page.locator(".idea-card")).toHaveCount(12);
  await expect(page.getByText("Showing 1–12 of 17 ideas")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 850 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByLabel("Select page ideas").check();
  await expect(page.getByText("12 selected")).toBeVisible();
  await page.getByLabel("Go to ideas page").fill("2");
  await page.getByLabel("Go to ideas page").press("Enter");
  await expect(page.locator(".idea-card")).toHaveCount(5);
  await expect(page.getByText("Showing 13–17 of 17 ideas")).toBeVisible();
  await expect(page.getByText("12 selected")).toHaveCount(0);
  await page.locator('summary[aria-label="Filter ideas by usage"]').click();
  await page.getByRole("option", { name: "Unused · 0 posts" }).click();
  await expect(page.locator(".idea-card")).toHaveCount(2);
  await expect(page.getByLabel("Go to ideas page")).toHaveCount(0);

  await page.getByRole("button", { name: "Content Plan", exact: true }).click();
  await expect(page.locator(".content-row")).toHaveCount(15);
  await page.getByLabel("Go to posts page").fill("2");
  await page.getByLabel("Go to posts page").press("Enter");
  await expect(page.locator(".content-row")).toHaveCount(2);
  await expect(page.getByText("Showing 16–17 of 17 posts")).toBeVisible();
  await page.locator('summary[aria-label="Sort content"]').click();
  await page.getByRole("option", { name: "ID · Newest" }).click();
  await expect(page.locator(".content-row")).toHaveCount(15);
  await expect(page.getByLabel("Go to posts page")).toHaveValue("1");
  await page.getByLabel("Go to posts page").fill("99");
  await page.getByLabel("Go to posts page").press("Enter");
  await expect(page.getByLabel("Go to posts page")).toHaveValue("2");
  await page.getByLabel("Search content").fill("Idea 01");
  await expect(page.locator(".content-row")).toHaveCount(3);
  await expect(page.getByLabel("Go to posts page")).toHaveCount(0);
});
