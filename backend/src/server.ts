import { app } from "./app.ts";
import { env } from "./config/env.ts";
import { pool } from "./db/index.ts";
import { logger } from "./lib/logger.ts";

const server = app.listen(env.PORT, (error) => {
   if(error){
      logger.fatal({ err: error }, "Server failed to start");
      process.exit(1);
   }
   logger.info(`API listening on port ${env.PORT}`);
});

function shutdown(signal: string){
   logger.info(`${signal} received, shutting down`);
   server.close(async () => {
      await pool.end();
      process.exit(0);
   });

   setTimeout(() => process.exit(1), 10_000).unref();
}

process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));