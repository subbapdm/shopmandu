import { afterAll, beforeEach, describe, expect, it } from "@jest/globals";
import { db, pool } from "./index.ts";
import { users } from "./schema.ts";
import { resetDB } from "../test/db.ts";

beforeEach(async () => {
   await resetDB();
});

afterAll(async () => {
   await pool.end();
});

describe("users table", () => {
   it("inserts a user and fills defaults", async () => {
      const [user] = await db
         .insert(users)
         .values({ email: "a@test.com", password: "Padam123" })
         .returning();
      
      expect(user?.id).toBeTruthy();
      expect(user?.createdAt).toBeInstanceOf(Date);
   });

   it("rejects a duplicate email", async () => {
      await db.insert(users).values({ email: "a@test.com", password: "Padam123" });

      await expect(
         db.insert(users).values({ email: "a@test.com", password: "Padam123" }),
      ).rejects.toMatchObject({ cause: { code: "23505" } });
   });

   it("starts every test with an empty table", async () => {
      expect(await db.select().from(users)).toHaveLength(0);
   })
});


describe("users role", () => {
   it("defaults to customer", async () => {
      const [user] = await db.insert(users).values({ email: "a@test.com", password: "Padam123" }).returning();
      expect(user?.role).toBe("customer");
   });

   it("rejects an unknown role at the database level", async() => {
      await expect(
         db.insert(users).values({ email: "b@testcom", password: "Padam123", role: "banana" as "admin" })
      ).rejects.toMatchObject({ cause: { code: "22P02" } });
   })
})