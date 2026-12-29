
import { Router } from "express";

import {
  requireAuth
} from "../middleware/auth.middleware";

import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask, 
  reorderTasks
} from "../controllers/task.controller";

const router = Router();

router.use(requireAuth);

router.post("/", createTask);

router.get("/", getTasks);

router.patch("/reorder", reorderTasks);

router.get("/:id", getTaskById);

router.patch("/:id", updateTask);

router.delete("/:id", deleteTask);

export default router;
