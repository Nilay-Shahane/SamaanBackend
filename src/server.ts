import express from "express";
import helmet from "helmet";
import cors from "cors";
import type { Server } from "node:http";
import pinoHttp from "pino-http";
import { sessionMiddleware } from "./config/sessions";
import { env } from "./config/env";

import connectDB from "./config/database.js";
import healthRouter from "./routes/health.routes";
import authRouter from "./routes/user.routes";
import gracefulShutdown from "./shutdown";
import { apiLimiter, authLimiter } from "./middlewares/ratelimit.middleware";
import productRouter from "./routes/product.routes";
import cartRouter from "./routes/cart.routes";
import { isAuthenticated } from "./middlewares/auth.middleware";

const app = express();
app.set("trust proxy", 1); //In Render, it helps Express identify the original HTTPS connection and client IP, which is important for secure cookies and session management.
app.use(helmet());
app.use(
  cors({
    origin: [env.CLIENT_ORIGIN, "http://localhost:5173"],
    credentials: true,
  }),
);
app.use(express.json({ limit: "10kb" }));
app.use(
  pinoHttp({
    transport: {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:standard",
        ignore: "req",
      },
    },
  }),
);
app.use(sessionMiddleware);

app.use("/api", apiLimiter);

app.use("/health", healthRouter);
app.use("/api/auth", authLimiter, authRouter);
app.use("/api/products", productRouter);
app.use("/api/cart", isAuthenticated, cartRouter);

let server: Server | undefined;

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    server = app.listen(env.PORT, () => {
      console.log(`Server running on ${env.PORT}`);
    });
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

process.on("SIGTERM", () => gracefulShutdown(server, "SIGTERM"));
process.on("SIGINT", () => gracefulShutdown(server, "SIGINT"));
startServer();
