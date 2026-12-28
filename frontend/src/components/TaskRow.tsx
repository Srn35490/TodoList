
import { Link } from "react-router-dom";

import {
  CalendarDays,
  ChevronRight,
  LoaderCircle
} from "lucide-react";

import type { Task } from "../types/task";

interface TaskRowProps {
  task: Task;
  isUpdating: boolean;
  disabled: boolean;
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
  currentTime,
  onToggleComplete
}: TaskRowProps) {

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
    <li className="flex items-start gap-3 p-4 transition hover:bg-slate-50 sm:items-center">

      {/* Completion checkbox */}
      <div className="flex h-8 w-6 shrink-0 items-center justify-center">

        {isUpdating ? (

          <LoaderCircle
            size={20}
            className="animate-spin text-blue-600"
            aria-label="Updating task"
          />

        ) : (

          <input
            type="checkbox"
            checked={isCompleted}
            onChange={() => onToggleComplete(task)}
            disabled={disabled}
            aria-label={
              isCompleted
                ? `Mark ${task.title} as pending`
                : `Mark ${task.title} as completed`
            }
            className="h-5 w-5 cursor-pointer rounded accent-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          />

        )}

      </div>

      {/* Task details */}
      <Link
        to={`/tasks/${task.id}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-blue-600"
      >

        <div className="min-w-0 flex-1">

          <h3 className={`break-words font-medium ${
            isCompleted
              ? "text-slate-400 line-through"
              : "text-slate-800"
          }`}>
            {task.title}
          </h3>

          {task.description && (

            <p className="mt-1 truncate text-sm text-slate-500">
              {task.description}
            </p>

          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">

            {/* Status */}
            <span className={`rounded-md px-2 py-1 text-xs font-medium ${
              statusStyles[task.status]
            }`}>
              {statusLabels[task.status]}
            </span>

            {/* Priority */}
            <span className={`rounded-md px-2 py-1 text-xs font-medium ${
              priorityStyles[task.priority]
            }`}>
              {task.priority.charAt(0) +
                task.priority.slice(1).toLowerCase()}
            </span>

            {/* Due date */}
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
          className="shrink-0 text-slate-400"
          aria-hidden="true"
        />

      </Link>

    </li>
  );
}
