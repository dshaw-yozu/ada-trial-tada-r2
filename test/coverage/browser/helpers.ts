import { expect, type BrowserContext, type Page, type TestInfo } from "@playwright/test";

export type Entry = { title: string; due?: string; tags?: string[] };

// Records the console errors, page errors and failed requests of a page, for the test's evidence.
export function watch(page: Page) {
  const lines: string[] = [];
  const fatal: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") lines.push(`console error: ${msg.text()}`);
  });
  page.on("pageerror", (error) => {
    lines.push(`page error: ${error.message}`);
    fatal.push(error.message);
  });
  page.on("requestfailed", (request) => lines.push(`failed request: ${request.method()} ${request.url()} ${request.failure()?.errorText}`));
  return { lines, fatal };
}

// Opens the app once online and waits until its service worker controls the page, so it can open offline.
export async function openOnce(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Add task" })).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
    }
  });
}

// Opens the app, turns the network off and reloads, so the page is served with no network.
export async function openOffline(page: Page, context: BrowserContext) {
  await openOnce(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("button", { name: "Add task" })).toBeVisible();
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
}

export async function addTask(page: Page, entry: Entry) {
  const count = await page.getByRole("listitem").count();
  await page.getByLabel("Title").fill(entry.title);
  await page.getByLabel("Due date").fill(entry.due ?? "");
  await page.getByLabel("Tags").fill((entry.tags ?? []).join(", "));
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(count + 1);
}

// Checks that the list holds exactly these tasks, in this order, each with its title, due date and every tag.
export async function expectList(page: Page, entries: Entry[]) {
  const items = page.getByRole("listitem");
  await expect(items).toHaveCount(entries.length);
  for (const [i, entry] of entries.entries()) {
    const item = items.nth(i);
    await expect(item.locator("span").first()).toHaveText(entry.title);
    if (entry.due) await expect(item.locator("time")).toHaveText(entry.due);
    else await expect(item.locator("time")).toHaveCount(0);
    // The first span is the title, and each further span is one tag.
    await expect(item.locator("span")).toHaveText([entry.title, ...(entry.tags ?? [])]);
  }
}

export async function listText(page: Page) {
  return page.getByRole("listitem").evaluateAll((items) => items.map((li) => li.innerHTML));
}

export async function attachEvidence(page: Page, info: TestInfo, log: { lines: string[] }) {
  await info.attach("screenshot", { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
  const stored = await page.evaluate(() => localStorage.getItem("tasks"));
  await info.attach("state", { body: JSON.stringify({ localStorage_tasks: JSON.parse(stored ?? "null") }, null, 2), contentType: "application/json" });
  if (log.lines.length) await info.attach("console", { body: log.lines.join("\n"), contentType: "text/plain" });
}
