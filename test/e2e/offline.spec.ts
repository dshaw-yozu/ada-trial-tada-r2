import { expect, test } from "@playwright/test";

// Run against the built bundle (npm run build, npm run preview, BASE_URL), not the Vite dev server.
test("tasks are added offline and keep their order after a reload", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  // One reload with the network on, so the worker keeps every file the page fetches: the dev server
  // serves modules that no install-time precache can list.
  await page.reload();
  await expect(page.getByLabel("Title")).toBeVisible();
  await context.setOffline(true);
  await page.reload();

  const add = async (title: string, due = "", tags = "") => {
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Due date").fill(due);
    await page.getByLabel("Tags").fill(tags);
    await page.getByRole("button", { name: "Add task" }).click();
  };
  await add("first", "2026-12-31", "home, money");
  await add("second");
  await add("third", "", "a, b, c");

  await page.reload();
  const items = page.getByRole("listitem");
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toContainText("first");
  await expect(items.nth(0)).toContainText("home");
  await expect(items.nth(0)).toContainText("money");
  await expect(items.nth(1)).toContainText("second");
  await expect(items.nth(2)).toContainText("third");
  await expect(items.nth(2)).toContainText("c");
});

test("a file fetched after install is kept for use offline", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  const fetchStatus = (url: string) =>
    page.evaluate(async (u) => {
      try {
        return String((await fetch(u)).status);
      } catch (e) {
        return `failed: ${(e as Error).message}`;
      }
    }, url);

  expect(await fetchStatus("/sw.js")).toBe("200");
  await context.setOffline(true);
  expect(await fetchStatus("/sw.js")).toBe("200");
});
