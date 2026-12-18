import { afterAll, describe, expect, it } from "@jest/globals";
import request from "supertest";
import { app } from "../../app.ts";
import { pool } from "../../db/index.ts";

afterAll(async() => {
   await pool.end();
});

describe("health", () => {
   it("GET /api/v1/health returns ok", async () => {
      const res = await request(app).get("/api/v1/health");

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
   });

   it("GET /api/v1/health/ready confirms the database is up", async () => {
      const res = await request(app).get("/api/v1/health/ready");

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: "ok", database: "up" });
   });
});


describe("error handling", () => {
   it("returns a 404 with the standard error shape", async () => {
      const res = await request(app).get("/does-not-exist");

      expect(res.status).toBe(404);
      expect(res.body.error.message).toContain("Route not found");
   });

   it("returns a 400 for invalid JSON bodies", async () => {
      const res = await request(app)
         .post("/api/v1/health")
         .set("Content-Type", "application/json")
         .send("{bad");

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBeTruthy();
   });
});