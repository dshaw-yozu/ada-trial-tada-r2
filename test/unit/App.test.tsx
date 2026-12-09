import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import { App } from "../../src/App";

beforeEach(() => localStorage.clear());

test("the app shows its name as the page's heading", () => {
  render(<App />);

  expect(screen.getByRole("heading", { level: 1, name: "Starter app" })).toBeDefined();
});

function add(title: string, due = "", tags = "") {
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: title } });
  fireEvent.change(screen.getByLabelText("Due date"), { target: { value: due } });
  fireEvent.change(screen.getByLabelText("Tags"), { target: { value: tags } });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
}

test("a task with only a title appears in the list", () => {
  render(<App />);
  add("Buy milk");

  expect(screen.getByText("Buy milk")).toBeDefined();
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
});

test("a task with two tags shows both, and its due date", () => {
  render(<App />);
  add("Pay rent", "2026-12-31", "home, money");

  expect(screen.getByText("home")).toBeDefined();
  expect(screen.getByText("money")).toBeDefined();
  expect(screen.getByText("2026-12-31")).toBeDefined();
});

test("the list keeps its order after the app is rendered again", () => {
  const first = render(<App />);
  add("one");
  add("two");
  add("three");
  first.unmount();

  render(<App />);
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
    expect.stringContaining("one"),
    expect.stringContaining("two"),
    expect.stringContaining("three"),
  ]);
});

test("the form is cleared after a task is added", () => {
  render(<App />);
  add("one", "2026-01-01", "x");

  expect((screen.getByLabelText("Title") as HTMLInputElement).value).toBe("");
});

test("a title of only spaces keeps the form and shows a message", () => {
  render(<App />);
  add("   ", "2026-01-01", "x");

  expect(screen.getByRole("alert")).toBeDefined();
  expect((screen.getByLabelText("Due date") as HTMLInputElement).value).toBe("2026-01-01");
  expect((screen.getByLabelText("Tags") as HTMLInputElement).value).toBe("x");
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
});

test("a task saved by another tab appears after the storage event", () => {
  render(<App />);
  localStorage.setItem("tasks", JSON.stringify([{ id: "9", title: "elsewhere", dueDate: null, tags: [] }]));
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key: "tasks" }));
  });

  expect(screen.getByText("elsewhere")).toBeDefined();
});

test("each tag of a task reads as its own word", () => {
  render(<App />);
  add("Weekly shop", "2026-12-19", "home, food, budget");

  const text = screen.getAllByRole("listitem")[0].textContent ?? "";
  expect(text.split(/\s+/)).toEqual(expect.arrayContaining(["2026-12-19", "home", "food", "budget"]));
});
