import { eq } from "drizzle-orm";
import { db } from "../../db/index.ts";
import { users } from "../../db/schema.ts";
import { AppError } from "../../errors/app-error.ts";
import type { LoginType, RegisterType } from "./auth.validation.ts";
import { createSession } from "./sessions.ts";
import { hashPassword } from "./password.ts";

export async function register({ email, password }: RegisterType){
   const passwordHash = await hashPassword(password);

   try {
      const [ user ] = await db.insert(users).values({ email, password: hashPassword }).returning();
   } catch (err) {
      
   }
}