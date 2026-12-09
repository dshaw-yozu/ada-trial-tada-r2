export type Task = {
  id: string;
  title: string;
  dueDate: string | null;
  tags: string[];
};

export type NewTask = { title: string; dueDate?: string; tags?: string[] };

const KEY = "tasks";

export function loadTasks(): Task[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as Task[]) : [];
  } catch {
    return [];
  }
}

export function addTask(tasks: Task[], input: NewTask): Task[] {
  const title = input.title.trim();
  if (!title) return tasks;
  const task: Task = {
    id: crypto.randomUUID(),
    title,
    dueDate: input.dueDate || null,
    tags: input.tags ?? [],
  };
  const next = [...tasks, task];
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function parseTags(text: string): string[] {
  const tags = text.split(",").map((t) => t.trim()).filter(Boolean);
  return [...new Set(tags)];
}
