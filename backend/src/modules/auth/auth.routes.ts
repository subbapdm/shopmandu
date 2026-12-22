import { Router } from "express";
import { authLimiter } from "../../middleware/rate-limit.ts";
import * as authController from "./auth.controller.ts";

export const authRouter = Router();

authRouter.post("/register", authLimiter, authController.register);