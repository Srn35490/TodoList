
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../config/env";

import {
  register,
  login,
  logout,
  me
} from "../controllers/auth.controller";

import {
  requireAuth
} from "../middleware/auth.middleware";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "test" ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many attempts. Please try again later."
  }
});

router.post("/register", authLimiter, register);

router.post("/login", authLimiter, login);

router.post("/logout", logout);

router.get("/me", requireAuth, me);

export default router;
