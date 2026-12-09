import { expect, test } from "@playwright/test";
import { addTask, attachEvidence, expectList, openOnce, watch } from "../../test/coverage/browser/helpers";

test("TC-2 A task with only a title is added, in each of the three browsers", { tag: ["@R-1", "@AC-2"] }, async ({ page }, info) => {
  const log = watch(page);
  await openOnce(page);
  await expect(page.getByRole("listitem")).toHaveCount(0);

  await addTask(page, { title: "Book dentist" });

  await expectList(page, [{ title: "Book dentist" }]);
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(log.fatal).toEqual([]);
  await attachEvidence(page, info, log);
  info.annotations.push({ type: "proof", description: `${info.project.name}: Book dentist appears in the list, with no due date and no tags` });
});

test("TC-3 A task with two or more tags shows every tag, in each of the three browsers", { tag: ["@R-1", "@AC-3"] }, async ({ page }, info) => {
  const log = watch(page);
  await openOnce(page);
  await expect(page.getByRole("listitem")).toHaveCount(0);
  const plan = { title: "Plan trip", tags: ["travel", "admin"] };
  const shop = { title: "Weekly shop", tags: ["home", "food", "budget", "errands"] };

  await addTask(page, plan);
  await addTask(page, shop);

  await expectList(page, [plan, shop]);
  for (const [i, entry] of [plan, shop].entries()) {
    for (const tag of entry.tags) await expect(page.getByRole("listitem").nth(i).getByText(tag, { exact: true })).toBeVisible();
  }
  expect(log.fatal).toEqual([]);
  await attachEvidence(page, info, log);
  info.annotations.push({ type: "proof", description: `${info.project.name}: Plan trip shows travel and admin, and Weekly shop shows home, food, budget and errands` });
});
