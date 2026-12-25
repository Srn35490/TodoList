
import { useState } from "react";

import type { FormEvent } from "react";

import {
  Link,
  Navigate,
  useNavigate
} from "react-router-dom";

import { LoaderCircle } from "lucide-react";

import AuthLayout from "../components/AuthLayout";

import { useAuth } from "../hooks/useAuth";

export default function RegisterPage() {

  const { user, register } = useAuth();

  const navigate = useNavigate();

  const [name, setName] = useState("");

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("Password must not exceed 72 bytes.");
      return;
    }

    setIsSubmitting(true);

    try {

      await register({
        name: name.trim(),
        email: email.trim(),
        password
      });

      navigate("/tasks", { replace: true });

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : "Unable to create account."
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
      title="Create your account"
      subtitle="Start organizing your daily tasks"
    >

      <form
        onSubmit={handleSubmit}
        className="space-y-4"
      >

        {error && (
          <div role="alert" className="error-message">
            {error}
          </div>
        )}

        <div>

          <label
            htmlFor="name"
            className="form-label"
          >
            Full name
          </label>

          <input
            id="name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            className="form-input"
            value={name}
            onChange={(event) =>
              setName(event.target.value)
            }
            minLength={2}
            maxLength={100}
            required
          />

        </div>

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
            maxLength={254}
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

          <input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="Create a password"
            className="form-input"
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            minLength={8}
            maxLength={72}
            required
          />

          <p className="mt-1 text-xs text-slate-500">
            Use at least 8 characters.
          </p>

        </div>

        <div>

          <label
            htmlFor="confirmPassword"
            className="form-label"
          >
            Confirm password
          </label>

          <input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Confirm your password"
            className="form-input"
            value={confirmPassword}
            onChange={(event) =>
              setConfirmPassword(event.target.value)
            }
            required
          />

        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary mt-2 w-full"
        >

          {isSubmitting && (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          )}

          {isSubmitting
            ? "Creating account..."
            : "Create account"}

        </button>

      </form>

      <p className="mt-6 text-center text-sm text-slate-500">

        Already have an account?{" "}

        <Link
          to="/login"
          className="font-semibold text-blue-600 hover:underline"
        >
          Sign in
        </Link>

      </p>

    </AuthLayout>
  );
}
