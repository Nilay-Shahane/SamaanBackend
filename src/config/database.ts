import mongoose from "mongoose";
import { env } from "./env.js";

const MAX_RETRIES = 3;
const INITIAL_DELAY = 1000;

const db = mongoose.connection;
db.on("connected", () => {
  console.log("MongoDB connected");
});

db.on("disconnected", () => {
  console.warn("MongoDB disconnected");
});

db.on("reconnected", () => {
  console.log("MongoDB reconnected");
});

db.on("error", (error) => {
  console.error("MongoDB connection error:", error);
});

const connectDB = async (): Promise<void> => {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      await mongoose.connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
        minPoolSize: 2,
        maxPoolSize: 10,
        //#TODO review these options
      });

      console.log("MongoDB connected successfully");
      return;
    } catch (error) {
      console.error(`MongoDB connection attempt ${attempt} failed`);

      if (attempt === MAX_RETRIES) {
        throw new Error("MongoDB connection failed after maximum retries", {
          cause: error,
        });
      }
      const delay = (INITIAL_DELAY * Math.pow(2, attempt - 1))+(Math.random()*500);
      console.log(`Retrying in ${delay / 1000} seconds`);

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

export default connectDB;
