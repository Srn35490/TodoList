
import { useEffect, useState } from "react";

import type { FormEvent } from "react";

import {
  Link,
  useNavigate,
  useParams
} from "react-router-dom";

import {
  ArrowLeft,
  Save,
  Trash2,
  LoaderCircle
} from "lucide-react";

import * as taskService from "../services/task.service";

import { ApiError } from "../services/api";

import { useAuth } from "../hooks/useAuth";

import type {
  TaskStatus,
  TaskPriority,
  CreateTaskInput
} from "../types/task";

interface TaskForm {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
}

const emptyForm: TaskForm = {
  title: "",
  description: "",
  status: "PENDING",
  priority: "MEDIUM",
  dueDate: ""
};

// Convert an ISO timestamp to local date and time
function toLocalDateTime(value: string | null) {

  if (!value) return "";

  const date = new Date(value);

  const localDate = new Date(
    date.getTime() -
    date.getTimezoneOffset() * 60_000
  );

  return localDate.toISOString().slice(0, 16);
}

export default function TaskDetailPage() {

  const { id } = useParams<{ id: string }>();

  const navigate = useNavigate();

  const { refreshSession } = useAuth();

  const isEditing = Boolean(id);

  const [form, setForm] =
    useState<TaskForm>(emptyForm);

  const [isLoading, setIsLoading] =
    useState(isEditing);

  const [isSaving, setIsSaving] =
    useState(false);

  const [isDeleting, setIsDeleting] =
    useState(false);

  const [loadFailed, setLoadFailed] =
    useState(false);

  const [error, setError] =
    useState("");

  // Load an existing task when editing
  useEffect(() => {

    if (!id) return;

    let active = true;

    taskService.getTaskById(id)
      .then(({ task }) => {

        if (!active) return;

        setForm({
          title: task.title,
          description: task.description ?? "",
          status: task.status,
          priority: task.priority,
          dueDate: toLocalDateTime(task.dueDate)
        });

      })
      .catch(async (error: unknown) => {

        if (!active) return;

        if (
          error instanceof ApiError &&
          error.status === 401
        ) {
          await refreshSession();
          return;
        }

        setLoadFailed(true);

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load task."
        );

      })
      .finally(() => {

        if (active) {
          setIsLoading(false);
        }

      });

    return () => {
      active = false;
    };

  }, [id, refreshSession]);

  // Update individual form fields
  function updateField<K extends keyof TaskForm>(
    field: K,
    value: TaskForm[K]
  ) {

    setForm((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  // Create or update a task
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    setError("");

    if (!form.title.trim()) {
      setError("Task title is required.");
      return;
    }

    setIsSaving(true);

    try {

      const input: CreateTaskInput = {
        title: form.title.trim(),

        description:
          form.description.trim() || null,

        status: form.status,

        priority: form.priority,

        dueDate: form.dueDate
          ? new Date(form.dueDate).toISOString()
          : null
      };

      if (id) {

        await taskService.updateTask(id, input);

      } else {

        await taskService.createTask(input);

      }

      navigate("/tasks", { replace: true });

    } catch (error) {

      if (
        error instanceof ApiError &&
        error.status === 401
      ) {
        await refreshSession();
        return;
      }

      setError(
        error instanceof Error
          ? error.message
          : "Unable to save task."
      );

    } finally {
      setIsSaving(false);
    }
  }

  // Delete an existing task
  async function handleDelete() {

    if (!id) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    setIsDeleting(true);
    setError("");

    try {

      await taskService.deleteTask(id);

      navigate("/tasks", { replace: true });

    } catch (error) {

      if (
        error instanceof ApiError &&
        error.status === 401
      ) {
        await refreshSession();
        return;
      }

      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete task."
      );

    } finally {
      setIsDeleting(false);
    }
  }

  const isBusy = isSaving || isDeleting;

  return (
    <main className="min-h-screen bg-slate-50">

      <div className="mx-auto max-w-2xl px-4 py-5 sm:px-6 sm:py-8">

        <Link
          to="/tasks"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft size={18} />
          Back to tasks
        </Link>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-8">

          <h1 className="text-2xl font-bold text-slate-900">

            {isEditing
              ? "Task details"
              : "Create a task"}

          </h1>

          <p className="mb-6 mt-2 text-sm text-slate-500">

            {isEditing
              ? "View or update your task."
              : "Add a new task to your list."}

          </p>

          {error && (
            <div
              role="alert"
              className="error-message mb-5"
            >
              {error}
            </div>
          )}

          {isLoading ? (

            <div
              role="status"
              className="flex justify-center py-12"
            >
              <LoaderCircle
                className="animate-spin text-blue-600"
              />

              <span className="sr-only">
                Loading task
              </span>
            </div>

          ) : loadFailed ? (

            <Link
              to="/tasks"
              className="text-sm font-medium text-blue-600"
            >
              Return to task list
            </Link>

          ) : (

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              <fieldset
                disabled={isBusy}
                className="space-y-5"
              >

                <div>

                  <label
                    htmlFor="title"
                    className="form-label"
                  >
                    Task title
                  </label>

                  <input
                    id="title"
                    className="form-input"
                    placeholder="What do you need to do?"
                    value={form.title}
                    onChange={(event) =>
                      updateField(
                        "title",
                        event.target.value
                      )
                    }
                    maxLength={200}
                    required
                  />

                </div>

                <div>

                  <label
                    htmlFor="description"
                    className="form-label"
                  >
                    Description (optional)
                  </label>

                  <textarea
                    id="description"
                    rows={5}
                    className="form-input resize-y"
                    placeholder="Add more details..."
                    value={form.description}
                    onChange={(event) =>
                      updateField(
                        "description",
                        event.target.value
                      )
                    }
                    maxLength={5000}
                  />

                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  <div>

                    <label
                      htmlFor="status"
                      className="form-label"
                    >
                      Status
                    </label>

                    <select
                      id="status"
                      className="form-input"
                      value={form.status}
                      onChange={(event) =>
                        updateField(
                          "status",
                          event.target.value as TaskStatus
                        )
                      }
                    >
                      <option value="PENDING">
                        Pending
                      </option>

                      <option value="IN_PROGRESS">
                        In progress
                      </option>

                      <option value="COMPLETED">
                        Completed
                      </option>
                    </select>

                  </div>

                  <div>

                    <label
                      htmlFor="priority"
                      className="form-label"
                    >
                      Priority
                    </label>

                    <select
                      id="priority"
                      className="form-input"
                      value={form.priority}
                      onChange={(event) =>
                        updateField(
                          "priority",
                          event.target.value as TaskPriority
                        )
                      }
                    >
                      <option value="LOW">Low</option>

                      <option value="MEDIUM">
                        Medium
                      </option>

                      <option value="HIGH">High</option>
                    </select>

                  </div>

                </div>

                <div>

                  <label
                    htmlFor="dueDate"
                    className="form-label"
                  >
                    Due date (optional)
                  </label>

                  <input
                    id="dueDate"
                    type="datetime-local"
                    className="form-input"
                    value={form.dueDate}
                    onChange={(event) =>
                      updateField(
                        "dueDate",
                        event.target.value
                      )
                    }
                  />

                </div>

              </fieldset>

              <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">

                {isEditing && (

                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isBusy}
                    // className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                    className="btn-danger w-full sm:w-auto"
                  >

                    {isDeleting
                      ? <LoaderCircle
                          size={17}
                          className="animate-spin"
                        />
                      : <Trash2 size={17} />}

                    Delete

                  </button>

                )}

                <div className="flex w-full flex-col-reverse gap-3 sm:ml-auto sm:w-auto sm:flex-row">

                  <Link
                    to="/tasks"
                    className="btn-secondary w-full sm:w-auto"
                  >
                    Cancel
                  </Link>

                  <button
                    type="submit"
                    disabled={isBusy}
                    className="btn-primary w-full sm:w-auto"
                  >

                    {isSaving
                      ? <LoaderCircle
                          size={17}
                          className="animate-spin"
                        />
                      : <Save size={17} />}

                    {isSaving
                      ? "Saving..."
                      : isEditing
                        ? "Save changes"
                        : "Create task"}

                  </button>

                </div>

              </div>

            </form>

          )}

        </section>

      </div>

    </main>
  );
}
