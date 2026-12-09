import { expect, test } from "@playwright/test";
import { addTask, attachEvidence, expectList, listText, openOffline, watch } from "../../test/coverage/browser/helpers";

const tasks = [
  { title: "Pay rent" },
  { title: "Call Sam", tags: ["family"] },
  { title: "Buy stamps", due: "2026-12-20", tags: ["post", "admin"] },
];

test(
  "TC-5 After the laptop is restarted, the list is unchanged, checked by hand in each of the three browsers",
  { tag: ["@R-10", "@AC-1"], annotation: [{ type: "manual", description: "Restart the laptop with the network off, open Chromium, Firefox and WebKit again, open the app, and check Pay rent, Call Sam, Buy stamps show in that order with their details" }] },
  async () => {
    test.skip(true, "TD-5 needs a person to restart the laptop, which an automated browser test cannot do; TC-7 covers a full browser close and reopen");
  },
);

test(
  "TC-7 After the browser is closed and opened again, the list is unchanged, in each of the three browsers",
  { tag: ["@R-10", "@AC-1"] },
  async ({ playwright, browserName }, info) => {
    // A profile kept on disk between the close and the reopen.
    const profile = info.outputPath("profile");
    const launch = (offline: boolean) =>
      playwright[browserName].launchPersistentContext(profile, { baseURL: info.project.use.baseURL, offline: offline || undefined });

    const first = await launch(false);
    const page = first.pages()[0] ?? (await first.newPage());
    await openOffline(page, first);
    await expect(page.getByRole("listitem")).toHaveCount(0);
    for (const task of tasks) await addTask(page, task);
    await expectList(page, tasks);
    const before = await listText(page);
    await first.close();

    // The network is still off when the browser opens again.
    const second = await launch(true);
    const again = second.pages()[0] ?? (await second.newPage());
    const log = watch(again);
    await again.goto("/");
    await expect(again.getByRole("button", { name: "Add task" })).toBeVisible();

    await expectList(again, tasks);
    expect(await listText(again)).toEqual(before);
    expect(await again.evaluate(() => navigator.onLine)).toBe(false);
    expect(log.fatal).toEqual([]);
    await attachEvidence(again, info, log);
    await second.close();
    info.annotations.push({
      type: "proof",
      description: `${browserName}: after the browser was closed and opened again with the network off, the list shows Pay rent, Call Sam, Buy stamps in that order with their details`,
    });
  },
);
