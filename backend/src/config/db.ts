import mongoose from "mongoose";
import { env } from "./env.js";

let connecting: Promise<typeof mongoose> | null = null;

/**
 * Connects once and reuses the connection. Safe to call on every request,
 * which is what a serverless host such as Vercel needs.
 */
export async function connectDB(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  if (!connecting) {
    connecting = mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 8000,
    });
  }

  try {
    await connecting;
  } catch (error) {
    connecting = null;
    throw error;
  }
}
