import { expect, test } from "@playwright/test";
import { addTask, attachEvidence, expectList, openOffline, openOnce, watch } from "../../test/coverage/browser/helpers";

test(
  "TC-8 Each tag of a task reads as its own word on screen",
  {
    tag: ["@R-1", "@AC-3"],
    annotation: [{ type: "added", description: "exploratory: Code review found the title, due date and tags render as adjacent spans with no gap (src/App.tsx line 58)" }],
  },
  async ({ page }, info) => {
    const log = watch(page);
    await openOnce(page);
    const shop = { title: "Weekly shop", due: "2026-12-19", tags: ["home", "food", "budget", "errands"] };
    await addTask(page, shop);
    await expectList(page, [shop]);

    const item = page.getByRole("listitem").first();
    // What a reader sees: the item's rendered text, split where the screen shows a space or a separator.
    const shown = await item.evaluate((li) => (li as HTMLElement).innerText);
    const boxes = await item.locator("span, time").evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent, left: Math.round(r.left), right: Math.round(r.right) };
      }),
    );
    await info.attach("shown text", { body: JSON.stringify({ innerText: shown, boxes }, null, 2), contentType: "application/json" });
    await attachEvidence(page, info, log);

    const words = shown.split(/[\s,;|·•]+/).filter(Boolean);
    expect(words, `the item reads "${shown}"`).toEqual(expect.arrayContaining(["2026-12-19", ...shop.tags]));
    info.annotations.push({ type: "proof", description: "Weekly shop shows home, food, budget and errands each as its own word" });
  },
);

test(
  "TC-9 A file the app fetches after it was installed is kept for use offline",
  {
    tag: ["@R-1", "@AC-1"],
    annotation: [
      {
        type: "added",
        description:
          "implied requirement: Code review found the offline cache keeps only the files named at install, so after a redeploy the new hashed files are never kept and the app opens blank offline (public/sw.js line 36)",
      },
    ],
  },
  async ({ page, context }, info) => {
    const log = watch(page);
    await openOnce(page);
    const cached = await page.evaluate(async () => {
      const keys = await (await caches.open("tasks-v2")).keys();
      return keys.map((r) => new URL(r.url).pathname + new URL(r.url).search);
    });
    const shellScript = cached.find((path) => path.startsWith("/assets/"))!;
    // A new build names new hashed files; a query string gives a same-origin name the worker did not see at install.
    const laterFile = `${shellScript}?build=next`;
    const online = await page.evaluate(async (url) => (await fetch(url)).status, laterFile);

    await context.setOffline(true);
    // no-cache skips the browser's short-lived HTTP cache (nginx sends no Cache-Control), as once that copy expires,
    // so only the app's own offline cache can answer. The file kept at install is the control.
    const fetchOffline = (url: string) =>
      page.evaluate(async (u) => {
        try {
          return String((await fetch(u, { cache: "no-cache" })).status);
        } catch (error) {
          return `failed: ${(error as Error).message}`;
        }
      }, url);
    const control = await fetchOffline(shellScript);
    const offline = await fetchOffline(laterFile);
    const cachedAfter = await page.evaluate(async () => {
      const keys = await (await caches.open("tasks-v2")).keys();
      return keys.map((r) => new URL(r.url).pathname + new URL(r.url).search);
    });
    await info.attach("state", {
      body: JSON.stringify({ cache_at_install: cached, later_file: laterFile, online_status: online, offline_install_file: control, offline_later_file: offline, cache_after: cachedAfter }, null, 2),
      contentType: "application/json",
    });
    await info.attach("screenshot", { body: await page.screenshot(), contentType: "image/png" });

    expect(online).toBe(200);
    expect(control).toBe("200");
    expect(offline).toBe("200");
    info.annotations.push({ type: "proof", description: "a file fetched after install is served offline, so the app still opens offline after a redeploy" });
  },
);

