
import { useState, useEffect } from "react";

import {
  ListTodo,
  LogOut,
  ClipboardList,
  LoaderCircle,
  CheckCircle2,
  Circle,
  Plus,
  ChevronRight
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";

import { ApiError } from "../services/api";

import { getTasks } from "../services/task.service";

import type { Task } from "../types/task";

import { Link } from "react-router-dom";

export default function TasksPage() {

  const { user, logout, refreshSession } = useAuth();

  const [tasks, setTasks] = useState<Task[]>([]);

  const [isLoading, setIsLoading] = useState(true);

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  const [error, setError] = useState("");

  useEffect(() => {

    let active = true;

    async function loadTasks() {

      try {

        const response = await getTasks();

        if (active) {
          setTasks(response.tasks);
        }

      } catch (error) {

        if (!active) return;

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
            : "Unable to load tasks."
        );

      } finally {

        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadTasks();

    return () => {
      active = false;
    };

  }, [refreshSession]);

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

  const completedCount = tasks.filter(
    (task) => task.status === "COMPLETED"
  ).length;

  return (
    <div className="min-h-screen bg-slate-50">

      <header className="border-b border-slate-200 bg-white">

        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">

          <div className="flex items-center gap-2">

            <ListTodo
              className="h-7 w-7 text-blue-600"
            />

            <span className="text-xl font-bold">
              TodoList
            </span>

          </div>

          <div className="flex items-center gap-4">

            <span className="hidden text-sm text-slate-600 sm:block">
              {user?.name}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-60"
            >
              <LogOut size={18} />
              Sign out
            </button>

          </div>

        </div>

      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">

        {/* <h1 className="text-3xl font-bold text-slate-900">
          My tasks
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Welcome, {user?.name}.
          Manage your daily tasks in one place.
        </p> */}


    <div className="flex flex-wrap items-center justify-between gap-4">

    <div>

        <h1 className="text-3xl font-bold text-slate-900">
        My tasks
        </h1>

        <p className="mt-2 text-sm text-slate-500">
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


        <div className="my-6 grid grid-cols-2 gap-4">

          <div className="rounded-xl border border-slate-200 bg-white p-5">

            <p className="text-sm text-slate-500">
              Total tasks
            </p>

            <p className="mt-2 text-3xl font-bold">
              {tasks.length}
            </p>

          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">

            <p className="text-sm text-slate-500">
              Completed
            </p>

            <p className="mt-2 text-3xl font-bold text-green-600">
              {completedCount}
            </p>

          </div>

        </div>

        {error && (
          <div role="alert" className="error-message mb-4">
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">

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

          ) : tasks.length === 0 && !error ? (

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

          ) : (

            <ul className="divide-y divide-slate-100">

              
                {tasks.map((task) => (

                <li key={task.id}>

                    <Link
                    to={`/tasks/${task.id}`}
                    className="flex items-center gap-3 p-4 transition hover:bg-slate-50"
                    >

                    {task.status === "COMPLETED" ? (

                        <CheckCircle2
                        size={22}
                        className="shrink-0 text-green-600"
                        />

                    ) : (

                        <Circle
                        size={22}
                        className="shrink-0 text-slate-400"
                        />

                    )}

                    <div className="min-w-0 flex-1">

                        <p className={`break-words font-medium ${
                        task.status === "COMPLETED"
                            ? "text-slate-400 line-through"
                            : "text-slate-800"
                        }`}>
                        {task.title}
                        </p>

                        {task.description && (

                        <p className="mt-1 truncate text-sm text-slate-500">
                            {task.description}
                        </p>

                        )}

                    </div>

                    <span className={`rounded-md px-2 py-1 text-xs font-medium ${
                        task.priority === "HIGH"
                        ? "bg-red-50 text-red-700"
                        : task.priority === "MEDIUM"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-slate-100 text-slate-600"
                    }`}>
                        {task.priority}
                    </span>

                    <ChevronRight
                        size={18}
                        className="shrink-0 text-slate-400"
                    />

                    </Link>

                </li>

                ))}


            </ul>

          )}

        </section>

      </main>

    </div>
  );
}
