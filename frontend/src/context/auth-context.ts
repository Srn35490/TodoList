
import { createContext } from "react";

import type {
  User,
  LoginInput,
  RegisterInput
} from "../types/auth";

export interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  sessionError: string | null;

  login: (input: LoginInput) => Promise<void>;

  register: (input: RegisterInput) => Promise<void>;

  logout: () => Promise<void>;

  refreshSession: () => Promise<void>;
}

export const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined
  );