test(
  "TC-10 A title of only spaces adds nothing and shows a message",
  { tag: ["@R-1", "@AC-2"], annotation: [{ type: "added", description: "edge: the new title field takes text that is blank once trimmed" }] },
  async ({ page }, info) => {
    const log = watch(page);
    await openOnce(page);
    await addTask(page, { title: "Book dentist" });

    await page.getByLabel("Title").fill("   ");
    await page.getByLabel("Due date").fill("2026-12-21");
    await page.getByLabel("Tags").fill("home");
    await page.getByRole("button", { name: "Add task" }).click();

    await expect(page.getByRole("alert")).toHaveText("Enter a title for the task.");
    await expectList(page, [{ title: "Book dentist" }]);
    await expect(page.getByLabel("Due date")).toHaveValue("2026-12-21");
    await expect(page.getByLabel("Tags")).toHaveValue("home");
    expect(JSON.parse((await page.evaluate(() => localStorage.getItem("tasks")))!).length).toBe(1);

    // A good title then clears the message and adds the task.
    await page.getByLabel("Title").fill("Pay rent");
    await page.getByRole("button", { name: "Add task" }).click();
    await expectList(page, [{ title: "Book dentist" }, { title: "Pay rent", due: "2026-12-21", tags: ["home"] }]);
    await expect(page.getByRole("alert")).toHaveCount(0);
    expect(log.fatal).toEqual([]);
    await attachEvidence(page, info, log);
    info.annotations.push({ type: "proof", description: "a blank title shows Enter a title for the task., keeps the due date and tags, and adds nothing" });
  },
);

test(
  "TC-11 Repeated and empty tags are dropped and the rest kept in order",
  { tag: ["@R-1", "@AC-3"], annotation: [{ type: "added", description: "edge: the new tags field is free text split on commas" }] },
  async ({ page }, info) => {
    const log = watch(page);
    await openOnce(page);
    await page.getByLabel("Title").fill("Weekly shop");
    await page.getByLabel("Tags").fill(" home, , food,home ,budget,");
    await page.getByRole("button", { name: "Add task" }).click();

    const expected = [{ title: "Weekly shop", tags: ["home", "food", "budget"] }];
    await expectList(page, expected);
    await page.reload();
    await expectList(page, expected);
    expect(log.fatal).toEqual([]);
    await attachEvidence(page, info, log);
    info.annotations.push({ type: "proof", description: "tags home, food, budget show once each, in the order given, after a reload too" });
  },
);

test(
  "TC-12 The form is cleared after each task and adds the next one below it, offline",
  { tag: ["@R-1", "@AC-1", "@AC-4"], annotation: [{ type: "added", description: "exploratory: repeat use of the new form, and clearing the due date between tasks" }] },
  async ({ page, context }, info) => {
    const log = watch(page);
    await openOffline(page, context);
    const first = { title: "Renew passport", due: "2026-12-18", tags: ["admin", "travel"] };
    await addTask(page, first);
    await expect(page.getByLabel("Title")).toHaveValue("");
    await expect(page.getByLabel("Due date")).toHaveValue("");
    await expect(page.getByLabel("Tags")).toHaveValue("");

    await addTask(page, { title: "Call Sam" });
    await addTask(page, { title: "Call Sam" });
    await expectList(page, [first, { title: "Call Sam" }, { title: "Call Sam" }]);
    await page.reload();
    await expectList(page, [first, { title: "Call Sam" }, { title: "Call Sam" }]);
    expect(log.fatal).toEqual([]);
    await attachEvidence(page, info, log);
    info.annotations.push({ type: "proof", description: "the fields empty after each add; a task with the same title is added again below; the order holds after a reload" });
  },
);

test(
  "TC-13 A task added in another tab shows in this tab and is kept when this tab adds one",
  { tag: ["@R-10", "@AC-4"], annotation: [{ type: "added", description: "implied requirement: the change listens for storage events and reads storage again before it writes (src/App.tsx line 12, src/tasks.ts line 37)" }] },
  async ({ page, context }, info) => {
    const log = watch(page);
    await openOnce(page);
    const other = await context.newPage();
    await other.goto("/");
    await expect(other.getByRole("button", { name: "Add task" })).toBeVisible();

    await addTask(other, { title: "Pay rent" });
    await expectList(page, [{ title: "Pay rent" }]);
    await addTask(page, { title: "Call Sam", tags: ["family"] });
    await expectList(other, [{ title: "Pay rent" }, { title: "Call Sam", tags: ["family"] }]);
    await page.reload();
    await expectList(page, [{ title: "Pay rent" }, { title: "Call Sam", tags: ["family"] }]);
    expect(log.fatal).toEqual([]);
    await attachEvidence(page, info, log);
    info.annotations.push({ type: "proof", description: "Pay rent added in the second tab shows in the first without a reload, and both tasks are kept in order" });
  },
);
