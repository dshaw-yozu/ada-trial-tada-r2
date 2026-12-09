import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { addTask, loadTasks, parseTags } from "../../src/tasks";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

test("a task with only a title is added with no due date and no tags", () => {
  const { tasks } = addTask({ title: "Buy milk" });

  expect(tasks).toHaveLength(1);
  expect(tasks[0]).toMatchObject({ title: "Buy milk", dueDate: null, tags: [] });
});

test("a task keeps a due date and every tag it was given", () => {
  const [task] = addTask({ title: "Pay rent", dueDate: "2026-12-31", tags: ["home", "money", "urgent"] }).tasks;

  expect(task).toMatchObject({ dueDate: "2026-12-31", tags: ["home", "money", "urgent"] });
});

test("tasks are saved in the order they were added and load back in that order", () => {
  addTask({ title: "one" });
  addTask({ title: "two" });
  addTask({ title: "three" });

  expect(loadTasks().map((t) => t.title)).toEqual(["one", "two", "three"]);
});

test("loading with nothing stored, or with corrupt storage, gives an empty list", () => {
  expect(loadTasks()).toEqual([]);
  localStorage.setItem("tasks", "{not json");
  expect(loadTasks()).toEqual([]);
  localStorage.setItem("tasks", '"a string"');
  expect(loadTasks()).toEqual([]);
});

test("a blank title adds nothing and gives an error", () => {
  const result = addTask({ title: "   " });

  expect(result.tasks).toEqual([]);
  expect(result.error).toBeTruthy();
});

test("a task added after another tab added one keeps both", () => {
  addTask({ title: "from tab one" });
  // a second tab loaded before that task was added, and adds its own with no list to pass
  const { tasks } = addTask({ title: "from tab two" });

  expect(tasks.map((t) => t.title)).toEqual(["from tab one", "from tab two"]);
  expect(loadTasks().map((t) => t.title)).toEqual(["from tab one", "from tab two"]);
});

test("entries of the wrong shape in storage are left out", () => {
  const good = { id: "1", title: "ok", dueDate: null, tags: ["a"] };
  localStorage.setItem(
    "tasks",
    JSON.stringify([good, { id: "2", title: "no tags", dueDate: null }, { id: "3", title: 5, dueDate: null, tags: [] }, null, "x", { ...good, id: "4", tags: [1] }]),
  );

  expect(loadTasks()).toEqual([good]);
});

test("a storage error is reported and the task is not shown as added", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  const result = addTask({ title: "x" });

  expect(result.error).toBeTruthy();
  expect(result.tasks).toEqual([]);
});

test("parseTags splits on commas, trims and drops empty and repeated tags", () => {
  expect(parseTags(" a, b ,,a, c ")).toEqual(["a", "b", "c"]);
  expect(parseTags("")).toEqual([]);
});
