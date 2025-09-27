// src/App.jsx
import { useEffect, useMemo, useState } from "react";
import { api } from "./api";

const STATUS = ["todo", "doing", "done"];

/* ---------- Helpers ---------- */
function ymdToday() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
    .toISOString()
    .slice(0, 10);
}
function isValidYMD(ymd) {
  // format yyyy-mm-dd, year 2000..2100, valid calendar date
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return false;
  const [_, y, mo, d] = m.map(Number);
  if (y < 2000 || y > 2100) return false;
  const dt = new Date(ymd);
  return (
    !Number.isNaN(dt) &&
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() + 1 === mo &&
    dt.getUTCDate() === d
  );
}
function formatDate(d) {
  const dt = new Date(d);
  if (Number.isNaN(dt)) return d || "";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(dt);
}

export default function App() {
  // "study" = assignments | "todo" = plain todos
  const [mode, setMode] = useState("study");

  // list + paging
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 6;

  // add form
  const [form, setForm] = useState({
    title: "",
    subject: "",
    deadline: "",
  });

  // filter (only study)
  const [filter, setFilter] = useState({
    subject: "",
    status: "",
    from: "",
    to: "",
  });

  // stats (only study): [{subject, done, total, percent}]
  const [stats, setStats] = useState([]);

  const resource = useMemo(
    () => (mode === "study" ? "/assignments" : "/todos"),
    [mode]
  );

  /* ---------- Loaders ---------- */
  async function load(p = 1) {
    const qs = new URLSearchParams({ page: p, limit });
    if (mode === "study") {
      if (filter.subject) qs.append("subject", filter.subject.trim());
      if (filter.status) qs.append("status", filter.status);
      if (filter.from) qs.append("from", filter.from);
      if (filter.to) qs.append("to", filter.to);
    }
    const { data } = await api.get(`${resource}?${qs.toString()}`);
    if (Array.isArray(data)) {
      setRows(data);
      setPage(p);
      setTotalPages(1);
    } else {
      setRows(data.items || []);
      setPage(data.page || p);
      setTotalPages(data.totalPages || 1);
    }
  }

  async function loadStats() {
    if (mode !== "study") {
      setStats([]);
      return;
    }
    try {
      const { data } = await api.get("/assignments/stats/summary");
      setStats(Array.isArray(data) ? data : []);
    } catch {
      setStats([]);
    }
  }

  useEffect(() => {
    (async () => {
      await load(1);
      await loadStats();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  /* ---------- Actions ---------- */
  async function add(e) {
    e.preventDefault();

    if (!form.title.trim()) return alert("Tiêu đề không được để trống");
    if (!form.deadline) return alert("Ngày không được để trống");
    if (!isValidYMD(form.deadline))
      return alert("Ngày không hợp lệ (yyyy-mm-dd, 2000–2100).");

    if (mode === "study") {
      if (!form.subject.trim()) return alert("Môn học không được để trống");
      await api.post("/assignments", {
        title: form.title.trim(),
        subject: form.subject.trim(),
        deadline: form.deadline,
        status: "todo",
      });
    } else {
      await api.post("/todos", {
        title: form.title.trim(),
        dueAt: form.deadline,
        status: false,
      });
    }

    setForm({ title: "", subject: "", deadline: "" });
    await load(1);
    await loadStats();
  }

  async function setStatus(row, s) {
    if (mode === "study") {
      await api.patch(`/assignments/${row._id}`, { status: s });
    } else {
      await api.patch(`/todos/${row._id}`, { status: s === "done" });
    }
    await load(page);
    await loadStats();
  }

  async function remove(id) {
    const path = mode === "study" ? "/assignments" : "/todos";
    await api.delete(`${path}/${id}`);
    await load(page);
    await loadStats();
  }

  // slider chỉnh số bài đã xong theo môn (cần API phía server)
  async function updateProgress(subject, newDone) {
    try {
      await api.patch(`/assignments/stats/${encodeURIComponent(subject)}`, {
        done: newDone,
      });
      await loadStats();
    } catch (err) {
      console.error("Update progress error", err);
      alert(
        "Không cập nhật được tiến độ. Kiểm tra API /assignments/stats/:subject"
      );
    }
  }

  /* ---------- Normalizer ---------- */
  function normalizedRow(r) {
    if (mode === "study") {
      return {
        id: r._id,
        title: r.title,
        subject: r.subject,
        date: r.deadline,
        status: r.status,
      };
    }
    return {
      id: r._id,
      title: r.title,
      subject: "-",
      date: r.dueAt,
      status: r.status ? "done" : "todo",
    };
  }

  const switchLabel =
    mode === "study" ? "Chuyển sang TODO ban đầu" : "Quản lý bài tập theo môn";

  /* ---------- JSX ---------- */
  return (
    <div className="min-h-svh bg-neutral-900 text-neutral-100">
      {/* Header */}
      <header className="mx-auto max-w-5xl px-4 py-10">
        <div className="flex flex-col items-center gap-4">
          <img src="/logo.png" alt="Logo" className="h-12 w-auto opacity-90" />
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white">
            StudyFlow / Todo App
          </h1>
          <p className="text-lg text-neutral-300">
            {mode === "study"
              ? "Quản lý bài tập & deadline theo môn"
              : "Danh sách việc cần làm đơn giản"}
          </p>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-5xl px-4 pb-16">
        {/* Switch mode */}
        <div className="mb-6 flex justify-center gap-3">
          <button
            onClick={() => setMode(mode === "study" ? "todo" : "study")}
            className="inline-flex items-center gap-2 rounded-xl bg-neutral-800 px-4 py-2 text-sm font-medium ring-1 ring-neutral-700 hover:bg-neutral-700 transition"
          >
            {switchLabel}
          </button>
        </div>

        {/* Add form */}
        <section className="rounded-2xl bg-neutral-800/60 p-4 md:p-6 ring-1 ring-neutral-700/70 backdrop-blur">
          <h2 className="mb-4 text-xl font-semibold text-white">
            Thêm công việc
          </h2>
          <form
            onSubmit={add}
            className="grid grid-cols-1 md:grid-cols-4 gap-3"
          >
            <input
              className="rounded-lg bg-neutral-900/60 px-3 py-2 text-sm ring-1 ring-neutral-700 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Tiêu đề…"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            {mode === "study" ? (
              <input
                className="rounded-lg bg-neutral-900/60 px-3 py-2 text-sm ring-1 ring-neutral-700 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Môn học (VD: Math)"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            ) : (
              <div className="hidden md:block" />
            )}
            <input
              type="date"
              min={ymdToday()}
              max="2100-12-31"
              className="rounded-lg bg-neutral-900/60 px-3 py-2 text-sm ring-1 ring-neutral-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 active:bg-indigo-600 transition"
            >
              Thêm
            </button>
          </form>
        </section>

        {/* Filter (only study) */}
        {mode === "study" && (
          <section className="mt-6 rounded-2xl bg-neutral-800/60 p-4 md:p-6 ring-1 ring-neutral-700/70">
            <h2 className="mb-4 text-xl font-semibold text-white">Lọc</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                load(1);
              }}
              className="grid grid-cols-1 md:grid-cols-5 gap-3"
            >
              <input
                className="rounded-lg bg-neutral-900/60 px-3 py-2 text-sm ring-1 ring-neutral-700 placeholder:text-neutral-500"
                placeholder="Môn học"
                value={filter.subject}
                onChange={(e) =>
                  setFilter({ ...filter, subject: e.target.value })
                }
              />
              <select
                className="rounded-lg bg-neutral-900/60 px-3 py-2 text-sm ring-1 ring-neutral-700"
                value={filter.status}
                onChange={(e) =>
                  setFilter({ ...filter, status: e.target.value })
                }
              >
                <option value="">Mọi trạng thái</option>
                {STATUS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="date"
                className="rounded-lg bg-neutral-900/60 px-3 py-2 text-sm ring-1 ring-neutral-700"
                value={filter.from}
                onChange={(e) => setFilter({ ...filter, from: e.target.value })}
              />
              <input
                type="date"
                className="rounded-lg bg-neutral-900/60 px-3 py-2 text-sm ring-1 ring-neutral-700"
                value={filter.to}
                onChange={(e) => setFilter({ ...filter, to: e.target.value })}
              />
              <button
                type="submit"
                className="rounded-lg bg-neutral-700 px-4 py-2 text-sm font-semibold hover:bg-neutral-600 transition"
              >
                Lọc
              </button>
            </form>
          </section>
        )}

        {/* Table */}
        <section className="mt-6 overflow-hidden rounded-2xl ring-1 ring-neutral-700">
          <table className="w-full table-fixed border-separate border-spacing-0">
            <thead className="bg-neutral-800/80">
              <tr className="text-left text-sm text-neutral-300">
                <th className="px-4 py-3 font-semibold">Tiêu đề</th>
                <th className="px-4 py-3 font-semibold">Môn</th>
                <th className="px-4 py-3 font-semibold">
                  {mode === "study" ? "Deadline" : "Due date"}
                </th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800 bg-neutral-900/40">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-neutral-400"
                  >
                    Chưa có dữ liệu
                  </td>
                </tr>
              ) : (
                rows.map((raw) => {
                  const r = normalizedRow(raw);
                  return (
                    <tr key={r.id}>
                      <td className="px-4 py-3">{r.title}</td>
                      <td className="px-4 py-3">{r.subject}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatDate(r.date)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={r.status}
                          onChange={(e) => setStatus(raw, e.target.value)}
                          className="rounded-md bg-neutral-800 px-2 py-1 text-sm ring-1 ring-neutral-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {STATUS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => remove(r.id)}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium hover:bg-red-500 transition"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="flex items-center justify-center gap-3 bg-neutral-900/60 px-4 py-3">
            <button
              disabled={page <= 1}
              onClick={() => load(Math.max(1, page - 1))}
              className="rounded-lg bg-neutral-800 px-3 py-1.5 text-sm ring-1 ring-neutral-700 hover:bg-neutral-700 disabled:opacity-50"
            >
              Prev
            </button>
            <span className="text-sm text-neutral-400">
              Page {page}
              {totalPages > 1 ? ` / ${totalPages}` : ""}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => load(page + 1)}
              className="rounded-lg bg-neutral-800 px-3 py-1.5 text-sm ring-1 ring-neutral-700 hover:bg-neutral-700 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </section>

        {/* Progress (only study) */}
        {mode === "study" && (
          <section className="mt-8">
            <h3 className="mb-3 text-lg font-semibold">Tiến độ theo môn</h3>
            {stats.length === 0 ? (
              <p className="text-neutral-400 text-sm">
                Chưa có thống kê. Hãy thêm bài tập để theo dõi tiến độ.
              </p>
            ) : (
              <div className="space-y-4">
                {stats.map((s) => (
                  <div
                    key={s.subject}
                    className="rounded-xl bg-neutral-800/60 p-4 ring-1 ring-neutral-700/70"
                  >
                    <div className="mb-2 flex items-center justify-between text-sm text-neutral-300">
                      <span>{s.subject}</span>
                      <span>{Math.round(s.percent ?? 0)}%</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-neutral-900 ring-1 ring-neutral-800">
                      <div
                        className="h-full bg-indigo-500 transition-[width]"
                        style={{ width: `${Math.min(100, s.percent || 0)}%` }}
                      />
                    </div>
                    <p className="mt-2 text-sm text-neutral-400">
                      {s.done ?? 0}/{s.total ?? 0} bài đã xong
                    </p>
                    <input
                      type="range"
                      min="0"
                      max={s.total || 0}
                      value={s.done ?? 0}
                      onChange={(e) =>
                        updateProgress(s.subject, Number(e.target.value))
                      }
                      className="mt-2 w-full accent-indigo-500"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
