
import {
  useState,
  useEffect,
  useCallback
} from "react";

import type { ReactNode } from "react";

import { AuthContext } from "./auth-context";

import * as authService from "../services/auth.service";

import { ApiError } from "../services/api";

import type {
  User,
  LoginInput,
  RegisterInput
} from "../types/auth";

export function AuthProvider({
  children
}: {
  children: ReactNode;
}) {

  const [user, setUser] =
    useState<User | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [sessionError, setSessionError] =
    useState<string | null>(null);

  // Restore the session when the application mounts
  useEffect(() => {

    let active = true;

    authService.getCurrentUser()
      .then((response) => {

        if (!active) return;

        setUser(response.user);
        setSessionError(null);

      })
      .catch((error: unknown) => {

        if (!active) return;

        setUser(null);

        if (
          !(error instanceof ApiError) ||
          error.status !== 401
        ) {
          setSessionError(
            "Unable to connect to the server. Please try again."
          );
        }

      })
      .finally(() => {

        if (active) {
          setIsLoading(false);
        }

      });

    // Ignore outdated responses after unmounting
    return () => {
      active = false;
    };

  }, []);

  // Explicitly refresh the session when requested
  const refreshSession = useCallback(async () => {

    setIsLoading(true);
    setSessionError(null);

    try {

      const response =
        await authService.getCurrentUser();

      setUser(response.user);

    } catch (error) {

      setUser(null);

      if (
        !(error instanceof ApiError) ||
        error.status !== 401
      ) {
        setSessionError(
          "Unable to connect to the server. Please try again."
        );
      }

    } finally {
      setIsLoading(false);
    }

  }, []);

  async function login(input: LoginInput) {

    const response =
      await authService.login(input);

    setUser(response.user);
    setSessionError(null);
  }

  async function register(input: RegisterInput) {

    const response =
      await authService.register(input);

    setUser(response.user);
    setSessionError(null);
  }

  async function logout() {

    await authService.logout();

    setUser(null);
    setSessionError(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        sessionError,
        login,
        register,
        logout,
        refreshSession
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
