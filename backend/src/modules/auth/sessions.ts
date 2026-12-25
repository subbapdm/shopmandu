import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { env } from "../../config/env.ts";
import { db } from "../../db/index.ts";
import { sessions, users, type User } from "../../db/schema.ts";

export type AuthUser = Pick<User, "id" | "email" | "role" | "avatar">;
export const SESSION_COOKIE = env.NODE_ENV === "production" ? "__Host-sid" : "sid";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string){
   const token = randomBytes(32).toString("base64url"); // raw token 
   const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

   await db.insert(sessions).values({ userId, tokenHash: hashToken(token), expiresAt }); // hashed token is stored on database
   return { token, expiresAt };
}

export async function findSessionUser(token: string): Promise<AuthUser | null>{
   const [row] = await db
      .select({ id: users.id, email: users.email, role: users.role, avatar: users.avatar })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
      .limit(1);

   return row ?? null;
}

export async function deleteSession(token: string){
   await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
}