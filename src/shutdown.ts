import type { Server } from "node:http";
import mongoose from "mongoose";
const gracefulShutdown = (server: Server | undefined, signal: string): void => {
  console.log(`${signal} received. Starting graceful shutdown...`);

  server?.close(async (error) => {
    if (error) {
      console.error("Error closing HTTP server:", error);
      process.exitCode = 1;
    }

    try {
      await mongoose.disconnect();
      console.log("MongoDB disconnected successfully");

      console.log("Graceful shutdown complete");
    } catch (err) {
      console.error("Error disconnecting MongoDB:", err);
      process.exitCode = 1;
    }
  });
};

export default gracefulShutdown;
