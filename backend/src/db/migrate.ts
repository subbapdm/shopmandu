import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "./index.ts";

const migrationsFolder = fileURLToPath(new URL("./migrations", import.meta.url));

try {
   await migrate(db, { migrationsFolder });
   console.log("Migrations applied");
} finally {
   await pool.end();
}