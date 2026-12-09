import { beforeEach, expect, test } from "vitest";
import { addTask, loadTasks, parseTags } from "../../src/tasks";

beforeEach(() => localStorage.clear());

test("a task with only a title is added with no due date and no tags", () => {
  const tasks = addTask([], { title: "Buy milk" });

  expect(tasks).toHaveLength(1);
  expect(tasks[0]).toMatchObject({ title: "Buy milk", dueDate: null, tags: [] });
});

test("a task keeps a due date and every tag it was given", () => {
  const [task] = addTask([], { title: "Pay rent", dueDate: "2026-12-31", tags: ["home", "money", "urgent"] });

  expect(task).toMatchObject({ dueDate: "2026-12-31", tags: ["home", "money", "urgent"] });
});

test("tasks are saved in the order they were added and load back in that order", () => {
  let tasks = addTask([], { title: "one" });
  tasks = addTask(tasks, { title: "two" });
  tasks = addTask(tasks, { title: "three" });

  expect(loadTasks().map((t) => t.title)).toEqual(["one", "two", "three"]);
});

test("loading with nothing stored, or with corrupt storage, gives an empty list", () => {
  expect(loadTasks()).toEqual([]);
  localStorage.setItem("tasks", "{not json");
  expect(loadTasks()).toEqual([]);
  localStorage.setItem("tasks", '"a string"');
  expect(loadTasks()).toEqual([]);
});

test("a blank title adds nothing", () => {
  expect(addTask([], { title: "   " })).toEqual([]);
});

test("parseTags splits on commas, trims and drops empty and repeated tags", () => {
  expect(parseTags(" a, b ,,a, c ")).toEqual(["a", "b", "c"]);
  expect(parseTags("")).toEqual([]);
});
