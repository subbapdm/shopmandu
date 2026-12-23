import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError } from "../errors/app-error.ts";
import { sendError } from "../errors/send-error.ts";

export const notFound: RequestHandler = (req, _res, next) => {
   next(new AppError(404, `Route not found: ${req.method} ${req.path}`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
   if(res.headersSent) return next(err);
   sendError(err, req, res);
};