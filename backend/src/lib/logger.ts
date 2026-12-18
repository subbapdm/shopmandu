// shared pino logger, use by the app and the server
import { pino } from "pino";
import { env } from "../config/env.ts";

export const logger = pino({
   level: env.LOG_LEVEL,
   redact: ["req.headers.authorization", "req.headers.cookie", "res.headers['set-cookie']"]
});