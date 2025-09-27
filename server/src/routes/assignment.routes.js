import { Router } from "express";
import {
  list,
  create,
  update,
  removeOne,
  stats,
} from "../controllers/assignment.controller.js";

const router = Router();
router.get("/", list);
router.post("/", create);
router.patch("/:id", update);
router.delete("/:id", removeOne);
router.get("/stats/summary", stats); // /api/assignments/stats/summary

export default router;
