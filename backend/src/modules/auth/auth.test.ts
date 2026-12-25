import { afterAll, beforeEach, describe, expect, it } from "@jest/globals";
import request from "supertest";
import { resetDB } from "../../test/db.ts";
import { db, pool } from "../../db/index.ts";

import { app } from "../../app.ts";
import { SESSION_COOKIE } from "./sessions.ts";
import { users } from "../../db/schema.ts";

const credentials = { email: "customer@example.com", password: "StrongPassword123!" };

beforeEach(async() => {
   await resetDB();
});

afterAll(async () => {
   await pool.end();
});

function sessionCookie(res: request.Response): string {
   const cookies = res.headers["set-cookie"] as unknown as string[] | undefined;
   const cookie = cookies?.find((value) => value.startsWith(`${SESSION_COOKIE}=`));
   if(!cookie) throw new Error("no session cookie in response");
   return cookie;
}


describe("POST /api/v1/auth/register", () => {
   it("creates a customer, logs them in and never returns the password", async () => {
      
      const res = await request(app)
         .post("/api/v1/auth/register")
         .send(credentials);

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({ email: credentials.email, role: "customer" });
      expect(res.body.user.password).toBeUndefined();
      expect(sessionCookie(res)).toMatch(/HttpOnly/i);
      expect(sessionCookie(res)).toMatch(/SameSite=Lax/i);
   });

   it("stores an argon2id hash, not the password", async () => {
      await request(app)
         .post("/api/v1/auth/register")
         .send(credentials);
      
         const [user] = await db.select().from(users);
         expect(user?.password.startsWith("$argon2id$")).toBe(true);
   });

   it("rejects a duplicate email regardless of letter case", async () => {
      await request(app).post("/api/v1/auth/register").send(credentials);

      const res = await request(app)
         .post("/api/v1/auth/register")
         .send({ ...credentials, email: "Customer@Example.com" });

      expect(res.status).toBe(409);
   });

   it("rejects an invalid email a short password with field details", async () => {
      const res = await request(app)
         .post("/api/v1/auth/register")
         .send({ email: "not-an-email", password: "short" });

      expect(res.status).toBe(400);
      expect(res.body.error.details).toHaveProperty("email");
      expect(res.body.error.details).toHaveProperty("password");
   });

   it("rejects a request without a body", async () => {
      const res = await request(app)
         .post("/api/v1/auth/register");
      
      expect(res.status).toBe(400);
   })

})