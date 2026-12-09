import { expect, test } from "@playwright/test";
import { addTask, attachEvidence, expectList, listText, openOffline, openOnce, watch } from "./helpers";

const task = { title: "Renew passport", due: "2026-12-18", tags: ["admin", "travel"] };

test(
  "TC-1 Offline, a task with title, due date and tags is added, in each of the three browsers",
  { tag: ["@R-1", "@AC-1"] },
  async ({ page, context, browser }, info) => {
    // The same steps with the network on, in a fresh context, give the list to compare with.
    const online = await browser.newContext({ baseURL: info.project.use.baseURL });
    const onlinePage = await online.newPage();
    await openOnce(onlinePage);
    await expect(onlinePage.getByRole("listitem")).toHaveCount(0);
    await addTask(onlinePage, task);
    await expectList(onlinePage, [task]);
    const onlineList = await listText(onlinePage);
    await online.close();

    const log = watch(page);
    await openOffline(page, context);
    await expect(page.getByRole("listitem")).toHaveCount(0);
    await addTask(page, task);

    await expectList(page, [task]);
    expect(await listText(page)).toEqual(onlineList);
    expect(log.fatal).toEqual([]);
    await info.attach("online list", { body: JSON.stringify(onlineList, null, 2), contentType: "application/json" });
    await attachEvidence(page, info, log);
    info.annotations.push({
      type: "proof",
      description: `${info.project.name}: with the network off, Renew passport shows with 2026-12-18, admin and travel, exactly as with the network on`,
    });
  },
);
