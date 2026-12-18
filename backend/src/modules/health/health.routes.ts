import { Router } from "express";
import { db } from "../../db/index.ts";
import { sql } from "drizzle-orm";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
   res.json({ status: "ok", uptime: process.uptime() });
});

healthRouter.get("/ready", async (_req, res, next) => {
   try {
      await db.execute(sql`select 1`);
      res.json({ status: "ok", database: "up" });
   } catch (err) {
      next(err);
   }
});