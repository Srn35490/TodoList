
import { useState, useEffect } from "react";

import { Link } from "react-router-dom";

import {
  ListTodo,
  LogOut,
  ClipboardList,
  LoaderCircle,
  Plus,
  Search,
  X
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";

import { ApiError } from "../services/api";

import * as taskService from "../services/task.service";

import TaskRow from "../components/TaskRow";

import type {
  Task,
  TaskStatus
} from "../types/task";

type StatusFilter = "ALL" | TaskStatus;


export default function TasksPage() {

  const {
    user,
    logout,
    refreshSession
  } = useAuth();

  const [tasks, setTasks] =
    useState<Task[]>([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  const [error, setError] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("ALL");

  const [updatingTaskId, setUpdatingTaskId] =
    useState<string | null>(null);

  const [loadFailed, setLoadFailed] =
    useState(false);

  const [currentTime, setCurrentTime] = useState(()=> Date.now());

  // Refresh the current time for overdue task indicators
  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 60_000);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  // Retrieve all tasks when the dashboard mounts
  useEffect(() => {

    let active = true;

    taskService.getTasks()
      .then(({ tasks }) => {

        if (!active) return;

        setTasks(tasks);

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
            : "Unable to load tasks."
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

  }, [refreshSession]);

  // Retry when initial task retrieval fails
  async function handleRetry() {

    setIsLoading(true);
    setLoadFailed(false);
    setError("");

    try {

      const response =
        await taskService.getTasks();

      setTasks(response.tasks);

    } catch (error) {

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
          : "Unable to load tasks."
      );

    } finally {
      setIsLoading(false);
    }
  }

  // Sign out of the application
  async function handleLogout() {

    setIsLoggingOut(true);
    setError("");

    try {

      await logout();

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : "Unable to sign out."
      );

    } finally {
      setIsLoggingOut(false);
    }
  }

  // Complete or reopen a task
  async function handleToggleComplete(task: Task) {

    if (updatingTaskId !== null) return;

    const nextStatus: TaskStatus =
      task.status === "COMPLETED"
        ? "PENDING"
        : "COMPLETED";

    setUpdatingTaskId(task.id);
    setError("");

    try {

      const response =
        await taskService.updateTask(
          task.id,
          {
            status: nextStatus
          }
        );

      // Replace the task with the server response
      setTasks((previous) =>
        previous.map((existingTask) =>
          existingTask.id === task.id
            ? response.task
            : existingTask
        )
      );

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
          : "Unable to update task."
      );

    } finally {
      setUpdatingTaskId(null);
    }
  }

  // Calculate dashboard statistics
  const totalCount = tasks.length;

  const pendingCount = tasks.filter(
    (task) => task.status === "PENDING"
  ).length;

  const inProgressCount = tasks.filter(
    (task) => task.status === "IN_PROGRESS"
  ).length;

  const completedCount = tasks.filter(
    (task) => task.status === "COMPLETED"
  ).length;

  // Normalize the search keyword
  const normalizedSearch =
    search.trim().toLowerCase();

  // Apply search and status filters
  const filteredTasks = tasks.filter((task) => {

    const matchesSearch =
      task.title.toLowerCase()
        .includes(normalizedSearch) ||
      (task.description ?? "")
        .toLowerCase()
        .includes(normalizedSearch);

    const matchesStatus =
      statusFilter === "ALL" ||
      task.status === statusFilter;

    return matchesSearch && matchesStatus;

  });

  const hasActiveFilters =
    normalizedSearch.length > 0 ||
    statusFilter !== "ALL";

  function clearFilters() {
    setSearch("");
    setStatusFilter("ALL");
  }

  const statistics = [
    {
      label: "Total tasks",
      value: totalCount,
      color: "text-slate-900"
    },
    {
      label: "Pending",
      value: pendingCount,
      color: "text-amber-600"
    },
    {
      label: "In progress",
      value: inProgressCount,
      color: "text-blue-600"
    },
    {
      label: "Completed",
      value: completedCount,
      color: "text-green-600"
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Navigation header */}
      <header className="border-b border-slate-200 bg-white">

        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">

          <Link
            to="/tasks"
            className="flex items-center gap-2"
          >

            <ListTodo
              className="h-7 w-7 text-blue-600"
            />

            <span className="text-xl font-bold">
              TodoList
            </span>

          </Link>

          <div className="flex min-w-0 items-center gap-4">

            <span className="hidden max-w-40 truncate text-sm text-slate-600 sm:block">
              {user?.name}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-60"
            >

              {isLoggingOut
                ? <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                : <LogOut size={18} />}

              Sign out

            </button>

          </div>

        </div>

      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">

        {/* Dashboard heading */}
        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="min-w-0">

            <h1 className="text-3xl font-bold text-slate-900">
              My tasks
            </h1>

            <p className="mt-2 break-words text-sm text-slate-500">
              Welcome, {user?.name}.
              Manage your daily tasks in one place.
            </p>

          </div>

          <Link
            to="/tasks/new"
            className="btn-primary"
          >
            <Plus size={18} />
            New task
          </Link>

        </div>

        {/* Dashboard statistics */}
        <div className="my-6 grid grid-cols-2 gap-3 sm:grid-cols-4">

          {statistics.map((stat) => (

            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
            >

              <p className="text-sm text-slate-500">
                {stat.label}
              </p>

              <p className={`mt-2 text-3xl font-bold ${stat.color}`}>

                {isLoading || loadFailed
                  ? "—"
                  : stat.value}

              </p>

            </div>

          ))}

        </div>

        {/* Error notification */}
        {error && (

          <div
            role="alert"
            className="error-message mb-4 flex items-center justify-between gap-3"
          >

            <span>{error}</span>

            {!loadFailed && (

              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
                className="shrink-0"
              >
                <X size={18} />
              </button>

            )}

          </div>

        )}

        {/* Search and filtering */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">

          <div className="relative flex-1">

            <Search
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />

            <input
              type="search"
              aria-label="Search tasks"
              placeholder="Search tasks..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="form-input mt-0 pl-10"
              maxLength={200}
            />

          </div>

          <select
            aria-label="Filter tasks by status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as StatusFilter
              )
            }
            className="form-input mt-0 sm:w-44"
          >

            <option value="ALL">
              All statuses
            </option>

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

          {hasActiveFilters && (

            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center justify-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              <X size={16} />
              Clear
            </button>

          )}

        </div>

        {/* Search results count */}
        {!isLoading && !loadFailed && (

          <p
            aria-live="polite"
            className="mb-3 text-sm text-slate-500"
          >
            Showing {filteredTasks.length} of {totalCount} tasks
          </p>

        )}

        {/* Task list */}
        <section
          aria-label="Task list"
          className="overflow-hidden rounded-xl border border-slate-200 bg-white"
        >

          {isLoading ? (

            <div
              role="status"
              className="flex justify-center p-12"
            >

              <LoaderCircle
                className="animate-spin text-blue-600"
              />

              <span className="sr-only">
                Loading tasks
              </span>

            </div>

          ) : loadFailed ? (

            <div className="px-4 py-12 text-center">

              <h2 className="font-semibold text-slate-800">
                Unable to load tasks
              </h2>

              <button
                type="button"
                onClick={handleRetry}
                className="btn-primary mt-4"
              >
                Try again
              </button>

            </div>

          ) : tasks.length === 0 ? (

            <div className="flex flex-col items-center px-4 py-16 text-center">

              <ClipboardList
                className="mb-4 h-12 w-12 text-slate-300"
              />

              <h2 className="font-semibold text-slate-800">
                No tasks yet
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Create your first task to get started.
              </p>

              <Link
                to="/tasks/new"
                className="btn-primary mt-5"
              >
                <Plus size={18} />
                Create your first task
              </Link>

            </div>

          ) : filteredTasks.length === 0 ? (

            <div className="flex flex-col items-center px-4 py-16 text-center">

              <Search
                className="mb-4 h-12 w-12 text-slate-300"
              />

              <h2 className="font-semibold text-slate-800">
                No matching tasks
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Try a different search or status filter.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-lg px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
              >
                Clear filters
              </button>

            </div>

          ) : (

            <ul className="divide-y divide-slate-100">

              {filteredTasks.map((task) => (

                <TaskRow
                  key={task.id}
                  task={task}
                  isUpdating={
                    updatingTaskId === task.id
                  }
                  disabled={updatingTaskId !== null}
                  currentTime={currentTime}
                  onToggleComplete={
                    handleToggleComplete
                  }
                />

              ))}

            </ul>

          )}

        </section>

      </main>

    </div>
  );
}
