import { useEffect, useState } from "react";
import { api } from "./api";

export default function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [page, setPage] = useState(1);
  const limit = 5;

  const load = async (p = 1) => {
    const { data } = await api.get(`/todos?page=${p}&limit=${limit}`);

    // Hỗ trợ cả 2 dạng: mảng trực tiếp hoặc object có items
    const items = Array.isArray(data) ? data : data.items;
    setTodos(items || []);
    setPage(!Array.isArray(data) && data.page ? data.page : 1);
  };

  useEffect(() => {
    load(1);
  }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await api.post("/todos", { title });
    setTitle("");
    load(1);
  };

  const toggle = async (t) => {
    await api.patch(`/todos/${t._id}`, { status: !t.status });
    load(page);
  };

  const remove = async (id) => {
    await api.delete(`/todos/${id}`);
    load(page);
  };

  return (
    <div style={{ maxWidth: 680, margin: "32px auto", padding: 16 }}>
      <h1>Todo List</h1>

      <form onSubmit={add} style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New task..."
          style={{ flex: 1, padding: 8 }}
        />
        <button type="submit">Add</button>
      </form>

      <ul style={{ marginTop: 16, padding: 0, listStyle: "none" }}>
        {todos.map((t) => (
          <li
            key={t._id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 0",
              borderBottom: "1px solid #eee",
            }}
          >
            <input
              type="checkbox"
              checked={t.status}
              onChange={() => toggle(t)}
            />
            <span
              style={{
                textDecoration: t.status ? "line-through" : "none",
                flex: 1,
              }}
            >
              {t.title}
            </span>
            <button onClick={() => remove(t._id)}>Delete</button>
          </li>
        ))}
      </ul>

      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button onClick={() => load(Math.max(1, page - 1))}>Prev</button>
        <span>Page {page}</span>
        <button onClick={() => load(page + 1)}>Next</button>
      </div>
    </div>
  );
}
