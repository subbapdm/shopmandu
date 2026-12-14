import {afterAll, describe, expect, it } from "@jest/globals";
import request from "supertest";
import { app } from "../app.ts";
import { pool } from "../db/index.ts";
import { env } from "../config/env.ts";

afterAll(async () => {
   await pool.end();
});

describe("security headers (helmet)", () => {
   it("hides x-powered-by and set nosniff", async () => {
      const res = await request(app).get("/api/v1/health");

      expect(res.header["x-powered-by"]).toBeUndefined();
      expect(res.headers["x-content-type-options"]).toBe("nosniff");
   });
});

describe("CORS", () => {
   const origin = env.CLIENT_URL;

   it("allows the configured frontend origin with credentials", async () => {
      const res = await request(app).get("/api/v1/health").set("Origin", origin);

      expect(res.headers["access-control-allow-origin"]).toBe(origin);
      expect(res.headers["access-control-allow-credentials"]).toBe("true");
   });

   it("answers preflight requests with 204", async () => {
      const res = await request(app)
         .options("/api/v1/health")
         .set("Origin", origin)
         .set("Access-Control-Request-Method", "GET");
      
      expect(res.status).toBe(204);
   });
});

describe("request limit", () => {
   it("rejects JSON bodies larger than 100kb with 413", async () => {
      const res = await request(app)
         .post("/api/v1/health")
         .send({ data: "x".repeat(200_000) });
      
      expect(res.status).toBe(413);
   })
})