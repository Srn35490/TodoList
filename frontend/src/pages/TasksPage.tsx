
import { useState, useEffect } from "react";

import { Link } from "react-router-dom";

import {
  ListTodo,
  LogOut,
  ClipboardList,
  LoaderCircle,
  Plus,
  Search,
  X,
  GripVertical
} from "lucide-react";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from "@dnd-kit/core";

import type {
  DragEndEvent
} from "@dnd-kit/core";

import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove
} from "@dnd-kit/sortable";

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

  const sensors = useSensors(

  useSensor(PointerSensor, {
    activationConstraint: {
      distance: 8
    }
  }),

  useSensor(KeyboardSensor, {
    coordinateGetter: sortableKeyboardCoordinates
  })

);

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

  const [isReordering, setIsReordering] =
  useState(false);

  const [isDragging, setIsDragging] =
  useState(false);

  const isInteractionLocked =
  isDragging ||
  isReordering ||
  isLoggingOut ||
  updatingTaskId !== null;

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

    if (
      updatingTaskId !== null ||
      isReordering ||
      isDragging ||
      isLoggingOut
    ) {
      return;
    }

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

  const reorderDisabled =
  hasActiveFilters ||
  isLoading ||
  loadFailed ||
  isReordering ||
  isLoggingOut ||
  updatingTaskId !== null ||
  tasks.length < 2;


async function handleDragEnd(event: DragEndEvent) {

  setIsDragging(false);

  const { active, over } = event;

  // Ignore invalid or unavailable drag operations
  if (
    reorderDisabled ||
    !over ||
    active.id === over.id
  ) {
    return;
  }

  // Find the original and target positions
  const oldIndex = tasks.findIndex(
    (task) => task.id === active.id
  );

  const newIndex = tasks.findIndex(
    (task) => task.id === over.id
  );

  // Ensure both tasks exist
  if (oldIndex === -1 || newIndex === -1) {
    return;
  }

  // Preserve the previous order for rollback
  const previousTasks = tasks;

  // Calculate the new task order
  const reorderedTasks = arrayMove(
    tasks,
    oldIndex,
    newIndex
  ).map((task, position) => ({
    ...task,
    position
  }));

  setError("");
  setIsReordering(true);

  // Optimistically display the new order
  setTasks(reorderedTasks);

  try {

    // Extract task IDs in their new order
    const taskIds = reorderedTasks.map(
      (task) => task.id
    );

    // Persist the order in PostgreSQL
    const response =
      await taskService.reorderTasks(taskIds);

    // Synchronize with the authoritative server response
    setTasks(response.tasks);

  } catch (error) {

    // Restore the previous order on failure
    setTasks(previousTasks);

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
        : "Unable to save task order."
    );

  } finally {

    setIsReordering(false);

  }
}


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

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only
          focus:absolute focus:left-4 focus:top-4
          focus:z-50 focus:rounded-lg
          focus:bg-blue-600 focus:px-4
          focus:py-3 focus:text-white"
      >
        Skip to main content
      </a>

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

            <span className="text-lg font-bold sm:text-xl">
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
              disabled={isInteractionLocked}
              className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-60">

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

      {/* <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6"> */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8" 
      >

        {/* Dashboard heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="min-w-0">

            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              My tasks
            </h1>

            <p className="mt-2 break-words text-sm text-slate-500">
              Welcome, {user?.name}.
              Manage your daily tasks in one place.
            </p>

          </div>

          <Link
            to="/tasks/new"
            aria-disabled={isInteractionLocked}
            tabIndex={isInteractionLocked ? -1 : undefined}
            onClick={(event) => {
              if (isInteractionLocked) {
                event.preventDefault();
              }
            }}
            className={`btn-primary w-full sm:w-auto ${
              isInteractionLocked
                ? "pointer-events-none opacity-60"
                : ""
            }`}
          >
            <Plus size={18} aria-hidden="true" />
            New task
          </Link>

        </div>

        {/* Dashboard statistics */}
        <div className="my-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">

          {statistics.map((stat) => (

            <div
              key={stat.label}
              className="min-w-0 rounded-xl border
                border-slate-200 bg-white p-3
                shadow-sm sm:p-5"
            >
              <p className="text-xs font-medium text-slate-500 sm:text-sm">
                {stat.label}
              </p>

              <p className={`mt-2 text-2xl font-bold tabular-nums sm:text-3xl ${stat.color}`}>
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
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">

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
              className="form-input mt-0 min-h-11 pl-10"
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
            className="form-input mt-0 min-h-11 sm:w-44"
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
              disabled={isDragging || isReordering}
              className="btn-secondary shrink-0"
            >
              <X size={16} aria-hidden="true" />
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


        {!isLoading &&
          !loadFailed &&
          tasks.length > 1 && (

            <div
              aria-live="polite"
              className="mb-3 flex items-center gap-2 text-xs text-slate-500"
            >

              {isReordering ? (

                <>
                  <LoaderCircle
                    size={15}
                    className="animate-spin text-blue-600"
                  />

                  <span>Saving task order...</span>
                </>

              ) : hasActiveFilters ? (

                <>
                  <GripVertical size={16} />

                  <span>
                    Clear search and filters to reorder tasks.
                  </span>
                </>

              ) : (

                <>
                  <GripVertical size={16} />

                  <span>
                    Drag tasks using the handle to change their order.
                  </span>
                </>

              )}

            </div>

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

            // <ul className="divide-y divide-slate-100">

            //   {filteredTasks.map((task) => (

            //     <TaskRow
            //       key={task.id}
            //       task={task}
            //       isUpdating={
            //         updatingTaskId === task.id
            //       }
            //       disabled={updatingTaskId !== null}
            //       currentTime={currentTime}
            //       onToggleComplete={
            //         handleToggleComplete
            //       }
            //     />

            //   ))}

            // </ul>


    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={() => setIsDragging(true)}
      onDragCancel={() => setIsDragging(false)}
      onDragEnd={handleDragEnd}
    >

      <SortableContext
        items={filteredTasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >

        <ul className="divide-y divide-slate-100">

          {filteredTasks.map((task) => (

            <TaskRow
              key={task.id}
              task={task}
              isUpdating={updatingTaskId === task.id}
              disabled={
                updatingTaskId !== null ||
                isReordering ||
                isDragging ||
                isLoggingOut
              }
              reorderDisabled={reorderDisabled}
              currentTime={currentTime}
              onToggleComplete={handleToggleComplete}
            />

          ))}

        </ul>

      </SortableContext>

    </DndContext>


          )}

        </section>

      </main>

    </div>
  );
}
