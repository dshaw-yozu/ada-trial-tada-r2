import { useEffect, useState, type FormEvent } from "react";
import { addTask, KEY, loadTasks, parseTags } from "./tasks";

export function App() {
  const [tasks, setTasks] = useState(loadTasks);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState("");

  // A task added in another tab shows here too.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY || event.key === null) setTasks(loadTasks());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = addTask({ title, dueDate, tags: parseTags(tags) });
    setTasks(result.tasks);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError("");
    setTitle("");
    setDueDate("");
    setTags("");
  }

  return (
    <main>
      <h1>Starter app</h1>
      <form onSubmit={onSubmit}>
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          Due date
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </label>
        <label>
          Tags
          <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="home, money" />
        </label>
        <button type="submit">Add task</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul>
        {tasks.map((task) => (
          <li key={task.id}>
            <span>{task.title}</span>{" "}
            {task.dueDate && (
              <>
                <time dateTime={task.dueDate}>{task.dueDate}</time>{" "}
              </>
            )}
            {task.tags.map((tag) => (
              <span key={tag}>{tag} </span>
            ))}
          </li>
        ))}
      </ul>
    </main>
  );
}
