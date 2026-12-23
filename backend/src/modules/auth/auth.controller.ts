import type { CookieOptions, RequestHandler, Response } from "express";
import { z } from "zod";
import { env } from "../../config/env.ts";
import { SESSION_COOKIE } from "./sessions.ts";
import { loginSchema, registerSchema } from "./auth.validation.ts";
import * as authService from "./auth.service.ts";
import { sendError } from "../../errors/send-error.ts";


const cookieOptions: CookieOptions = {
   httpOnly: true,
   secure: env.NODE_ENV === "production",
   sameSite: "lax",
   path: "/"
};

function setSessionCookie(res: Response, session: { token: string, expiresAt: Date }){
   res.cookie(SESSION_COOKIE, session.token, { ...cookieOptions, expires: session.expiresAt });
}

export const register: RequestHandler = async (req, res) => {
   const validated = registerSchema.safeParse(req.body);
   if(!validated.success){
      res.status(400).json({
         error: { 
            message: "Invalid request body", 
            details: z.flattenError(validated.error).fieldErrors
         }
      });
      return;
   }

   try {
      const { user, session } = await authService.register(validated.data);
      setSessionCookie(res, session);
      res.status(201).json({ user });
   } catch (err) {
      sendError(err, req, res);
   }
};

export const login: RequestHandler = async (req, res) => {
   const validated = loginSchema.safeParse(req.body);
   if(!validated.success){
      res.status(400).json({
         error: {
            message: "Invalid request body",
            details: z.flattenError(validated.error).fieldErrors
         }
      });
      return;
   }

   try {
      const { user, session } = await authService.login(validated.data);
      setSessionCookie(res, session);
      res.json({ user });
   } catch (err) {
      sendError(err, req, res);
   }
}

export const logout: RequestHandler = async (req, res) => {
   const token: unknown = req.cookies?.[SESSION_COOKIE];
   if(typeof token === "string") await authService.logout(token);

   res.clearCookie(SESSION_COOKIE, cookieOptions);
   res.status(204).end();
}

export const me: RequestHandler = (req, res) => {
   res.json({ user: req.user });
}