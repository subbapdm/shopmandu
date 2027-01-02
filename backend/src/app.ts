import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.ts";
import { logger } from "./lib/logger.ts";
import { errorHandler, notFound } from "./middleware/error-handler.ts";
import { healthRouter } from "./modules/health/health.routes.ts";
import cookieParser from "cookie-parser";
import { attachUser } from "./modules/auth/auth.middleware.ts";
import { authRouter } from "./modules/auth/auth.routes.ts";
import { productsRouter } from "./modules/products/products.routes.ts";
import { adminProductsRouter } from "./modules/products/products.admin.routes.ts";

export const app: Express = express();

app.use(pinoHttp({ logger }));
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(attachUser);

app.use((_req, res, next) => {
   res.setHeader("X-Pipeline-Check", "v1");
   next();
});

app.use("/api/v1/health", healthRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/products", productsRouter);
app.use("/api/v1/admin/products", adminProductsRouter);



app.use(notFound);
app.use(errorHandler)