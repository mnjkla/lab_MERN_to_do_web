import Todo from "../models/Todo.js";

// GET /api/todos
export const list = async (req, res) => {
  const todos = await Todo.find().sort({ createdAt: -1 });
  res.json(todos);
};

// POST /api/todos
export const create = async (req, res) => {
  const { title, dueAt } = req.body;
  if (!title || !title.trim())
    return res.status(400).json({ message: "title required" });
  const todo = await Todo.create({ title: title.trim(), dueAt });
  res.status(201).json(todo);
};

// PATCH /api/todos/:id
export const update = async (req, res) => {
  const { id } = req.params;
  const doc = await Todo.findByIdAndUpdate(id, req.body, { new: true });
  if (!doc) return res.status(404).json({ message: "not found" });
  res.json(doc);
};

// DELETE /api/todos/:id
export const removeOne = async (req, res) => {
  const { id } = req.params;
  const doc = await Todo.findByIdAndDelete(id);
  if (!doc) return res.status(404).json({ message: "not found" });
  res.json({ ok: true });
};
