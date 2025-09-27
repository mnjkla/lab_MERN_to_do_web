import Assignment from "../models/Assignment.js";

// GET /api/assignments?subject=Math&from=2025-09-01&to=2025-09-30&status=done&page=1&limit=10
export const list = async (req, res, next) => {
  try {
    const { subject, status, from, to, page = 1, limit = 10 } = req.query;
    const q = {};
    if (subject) q.subject = subject;
    if (status) q.status = status;
    if (from || to) {
      q.deadline = {};
      if (from) q.deadline.$gte = new Date(from);
      if (to) q.deadline.$lte = new Date(to);
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      Assignment.find(q).sort({ deadline: 1 }).skip(skip).limit(Number(limit)),
      Assignment.countDocuments(q),
    ]);
    res.json({
      items,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (e) {
    next(e);
  }
};

// POST /api/assignments
export const create = async (req, res, next) => {
  try {
    const { title, subject, deadline } = req.body;
    if (!title?.trim() || !subject?.trim() || !deadline)
      return res
        .status(400)
        .json({ message: "title, subject, deadline are required" });
    const doc = await Assignment.create({
      ...req.body,
      title: title.trim(),
      subject: subject.trim(),
    });
    res.status(201).json(doc);
  } catch (e) {
    next(e);
  }
};

// PATCH /api/assignments/:id
export const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doc = await Assignment.findByIdAndUpdate(id, req.body, { new: true });
    if (!doc) return res.status(404).json({ message: "not found" });
    res.json(doc);
  } catch (e) {
    next(e);
  }
};

// DELETE /api/assignments/:id
export const removeOne = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doc = await Assignment.findByIdAndDelete(id);
    if (!doc) return res.status(404).json({ message: "not found" });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
};

// GET /api/assignments/stats  (thống kê tiến độ hoàn thành theo môn)
export const stats = async (_req, res, next) => {
  try {
    const data = await Assignment.aggregate([
      {
        $group: {
          _id: { subject: "$subject", status: "$status" },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.subject",
          byStatus: { $push: { status: "$_id.status", count: "$count" } },
          total: { $sum: "$count" },
        },
      },
      {
        $project: {
          _id: 0,
          subject: "$_id",
          total: 1,
          done: {
            $sum: {
              $map: {
                input: "$byStatus",
                as: "s",
                in: {
                  $cond: [{ $eq: ["$$s.status", "done"] }, "$$s.count", 0],
                },
              },
            },
          },
        },
      },
      {
        $addFields: {
          progress: {
            $cond: [
              { $gt: ["$total", 0] },
              { $divide: ["$done", "$total"] },
              0,
            ],
          },
        },
      },
      { $sort: { subject: 1 } },
    ]);
    res.json(data);
  } catch (e) {
    next(e);
  }
};
