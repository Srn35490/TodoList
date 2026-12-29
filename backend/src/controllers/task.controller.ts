
import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  createTaskSchema,
  updateTaskSchema,
  taskIdSchema,
  taskQuerySchema,
  reorderTasksSchema
} from "../schemas/task.schema";

import * as taskService from "../services/task.service";

import { AppError } from "../utils/app-error";

const getAuthenticatedUserId = (
  req: Request
): string => {
  if (!req.userId) {throw new AppError(401, "Authentication required");
  }
  return req.userId;
};

export const createTask = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getAuthenticatedUserId(req);

    const input = createTaskSchema.parse(req.body);

    const task = await taskService.createTask(
      userId,
      input
    );

    res
      .location(`/api/tasks/${task.id}`)
      .status(201)
      .json({ task });

  } catch (error) {
    next(error);
  }
};


export const getTasks = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {

  try {
    const userId = getAuthenticatedUserId(req);

    const filters = taskQuerySchema.parse(
      req.query
    );

    const tasks = await taskService.getTasks(
      userId,
      filters
    );

    res.status(200).json({ tasks });

  } catch (error) {
    next(error);
  }
};


export const getTaskById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getAuthenticatedUserId(req);

    const taskId = taskIdSchema.parse(
      req.params.id
    );

    const task = await taskService.getTaskById(
      userId,
      taskId
    );

    res.status(200).json({ task });

  } catch (error) {
    next(error);
  }
};


export const updateTask = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {

  try {
    const userId = getAuthenticatedUserId(req);

    const taskId = taskIdSchema.parse(
      req.params.id
    );

    const input = updateTaskSchema.parse(
      req.body
    );

    const task = await taskService.updateTask(
      userId,
      taskId,
      input
    );

    res.status(200).json({ task });

  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {

  try {
    const userId = getAuthenticatedUserId(req);

    const taskId = taskIdSchema.parse(
      req.params.id
    );

    await taskService.deleteTask(
      userId,
      taskId
    );

    res.status(204).send();

  } catch (error) {
    next(error);
  }
};


export const reorderTasks = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {

  try {
    const userId = getAuthenticatedUserId(req);

    const { taskIds } = reorderTasksSchema.parse(
      req.body
    );

    const tasks = await taskService.reorderTasks(
      userId,
      taskIds
    );

    res.status(200).json({ tasks });

  } catch (error) {
    next(error);
  }
};


