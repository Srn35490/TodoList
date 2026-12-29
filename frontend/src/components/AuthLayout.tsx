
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
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8 sm:py-12">

      <div className="w-full max-w-md">

        <div className="mb-6 flex items-center justify-center gap-2">

          <ListTodo
            className="h-8 w-8 text-blue-600"
            aria-hidden="true"
          />

          <span className="text-2xl font-bold text-slate-900">
            TodoList
          </span>

        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">

          <h1 className="text-center text-2xl font-bold text-slate-900">
            {title}
          </h1>

          <p className="mb-6 mt-2 text-center text-sm leading-relaxed text-slate-500">
            {subtitle}
          </p>

          {children}

        </section>

        <p className="mt-6 text-center text-xs text-slate-500">
          Organize your tasks. Simplify your day.
        </p>

      </div>

    </main>
  );
}
