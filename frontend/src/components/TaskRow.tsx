
import { Link } from "react-router-dom";

import {
  CalendarDays,
  ChevronRight,
  GripVertical,
  LoaderCircle
} from "lucide-react";

import { useSortable } from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";

import type { Task } from "../types/task";

interface TaskRowProps {
  task: Task;
  isUpdating: boolean;
  disabled: boolean;
  reorderDisabled: boolean;
  currentTime: number;
  onToggleComplete: (task: Task) => void;
}

const statusLabels = {
  PENDING: "Pending",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed"
};

const statusStyles = {
  PENDING: "bg-amber-50 text-amber-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700",
  COMPLETED: "bg-green-50 text-green-700"
};

const priorityStyles = {
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-amber-50 text-amber-700",
  HIGH: "bg-red-50 text-red-700"
};

export default function TaskRow({
  task,
  isUpdating,
  disabled,
  reorderDisabled,
  currentTime,
  onToggleComplete
}: TaskRowProps) {

  // Register this task as a sortable item
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: task.id,
    disabled: reorderDisabled
  });

  // Apply drag-and-drop transformations
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined
  };

  const isCompleted =
    task.status === "COMPLETED";

  const isOverdue =
    !isCompleted &&
    task.dueDate !== null &&
    new Date(task.dueDate).getTime() < currentTime;

  const formattedDueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString(
        undefined,
        {
          month: "short",
          day: "numeric",
          year: "numeric"
        }
      )
    : null;

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`relative flex min-w-0 items-start
      gap-1.5 bg-white p-3 sm:items-center
      sm:gap-3 sm:p-4 ${
        isDragging
          ? "rounded-lg shadow-lg ring-2 ring-blue-200"
          : "hover:bg-slate-50"
      }`}
    >

      {/* Drag handle */}
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        disabled={reorderDisabled}
        aria-label={`Reorder ${task.title}`}
        title={
          reorderDisabled
            ? "Reordering unavailable"
            : "Drag to reorder"
        }
        className="flex h-11 w-11 shrink-0 touch-none
        items-center justify-center rounded-md
        text-slate-400
        enabled:cursor-grab
        enabled:hover:bg-slate-100
        enabled:hover:text-slate-700
        enabled:active:cursor-grabbing
        focus-visible:outline-2
        focus-visible:outline-blue-600
        disabled:opacity-30"
      >
        <GripVertical size={20} />
      </button>

      {/* Completion checkbox */}
      
      <label className="flex h-11 w-11 shrink-0 items-center justify-center">

        {isUpdating ? (

          <LoaderCircle
            size={20}
            className="animate-spin text-blue-600"
            role="status"
            aria-label="Updating task"
          />

        ) : (

          <input
            type="checkbox"
            checked={isCompleted}
            disabled={disabled}
            onChange={() => onToggleComplete(task)}
            aria-label={
              isCompleted
                ? `Mark ${task.title} as pending`
                : `Mark ${task.title} as completed`
            }
            className="h-5 w-5 cursor-pointer rounded
              accent-blue-600
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-blue-600
              disabled:cursor-not-allowed
              disabled:opacity-50"
          />

        )}

      </label>


      {/* Task details */}
      <Link
        to={`/tasks/${task.id}`}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : undefined}
        onClick={(event) => {
          if (disabled) {
            event.preventDefault();
          }
        }}
        className={`flex min-h-11 min-w-0 flex-1
          items-center gap-2 rounded-md
          focus-visible:outline-2
          focus-visible:outline-blue-600 sm:gap-3 ${
            disabled
              ? "pointer-events-none"
              : ""
          }`}
      >

        <div className="min-w-0 flex-1">

          <h3 className={`break-words text-sm font-medium sm:text-base ${
            isCompleted
              ? "text-slate-500 line-through"
              : "text-slate-800"
          }`}>
            {task.title}
          </h3>

          {task.description && (

            <p className="mt-1 line-clamp-2 break-words text-xs text-slate-500 sm:text-sm">
              {task.description}
            </p>

          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">

            <span className={`rounded-md px-2 py-1 text-xs font-medium ${
              statusStyles[task.status]
            }`}>
              {statusLabels[task.status]}
            </span>

            <span className={`rounded-md px-2 py-1 text-xs font-medium ${
              priorityStyles[task.priority]
            }`}>
              {task.priority.charAt(0) +
                task.priority.slice(1).toLowerCase()}
            </span>

            {formattedDueDate && (

              <span className={`inline-flex items-center gap-1 text-xs ${
                isOverdue
                  ? "font-medium text-red-600"
                  : "text-slate-500"
              }`}>

                <CalendarDays size={14} />

                {isOverdue && "Overdue · "}

                {formattedDueDate}

              </span>

            )}

          </div>

        </div>

            <ChevronRight
              size={18}
              className="hidden shrink-0 text-slate-400 sm:block"
              aria-hidden="true"
            />

      </Link>

    </li>
  );
}
