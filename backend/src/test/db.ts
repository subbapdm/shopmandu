import { sql } from "drizzle-orm";
import { db } from "../db/index.ts";

/** Empties every table in the public schema (keeps the tables themselves). */
export async function resetDB() {
  const result = await db.execute<{ tablename: string }>(
    sql`select tablename from pg_tables where schemaname = 'public'`,
  );
  if (result.rows.length === 0) return;

  const tables = result.rows.map((row) => `"${row.tablename}"`).join(", ");
  await db.execute(sql.raw(`truncate table ${tables} restart identity cascade`));
}