import type { NextFunction, Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { protect, requireRole } from "../src/middleware/auth.js";
import { User } from "../src/models/User.js";
import { HttpError } from "../src/utils/errors.js";
import { signToken } from "../src/utils/token.js";

function fakeReq(authorization?: string): Request {
  return { headers: authorization ? { authorization } : {} } as unknown as Request;
}

describe("protect", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects requests without a token", async () => {
    const next = vi.fn();
    await expect(protect(fakeReq(), {} as Response, next as NextFunction)).rejects.toMatchObject({
      status: 401,
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects a token that was not signed by this server", async () => {
    const next = vi.fn();
    await expect(
      protect(fakeReq("Bearer not.a.token"), {} as Response, next as NextFunction),
    ).rejects.toBeInstanceOf(HttpError);
  });

  it("loads the user and calls next for a valid token", async () => {
    const user = { id: "64b7f0c2a1b2c3d4e5f60718", role: "customer" };
    vi.spyOn(User, "findById").mockResolvedValue(user as never);

    const req = fakeReq(`Bearer ${signToken(user.id)}`);
    const next = vi.fn();
    await protect(req, {} as Response, next as NextFunction);

    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalledOnce();
  });

  it("rejects a valid token whose user was deleted", async () => {
    vi.spyOn(User, "findById").mockResolvedValue(null as never);
    const req = fakeReq(`Bearer ${signToken("64b7f0c2a1b2c3d4e5f60718")}`);
    await expect(protect(req, {} as Response, vi.fn() as NextFunction)).rejects.toMatchObject({
      status: 401,
    });
  });
});

describe("requireRole", () => {
  it("blocks customers from agent-only routes", () => {
    const req = { user: { role: "customer" } } as unknown as Request;
    expect(() => requireRole("agent")(req, {} as Response, vi.fn())).toThrowError(
      expect.objectContaining({ status: 403 }),
    );
  });

  it("lets agents through", () => {
    const req = { user: { role: "agent" } } as unknown as Request;
    const next = vi.fn();
    requireRole("agent")(req, {} as Response, next);
    expect(next).toHaveBeenCalledOnce();
  });
});
