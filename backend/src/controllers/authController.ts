import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { loginSchema, registerSchema } from "../validators/schemas.js";
import { HttpError } from "../utils/errors.js";
import { roleForEmail } from "../utils/roles.js";
import { toPublicUser } from "../utils/serialize.js";
import { signToken } from "../utils/token.js";

export async function register(req: Request, res: Response) {
  const { name, email, password } = registerSchema.parse(req.body);

  if (await User.exists({ email })) {
    throw new HttpError(409, "An account with this email already exists");
  }

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashed, role: roleForEmail(email) });

  res.status(201).json({ token: signToken(user.id as string), user: toPublicUser(user) });
}

export async function login(req: Request, res: Response) {
  const { email, password } = loginSchema.parse(req.body);

  const user = await User.findOne({ email }).select("+password");
  const matches = user ? await bcrypt.compare(password, user.password) : false;

  if (!user || !matches) {
    throw new HttpError(401, "Invalid email or password");
  }

  // Promote when the email was added to AGENT_EMAILS later. Never demote automatically.
  if (user.role !== "agent" && roleForEmail(user.email) === "agent") {
    user.role = "agent";
    await user.save();
  }

  res.json({ token: signToken(user.id as string), user: toPublicUser(user) });
}

export function me(req: Request, res: Response) {
  res.json({ user: toPublicUser(currentUser(req)) });
}
