import type { Request, RequestHandler } from "express";
import { User, type Role, type UserDoc } from "../models/User.js";
import type {} from "../types/express.js";
import { HttpError } from "../utils/errors.js";
import { verifyToken } from "../utils/token.js";

/** Requires a valid "Authorization: Bearer <token>" header and loads the user. */
export const protect: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    throw new HttpError(401, "Not authorized, no token");
  }

  const userId = verifyToken(header.slice("Bearer ".length).trim());
  if (!userId) {
    throw new HttpError(401, "Not authorized, invalid or expired token");
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new HttpError(401, "Not authorized, user no longer exists");
  }

  req.user = user;
  next();
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new HttpError(403, "You do not have permission to do that");
    }
    next();
  };

/** Returns the logged-in user. Only call this after `protect` has run. */
export function currentUser(req: Request): UserDoc {
  if (!req.user) throw new HttpError(401, "Not authorized, no token");
  return req.user;
}
