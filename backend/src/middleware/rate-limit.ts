import type { RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.ts";

export function createRateLimiter(options: { windowMs: number; limit: number}): RequestHandler {
   return rateLimit({
      ...options,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { error: { message: "Too many requests, please try gain later" }}
   });
}

const passThrough: RequestHandler = (_req, _res, next) => next();

// 10 attempts per 15 minutes per IP on register/login
export const authLimiter = env.NODE_ENV === "test" ? passThrough : createRateLimiter({ windowMs: 15 * 60 * 1000, limit: 10 });