import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true }, // tên bài tập
    subject: { type: String, required: true, trim: true }, // môn học
    status: { type: String, enum: ["todo", "doing", "done"], default: "todo" },
    deadline: { type: Date, required: true }, // hạn nộp
  },
  { timestamps: true }
);

export default mongoose.model("Assignment", assignmentSchema);
