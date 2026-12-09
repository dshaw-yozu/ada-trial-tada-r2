import { expect, test } from "@playwright/test";
import { addTask, expectList, openOffline } from "../../../test/coverage/browser/helpers";

test.use({ video: "on" });

test("walkthrough D-1", { tag: ["@R-1", "@R-10", "@AC-1", "@AC-2", "@AC-3", "@AC-4"] }, async ({ page, context }, info) => {
  const start = Date.now();
  const at = () => Date.now() - start;
  const mark = async (criterion: string, testCase: string, from: number) => {
    info.annotations.push({ type: "mark", description: `${criterion} ${testCase} ${from}-${at()}` });
    await info.attach(criterion, { body: await page.screenshot(), contentType: "image/png" });
  };

  // R-1: adding tasks, with the network off throughout.
  await openOffline(page, context);
  await expect(page.getByRole("listitem")).toHaveCount(0);

  let from = at();
  const dentist = { title: "Book dentist" };
  await addTask(page, dentist);
  await expectList(page, [dentist]);
  await mark("AC-2", "TC-2", from);

  from = at();
  const passport = { title: "Renew passport", due: "2026-12-18", tags: ["admin", "travel"] };
  await addTask(page, passport);
  await expectList(page, [dentist, passport]);
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  await mark("AC-1", "TC-1", from);

  from = at();
  const shop = { title: "Weekly shop", tags: ["home", "food", "budget", "errands"] };
  await addTask(page, shop);
  await expectList(page, [dentist, passport, shop]);
  await mark("AC-3", "TC-3", from);

  // R-10: the list and its order after a reload, still offline.
  from = at();
  await page.reload();
  await expect(page.getByRole("button", { name: "Add task" })).toBeVisible();
  await expectList(page, [dentist, passport, shop]);
  await mark("AC-4", "TC-4", from);
});
