
import { useState } from "react";

import type { FormEvent } from "react";

import {
  Link,
  Navigate,
  useNavigate
} from "react-router-dom";

import {
  Eye,
  EyeOff,
  LoaderCircle
} from "lucide-react";

import AuthLayout from "../components/AuthLayout";

import { useAuth } from "../hooks/useAuth";

export default function LoginPage() {

  const { user, login } = useAuth();

  const navigate = useNavigate();

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    setError("");
    setIsSubmitting(true);

    try {

      await login({
        email: email.trim(),
        password
      });

      navigate("/tasks", { replace: true });

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : "Unable to sign in. Please try again."
      );

    } finally {
      setIsSubmitting(false);
    }
  }

  if (user) {
    return <Navigate to="/tasks" replace />;
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your tasks"
    >

      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >

        {error && (
          <div role="alert" className="error-message">
            {error}
          </div>
        )}

        <div>

          <label
            htmlFor="email"
            className="form-label"
          >
            Email address
          </label>

          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="form-input"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            required
          />

        </div>

        <div>

          <label
            htmlFor="password"
            className="form-label"
          >
            Password
          </label>

          <div className="relative">

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              className="form-input pr-12"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              required
            />

            <button
              type="button"
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
              onClick={() =>
                setShowPassword((previous) => !previous)
              }
              className="absolute inset-y-0 right-0 mt-1.5 flex items-center px-3 text-slate-500"
            >

              {showPassword
                ? <EyeOff size={18} />
                : <Eye size={18} />}

            </button>

          </div>

        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary w-full"
        >

          {isSubmitting && (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          )}

          {isSubmitting
            ? "Signing in..."
            : "Sign in"}

        </button>

      </form>

      <p className="mt-6 text-center text-sm text-slate-500">

        Don't have an account?{" "}

        <Link
          to="/register"
          className="font-semibold text-blue-600 hover:underline"
        >
          Sign up
        </Link>

      </p>

    </AuthLayout>
  );
}
