import type { Request, Response } from "express";
import { AppError } from "./app-error.ts";

export function sendError(err: unknown, req: Request, res: Response){
   const errStatus = (err as { status?: unknown } | null)?.status;
   const status = typeof errStatus === "number" ? errStatus : 500;

   if(status >= 500) req.log.error({ err }, "Request failed");

   res.status(status).json({
      error: {
         message: status >= 500 ? "Internal server error" : (err as Error).message,
         ...(err instanceof AppError && err.details !== undefined ? { details: err.details } : {})
      }
   });
}