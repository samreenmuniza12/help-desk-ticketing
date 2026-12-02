import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: {
      NODE_ENV: "test",
      MONGO_URI: "mongodb://127.0.0.1:27017/helpdesk-test",
      JWT_SECRET: "test-secret-test-secret-123456",
      AGENT_EMAILS: "agent@example.com, boss@example.com",
    },
  },
});
