import { agentEmails } from "../config/env.js";
import type { Role } from "../models/User.js";

/** Emails listed in AGENT_EMAILS become agents. Everyone else is a customer. */
export function roleForEmail(email: string): Role {
  return agentEmails.includes(email.trim().toLowerCase()) ? "agent" : "customer";
}
