import type { RequestHandler } from "express";
import { AppError } from "../../errors/app-error.ts";
import { type AuthUser, findSessionUser, SESSION_COOKIE } from "../auth/sessions.ts";

export const attachUser: RequestHandler = async (req, _res, next) => {
   const token: unknown = req.cookies?.[SESSION_COOKIE];

   if(typeof token === "string" && token.length > 0){
      const user = await findSessionUser(token);
      if(user) req.user = user;
   }

   next();
};

export const requireAuth: RequestHandler = (req, _res, next) => {
   next(req.user ? undefined : new AppError(401, "Authentication required"));
};

export function requireRole(...roles: AuthUser["role"][]): RequestHandler{
   return (req, _res, next) => {
      if(!req.user) return next(new AppError(401, "Authentication required"));
      if(!roles.includes(req.user.role)) return next(new AppError(403, "You do not have permission to do this"));
      next();
   };
}