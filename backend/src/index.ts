import express from "express";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { createApp } from "./createApp.js";

const app = express();
createApp(app);

// On Vercel the platform runs the exported app. Locally we start our own server.
if (!process.env.VERCEL) {
  connectDB()
    .then(() => console.log("MongoDB connected"))
    .catch((error: Error) => console.error("MongoDB connection error:", error.message));

  app.listen(env.PORT, () => {
    console.log(`API listening on http://localhost:${env.PORT}`);
  });
}

export default app;
