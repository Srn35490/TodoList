
import type { ReactNode } from "react";

import { ListTodo } from "lucide-react";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthLayout({
  title,
  subtitle,
  children
}: AuthLayoutProps) {

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">

      <div className="w-full max-w-md">

        <div className="mb-6 flex items-center justify-center gap-2">

          <ListTodo
            className="h-7 w-7 text-blue-600"
          />

          <span className="text-xl font-bold text-slate-900">
            TodoList
          </span>

        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

          <div className="mb-7 text-center">

            <h1 className="text-2xl font-bold text-slate-900">
              {title}
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              {subtitle}
            </p>

          </div>

          {children}

        </section>

        <p className="mt-6 text-center text-xs text-slate-400">
          Organize your tasks. Simplify your day.
        </p>

      </div>

    </main>
  );
}
