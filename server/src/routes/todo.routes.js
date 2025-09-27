import { Router } from "express";
import {
  list,
  create,
  update,
  removeOne,
} from "../controllers/todo.controller.js";

const router = Router();
router.get("/", list);
router.post("/", create);
router.patch("/:id", update);
router.delete("/:id", removeOne);

export default router;
