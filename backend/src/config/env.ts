import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  AGENT_EMAILS: z.string().default(""),
  CLIENT_URL: z.string().default(""),
  EXPOSE_ERRORS: z.string().default("false"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration. ${problems}`);
}

const splitList = (value: string): string[] =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export const env = parsed.data;
export const agentEmails = splitList(env.AGENT_EMAILS).map((e) => e.toLowerCase());
export const clientOrigins = splitList(env.CLIENT_URL).map((o) => o.replace(/\/$/, ""));
export const exposeErrors = env.EXPOSE_ERRORS === "true";
