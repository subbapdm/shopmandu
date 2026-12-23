import { Router } from "express";
import { authLimiter } from "../../middleware/rate-limit.ts";
import * as authController from "./auth.controller.ts";
import { requireAuth } from "./auth.middleware.ts";

export const authRouter = Router();

authRouter.post("/register", authLimiter, authController.register);
authRouter.post("/login", authLimiter, authController.login);
authRouter.post("/logout", authController.logout);
authRouter.get("/me", requireAuth, authController.me);