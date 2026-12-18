import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.ts";
import { logger } from "./lib/logger.ts";
import { errorHandler, notFound } from "./middleware/error-handler.ts";
import { healthRouter } from "./modules/health/health.routes.ts";

export const app: Express = express();

app.use(pinoHttp({ logger }));
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "100kb" }));

app.use("/api/v1/health", healthRouter);

app.use(notFound);
app.use(errorHandler)