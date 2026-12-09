export type Task = {
  id: string;
  title: string;
  dueDate: string | null;
  tags: string[];
};

export type NewTask = { title: string; dueDate?: string; tags?: string[] };

export type AddResult = { tasks: Task[]; error?: string };

export const KEY = "tasks";

function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) return false;
  const t = value as Record<string, unknown>;
  return (
    typeof t.id === "string" &&
    typeof t.title === "string" &&
    (t.dueDate === null || typeof t.dueDate === "string") &&
    Array.isArray(t.tags) &&
    t.tags.every((tag) => typeof tag === "string")
  );
}

// Storage is untrusted input: entries of the wrong shape are left out.
export function loadTasks(): Task[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isTask) : [];
  } catch {
    return [];
  }
}

// Reads storage again before it writes, so a task added in another tab is kept.
export function addTask(input: NewTask): AddResult {
  const current = loadTasks();
  const title = input.title.trim();
  if (!title) return { tasks: current, error: "Enter a title for the task." };
  const task: Task = {
    id: crypto.randomUUID(),
    title,
    dueDate: input.dueDate || null,
    tags: input.tags ?? [],
  };
  const next = [...current, task];
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return { tasks: current, error: "The task could not be saved: the browser's storage is full or blocked." };
  }
  return { tasks: next };
}

export function parseTags(text: string): string[] {
  const tags = text.split(",").map((t) => t.trim()).filter(Boolean);
  return [...new Set(tags)];
}
