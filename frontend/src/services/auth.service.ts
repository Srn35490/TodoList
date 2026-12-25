
import { api } from "./api";

import type {
  AuthResponse,
  LoginInput,
  RegisterInput
} from "../types/auth";

export function login(input: LoginInput) {
  return api<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export function register(input: RegisterInput) {
  return api<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export function logout() {
  return api<void>("/auth/logout", {
    method: "POST"
  });
}

export function getCurrentUser() {
  return api<AuthResponse>("/auth/me");
}
