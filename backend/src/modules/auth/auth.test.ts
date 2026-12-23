import { afterAll, beforeEach, describe, expect, it } from "@jest/globals";
import request from "supertest";
import { resetDB } from "../../test/db";
import { pool } from "../../db";
import { app } from "../../app.ts";
import { SESSION_COOKIE } from "./sessions.ts";

const credentials = { email: "customer@example.com", password: "my-complex-password"};

beforeEach(async() => {
   await resetDB();
});

afterAll(async () => {
   await pool.end();
});

const register = (body: object = credentials) => request(app).post("/api/v1/auth/register").send(body);
const login = (body: object = credentials) => request(app).post("/api/v1/auth/login").send(body);

function sessionCookie(res: request.Response): string {
   const cookies = res.headers["set-cookie"] as unknown as string[] | undefined;
   const cookie = cookies?.find((value) => value.startsWith(`${SESSION_COOKIE}=`));
   if(!cookie) throw new Error("no session cookie in response");
   return cookie;
}


describe("POST /api/v1/auth/register", () => {
   it("creates a customer, logs them in and never returns the password", async () => {
      const res = await register();

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({ email: credentials.email, role: "customer" });
      expect(res.body.user.password).toBeUndefined();
      expect(sessionCookie(res)).toMatch(/HttpOnly/i);
      expect(sessionCookie(res)).toMatch(/SameSite=Lax/i);
   });
   
})