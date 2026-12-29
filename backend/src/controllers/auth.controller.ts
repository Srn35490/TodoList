
import type {
  Request,
  Response,
  NextFunction,
  CookieOptions
} from "express";

import { env } from "../config/env";

import {
  registerSchema,
  loginSchema
} from "../schemas/auth.schema";

import {
  registerUser,
  loginUser,
  getUserById
} from "../services/auth.service";

import { generateToken } from "../utils/jwt";
import { AppError } from "../utils/app-error";

const COOKIE_NAME = "access_token";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/"
};

const setAuthCookie = (
  res: Response,
  userId: string
): void => {
  const token = generateToken(userId);

  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: 60 * 60 * 1000
  });
};

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const input = registerSchema.parse(req.body);

    const user = await registerUser(input);

    setAuthCookie(res, user.id);

    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const input = loginSchema.parse(req.body);

    const user = await loginUser(input);

    setAuthCookie(res, user.id);

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

export const logout = (
  _req: Request,
  res: Response
): void => {
  res.clearCookie(COOKIE_NAME, cookieOptions);

  res.status(204).send();
};

export const me = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.userId) {
      throw new AppError(
        401,
        "Authentication required"
      );
    }

    const user = await getUserById(req.userId);

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};
