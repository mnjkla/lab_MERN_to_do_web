import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import todoRoutes from "./src/routes/todo.routes.js";
import assignmentRoutes from "./src/routes/assignment.routes.js";
dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/todos", todoRoutes);

// Routes demo
app.get("/", (req, res) => res.send("API running..."));
app.use("/api/assignments", assignmentRoutes);

// Connect MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() =>
    app.listen(process.env.PORT, () => {
      console.log(`Server running on port ${process.env.PORT}`);
    })
  )
  .catch((err) => console.error(err));
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Internal error", detail: err.message });
});
