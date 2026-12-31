import mongoose from "mongoose";
import { Redis } from "ioredis";

export const redis = new Redis(process.env.REDIS_URL!, {
  retryStrategy: (attempt) => Math.min(500 * 2 ** (attempt - 1), 10_000),
});

export async function connectDatabases() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("MongoDB connected");
  } catch (error) {
    console.error("Database connection failed:", (error as Error).message);
    process.exit(1);
  }
}

export async function disconnectDatabases() {
  await mongoose.disconnect();
  await redis.quit();
}
