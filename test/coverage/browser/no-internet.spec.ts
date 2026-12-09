import { expect, test } from "@playwright/test";
import { addTask, attachEvidence, expectList, watch } from "./helpers";

test("TC-6 The app makes no request to the internet, in each of the three browsers", { tag: ["@R-11", "@AC-1"] }, async ({ page, context }, info) => {
  const origin = new URL(info.project.use.baseURL!).origin;
  // The context sees the page's requests and its service worker's.
  const requests: string[] = [];
  context.on("request", (request) => requests.push(`${request.method()} ${request.url()}`));
  const log = watch(page);
  const task = { title: "Send invoice", due: "2026-12-15", tags: ["work", "money"] };

  await page.goto("/");
  await expect(page.getByRole("button", { name: "Add task" })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await addTask(page, task);
  await page.reload();
  await expectList(page, [task]);

  await info.attach("requests", { body: requests.join("\n"), contentType: "text/plain" });
  const network = requests.filter((line) => /^\w+ https?:/.test(line));
  expect(network.some((line) => line.includes("/assets/"))).toBe(true);
  expect(network.filter((line) => new URL(line.split(" ")[1]).origin !== origin)).toEqual([]);
  expect(log.fatal).toEqual([]);
  await attachEvidence(page, info, log);
  info.annotations.push({ type: "proof", description: `${info.project.name}: all ${network.length} requests go to the app's own address and none to any other host` });
});
