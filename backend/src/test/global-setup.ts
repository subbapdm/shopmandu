import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "../db/index.ts";

export default async function globalSetup() {
  // Tests truncate tables, so they must never run against a non-test database.
  const dbName = new URL(process.env.DATABASE_URL ?? "postgresql://invalid/").pathname;
  if (process.env.NODE_ENV !== "test" || !dbName.endsWith("_test")) {
    throw new Error(`Refusing to run tests against database "${dbName}" (NODE_ENV=${process.env.NODE_ENV}).`);
  }

  // Bring the test database up to date once, before any test file runs.
  try {
    await migrate(db, { migrationsFolder: "./src/db/migrations" });
  } catch (error) {
    const cause = error instanceof Error && error.cause instanceof Error ? error.cause.message : String(error);
    throw new Error(`Test database migration failed on "${dbName}": ${cause}`);
  } finally {
    await pool.end();
  }
}