import type { CookieOptions, RequestHandler, Response } from "express";
import { z } from "zod";
import { env } from "../../config/env.ts";
import { SESSION_COOKIE } from "./sessions.ts";
import { registerSchema } from "./auth.validation.ts";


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
   const parsed = registerSchema.safeParse(req.body);
   if(!parsed.success){
      res.status(400).json({
         error: { 
            message: "Invalid request body", 
            details: z.flattenError(parsed.error).fieldErrors
         }
      });
      return;
   }

   try {
      // const { user, session } = await
   } catch (err) {
      
   }
}