import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export function signToken(userId: string): string {
  return jwt.sign({ id: userId }, env.JWT_SECRET, { expiresIn: "7d" });
}

/** Returns the user id stored in the token, or null if the token is invalid or expired. */
export function verifyToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (typeof payload === "object" && payload !== null && "id" in payload) {
      return String(payload.id);
    }
    return null;
  } catch {
    return null;
  }
}
