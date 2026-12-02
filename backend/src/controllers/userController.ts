import type { Request, Response } from "express";
import { User } from "../models/User.js";
import { toUserLite } from "../utils/serialize.js";

export async function listAgents(_req: Request, res: Response) {
  const agents = await User.find({ role: "agent" }).sort({ name: 1 });
  res.json(agents.map((agent) => toUserLite(agent)));
}
