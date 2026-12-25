import { eq } from "drizzle-orm";
import { db } from "../../db/index.ts";
import { users, type User } from "../../db/schema.ts";
import { AppError } from "../../errors/app-error.ts";
import type { LoginType, RegisterType } from "./auth.validation.ts";
import { createSession, deleteSession } from "./sessions.ts";
import { getDummyHash, hashPassword, verifyPassword } from "./password.ts";

const isUniqueViolation = (error: unknown) => (error as { cause?: { code?: string } })?.cause?.code === "23505";

const toPublicUser = (user: User) => ({
   id: user.id,
   email: user.email,
   role: user.role,
   avatar: user.avatar,
});

export async function register({ email, password }: RegisterType){
   const hashedPassword = await hashPassword(password);

   let createdUser: User | undefined;
   try {
      [createdUser] = await db
         .insert(users)
         .values({ email, password: hashedPassword })
         .returning();
   } catch (err) {
      if(isUniqueViolation(err)) throw new AppError(409, "Email is already registered");
      throw err;
   }

   if(!createdUser) throw new Error("User insert returned no row");

   const session = await createSession(createdUser.id);
   return { user: toPublicUser(createdUser), session };
}

export async function login({ email, password }: LoginType){
   const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
   const passwordMatches = await verifyPassword(user?.password ?? (await getDummyHash()), password);

   if(!user || !passwordMatches) throw new AppError(401, "Invalid email or password");

   const session = await createSession(user.id);
   return { user: toPublicUser(user), session};
}

export async function logout(token: string){
   await deleteSession(token);
}