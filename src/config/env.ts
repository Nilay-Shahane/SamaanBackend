import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, "MongoDB URI is required"),
  SESSION_SECRET: z
    .string()
    .min(6, "Session secret must be at least 6 characters"),
  CLIENT_ORIGIN: z.url().default("http://localhost:5173"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment configuration:");
  console.error(parsedEnv.error.issues);

  throw new Error("Environment validation failed");
}

export const env = parsedEnv.data;
