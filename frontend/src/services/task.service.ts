
import { api } from "./api";

import type {
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilters,
  TaskResponse,
  TasksResponse
} from "../types/task";

export function getTasks(
  filters: TaskFilters = {}
) {

  const params = new URLSearchParams();

  if (filters.search?.trim()) {
    params.set("search", filters.search.trim());
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  const query = params.toString();

  return api<TasksResponse>(
    query ? `/tasks?${query}` : "/tasks"
  );
}

export function getTaskById(id: string) {
  return api<TaskResponse>(`/tasks/${id}`);
}

export function createTask(input: CreateTaskInput) {
  return api<TaskResponse>("/tasks", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export function updateTask(
  id: string,
  input: UpdateTaskInput
) {
  return api<TaskResponse>(`/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input)
  });
}

export function deleteTask(id: string) {
  return api<void>(`/tasks/${id}`, {
    method: "DELETE"
  });
}

export function reorderTasks(taskIds: string[]) {
  return api<TasksResponse>("/tasks/reorder", {
    method: "PATCH",
    body: JSON.stringify({ taskIds })
  });
}
