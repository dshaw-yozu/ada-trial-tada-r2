import { expect, test } from "@playwright/test";
import { addTask, attachEvidence, expectList, listText, openOffline, watch } from "./helpers";

// Added in an order that is neither alphabetical nor by due date, so a re-sort would show.
const tasks = [
  { title: "Pay rent" },
  { title: "Call Sam", tags: ["family"] },
  { title: "Buy stamps", due: "2026-12-20", tags: ["post", "admin"] },
];

test(
  "TC-4 The list keeps its tasks and their order after a reload, in each of the three browsers",
  { tag: ["@R-10", "@AC-1", "@AC-4"] },
  async ({ page, context }, info) => {
    const log = watch(page);
    await openOffline(page, context);
    await expect(page.getByRole("listitem")).toHaveCount(0);
    for (const task of tasks) await addTask(page, task);
    await expectList(page, tasks);
    const before = await listText(page);

    await page.reload();
    await expect(page.getByRole("button", { name: "Add task" })).toBeVisible();

    await expectList(page, tasks);
    expect(await listText(page)).toEqual(before);
    expect(log.fatal).toEqual([]);
    await attachEvidence(page, info, log);
    info.annotations.push({
      type: "proof",
      description: `${info.project.name}: offline, after a reload the list still shows Pay rent, Call Sam, Buy stamps in that order, with their due date and tags`,
    });
  },
);
