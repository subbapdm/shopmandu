import { z } from "zod";

const envSchema = z.object({
   NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
   PORT: z.coerce.number().int().positive().default(5000),
   CLIENT_URL: z.url(),
   LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "silent"]).default("info"),
   DATABASE_URL: z.url(),
});

const parsed = envSchema.safeParse(process.env);

if(!parsed.success){
   console.error("Invalid environment variables:\n" + z.prettifyError(parsed.error));
   process.exit(1);
}

export const env = parsed.data;