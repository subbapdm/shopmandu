import type { AuthUser } from "../modules/auth/sessions.ts";

declare global {
   namespace Express {
      interface Request {
         user?: AuthUser;
      }
   }
}