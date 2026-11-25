import { test, expect } from "@playwright/test";
import { seed } from "../src/lib/model.js";

test("public demo edits stay local and resetting restores examples", async ({
  page,
}) => {
  const rpcRequests = [];
  page.on("request", (request) => {
    if (request.url().includes("/rpc/")) rpcRequests.push(request.url());
  });
  await page.route("**/rest/v1/rpc/**", (route) => route.abort());
  await page.goto("/?demo=1");
  await expect(page.getByText("Demo mode", { exact: true })).toBeVisible();
  await expect(page.locator(".wordmark")).toContainText("Creator Studio");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Idea Bank", exact: true }).click();
  await expect(page.locator(".idea-card")).toHaveCount(7);
  await page.getByRole("button", { name: "Add idea", exact: true }).click();
  await page.getByLabel("Idea / title").fill("Visitor test idea");
  await page.getByRole("button", { name: "Save & close" }).click();
  await expect(page.getByText("Visitor test idea")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Idea Bank", exact: true }).click();
  await expect(page.locator(".idea-card")).toHaveCount(8);
  const storedKeys = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const opening = indexedDB.open("aditya-content-workspace");
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const request = opening.result
            .transaction("workspace")
            .objectStore("workspace")
            .getAllKeys();
          request.onerror = () => reject(request.error);
          request.onsuccess = () => resolve(request.result);
        };
      }),
  );
  expect(storedKeys).toEqual(["demo"]);
  await page.getByRole("button", { name: "Reset demo" }).click();
  await page
    .getByRole("button", { name: "Reset demo", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Idea Bank", exact: true }).click();
  await expect(page.locator(".idea-card")).toHaveCount(7);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Connect this device" }),
  ).toBeVisible();
  expect(rpcRequests).toEqual([]);
});

test("demo mode never opens or writes a remembered private workspace", async ({
  page,
}) => {
  const privateData = {
    ...seed(),
    workspaceName: "Private Example",
    profileName: "Owner",
  };
  const rpcRequests = [];
  page.on("request", (request) => {
    if (request.url().includes("/rpc/")) rpcRequests.push(request.url());
  });
  await page.route("**/rpc/get_shared_workspace", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify([{ snapshot: privateData, revision: 1 }]),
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
  await expect(page.locator(".wordmark")).toContainText("Private Example");
  const privateRequests = rpcRequests.length;
  await page.goto("/?demo=1");
  await expect(page.getByText("Demo mode", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Idea Bank", exact: true }).click();
  await expect(page.locator(".idea-card")).toHaveCount(7);
  expect(rpcRequests).toHaveLength(privateRequests);
  await page.goto("/");
  await expect(page.locator(".wordmark")).toContainText("Private Example");
  expect(rpcRequests.length).toBeGreaterThan(privateRequests);
  expect(
    rpcRequests.every((url) => url.includes("/get_shared_workspace")),
  ).toBe(true);
});
