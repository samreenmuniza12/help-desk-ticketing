import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, request, setUnauthorizedHandler, tokenStore } from "./client";

function respond(status: number, body: unknown) {
  return Promise.resolve(new Response(body === null ? "" : JSON.stringify(body), { status }));
}

describe("request", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    setUnauthorizedHandler(null);
    vi.unstubAllGlobals();
  });

  it("sends the saved token and skips empty query values", async () => {
    tokenStore.set("abc123");
    fetchMock.mockReturnValue(respond(200, { ok: true }));

    await request("/tickets", { query: { status: "open", q: "", page: 2 } });

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/tickets");
    expect(url.searchParams.get("status")).toBe("open");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.has("q")).toBe(false);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer abc123");
  });

  it("sends JSON bodies with a content type", async () => {
    fetchMock.mockReturnValue(respond(201, { id: "1" }));
    await request("/tickets", { method: "POST", body: { title: "Hello" } });

    const [, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ title: "Hello" }));
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("throws the message the API sent", async () => {
    fetchMock.mockReturnValue(respond(409, { message: "An account with this email already exists" }));
    await expect(request("/auth/register", { method: "POST", body: {} })).rejects.toMatchObject({
      status: 409,
      message: "An account with this email already exists",
    });
  });

  it("explains network failures in plain words", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const error = await request("/tickets").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).message).toMatch(/Cannot reach the server/);
  });

  it("signs the user out when a saved token is rejected", async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    tokenStore.set("expired");
    fetchMock.mockReturnValue(respond(401, { message: "Not authorized, invalid or expired token" }));

    await expect(request("/tickets")).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("does not sign out on a failed login attempt", async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockReturnValue(respond(401, { message: "Invalid email or password" }));

    await expect(request("/auth/login", { method: "POST", body: {} })).rejects.toThrow("Invalid email or password");
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
