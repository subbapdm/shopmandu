import { afterAll, beforeEach, describe, expect, it } from "@jest/globals";
import request from "supertest";
import { resetDB } from "../../test/db.ts";
import { db, pool } from "../../db/index.ts";
import express from "express";

import { app } from "../../app.ts";
import { createSession, SESSION_COOKIE } from "./sessions.ts";
import { sessions, users } from "../../db/schema.ts";
import { hashPassword } from "./password.ts";
import { eq } from "drizzle-orm";
import cookieParser from "cookie-parser";
import { attachUser, requireRole } from "./auth.middleware.ts";
import { createRateLimiter } from "../../middleware/rate-limit.ts";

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

   it("ignores a role sent by the client and creates a customer", async () => {
      const res = await request(app)
         .post("/api/v1/auth/register")
         .send({ ...credentials, role: "admin" });
      
      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe("customer");

      const [user] = await db.select().from(users);
      expect(user?.role).toBe("customer");
   })

   it("rejects a duplicate email regardless of letter case", async () => {
      await request(app).post("/api/v1/auth/register").send(credentials);

      const res = await request(app)
         .post("/api/v1/auth/register")
         .send({ ...credentials, email: "Customer@Example.com" });

      expect(res.status).toBe(409);
   });

   it("rejects an invalid email and a short password with field details", async () => {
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

});

describe("POST /api/v1/auth/login", () => {
   beforeEach(async () => {
      await request(app)
         .post("/api/v1/auth/register")
         .send(credentials);
   });

   it("logs in with the right credentials, ignoring email letter case", async () => {
      const res = await request(app)
         .post("/api/v1/auth/login")
         .send({ ...credentials, email: "CUSTOMER@example.com" });
      
      expect(res.status).toBe(200);
      expect(sessionCookie(res)).toBeTruthy();
   });

   it("rejects a wrong password", async () => {
      const res = await request(app)
         .post("/api/v1/auth/login")
         .send({...credentials, password: "wrong-password" });
      
      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe("Invalid email or password");
   });

   it("gives the same answer for an unknown email", async () => {
      const res = await request(app)
         .post("/api/v1/auth/login")
         .send({ email: "nobody@example.com", password: "something" });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe("Invalid email or password");
   });
});

describe("sessions", () => {
   it("GET /me requires a session", async () => {
      const res = await request(app)
         .get("/api/v1/auth/me");
      
      expect(res.status).toBe(401);
   });

   it("returns the logged-in user", async () => {
      const agent = request.agent(app);
      await agent.post("/api/v1/auth/register").send(credentials);

      const res = await agent.get("/api/v1/auth/me");

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe(credentials.email);
   });

   it("logout ends the session on the server", async () => {
      const agent = request.agent(app);
      await agent.post("/api/v1/auth/register").send(credentials);

      const logout = await agent.post("/api/v1/auth/logout");
      const me = await agent.get("/api/v1/auth/me");

      expect(logout.status).toBe(204);
      expect(me.status).toBe(401);
      expect(await db.select().from(sessions)).toHaveLength(0);
   });

   it("rejects an expired session", async () => {
      const [user] = await db
         .insert(users)
         .values({ email: credentials.email, password: await hashPassword(credentials.password) })
         .returning();

      const { token } = await createSession(user!.id);
      await db.update(sessions).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(sessions.userId, user!.id));

      const res = await request(app).get("/api/v1/auth/me").set("Cookie", `${SESSION_COOKIE}=${token}`);

      expect(res.status).toBe(401);
   });

   it("rejects a made-up session cookie", async () => {
      const res = await request(app).get("/api/v1/auth/me").set("Cookie", `${SESSION_COOKIE}=not-a-real-token`);

      expect(res.status).toBe(401);
   });
});

describe("requireRole", () => {
   const adminApp = express();
   adminApp.use(cookieParser(), attachUser);
   adminApp.get("/admin", requireRole("admin"), (_req, res) => {
      res.json({ ok: true });
   });

   adminApp.use(((err, _req, res, _next) => {
      res.status(err.status ?? 500).json({ error: err.message });
   }) as express.ErrorRequestHandler);

   async function cookieFor(role: "admin" | "customer"){
      const email = `${role}@example.com`;
      await db.insert(users).values({ email, password: await hashPassword(credentials.password), role });
      const res = await request(app)
         .post("/api/v1/auth/login")
         .send({ email, password: credentials.password });
      return sessionCookie(res);
   }

   it("answers 401 to anonymous visitors", async () => {
      expect((await request(adminApp).get("/admin")).status).toBe(401);
   });

   it("answers 403 to customers", async () => {
      const res = await request(adminApp).get("/admin").set("Cookie", await cookieFor("customer"));

      expect(res.status).toBe(403);
   });

   it("lets admin in", async () => {
      const res = await request(adminApp).get("/admin").set("Cookie", await cookieFor("admin"));

      expect(res.status).toBe(200);
   });
});

describe("rate limiter", () => {
   it("answers 429 once the limit is used up", async () => {
      const limitApp = express();
      limitApp.use(createRateLimiter({ windowMs: 60_000, limit: 2 }));
      limitApp.get("/", (_req, res) => {
         res.json({ ok: true });
      });

      const statuses = [];
      for(let i = 0; i < 3; i++) statuses.push((await request(limitApp).get("/")).status);

      expect(statuses).toEqual([200, 200, 429]);
   });
});
