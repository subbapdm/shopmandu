import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError } from "../errors/app-error.ts";

export const notFound: RequestHandler = (req, _res, next) => {
   next(new AppError(404, `Route not found: ${req.method} ${req.path}`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
   if(res.headersSent) return next(err);

   const status: number = typeof err?.status === "number" ? err.status : 500;

   if(status >= 500) req.log.error({ err }, "Request failed");

   res.status(status).json({
      error: { 
         message: status >= 500 ? "Internal server error": err.message,
         ...(err instanceof AppError && err.details !== undefined ? { details: err.details } : {})
      }
   });
};