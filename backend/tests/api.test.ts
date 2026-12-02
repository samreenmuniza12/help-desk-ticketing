import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/db.js", () => ({ connectDB: vi.fn().mockResolvedValue(undefined) }));

import { createApp } from "../src/createApp.js";
import { User } from "../src/models/User.js";
import { signToken } from "../src/utils/token.js";

const app = createApp();

describe("public routes", () => {
  it("reports that the API is running", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.text).toContain("running");
  });

  it("answers the health check once the database is reachable", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", database: "connected" });
  });

  it("returns JSON for unknown routes", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.message).toContain("Route not found");
  });
});

describe("authentication", () => {
  it("rejects signup with an invalid body before touching the database", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "A", email: "bad", password: "123" });
    expect(res.status).toBe(400);
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  it("rejects login without a password", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "a@b.ie" });
    expect(res.status).toBe(400);
  });

  it("answers malformed JSON with a 400", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{not json");
    expect(res.status).toBe(400);
  });
});

describe("protected routes", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("blocks ticket requests without a token", async () => {
    const res = await request(app).get("/api/tickets");
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Not authorized, no token");
  });

  it("blocks ticket requests with a bad token", async () => {
    const res = await request(app).get("/api/tickets").set("Authorization", "Bearer nope");
    expect(res.status).toBe(401);
  });

  it("validates new tickets for a signed-in customer", async () => {
    const id = "64b7f0c2a1b2c3d4e5f60718";
    vi.spyOn(User, "findById").mockResolvedValue({ id, _id: id, role: "customer" } as never);

    const res = await request(app)
      .post("/api/tickets")
      .set("Authorization", `Bearer ${signToken(id)}`)
      .send({ title: "x" });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/at least 3 characters/);
  });

  it("keeps the agent list away from customers", async () => {
    const id = "64b7f0c2a1b2c3d4e5f60718";
    vi.spyOn(User, "findById").mockResolvedValue({ id, _id: id, role: "customer" } as never);

    const res = await request(app)
      .get("/api/users/agents")
      .set("Authorization", `Bearer ${signToken(id)}`);

    expect(res.status).toBe(403);
  });
});
