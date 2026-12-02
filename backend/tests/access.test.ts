import { describe, expect, it } from "vitest";
import { canAccessTicket } from "../src/utils/access.js";
import { escapeRegex } from "../src/utils/regex.js";
import { roleForEmail } from "../src/utils/roles.js";

describe("canAccessTicket", () => {
  const customer = { id: "u1", role: "customer" as const };
  const agent = { id: "u2", role: "agent" as const };

  it("lets customers open only their own tickets", () => {
    expect(canAccessTicket(customer, "u1")).toBe(true);
    expect(canAccessTicket(customer, "someone-else")).toBe(false);
    expect(canAccessTicket(customer, null)).toBe(false);
  });

  it("lets agents open every ticket", () => {
    expect(canAccessTicket(agent, "u1")).toBe(true);
    expect(canAccessTicket(agent, null)).toBe(true);
  });
});

describe("roleForEmail", () => {
  it("promotes emails from AGENT_EMAILS, ignoring case and spaces", () => {
    expect(roleForEmail("agent@example.com")).toBe("agent");
    expect(roleForEmail("  BOSS@Example.com ")).toBe("agent");
  });

  it("treats everyone else as a customer", () => {
    expect(roleForEmail("someone@example.com")).toBe("customer");
  });
});

describe("escapeRegex", () => {
  it("escapes characters that would change the pattern", () => {
    const pattern = new RegExp(escapeRegex("a.b (c)*"), "i");
    expect(pattern.test("A.B (C)*")).toBe(true);
    expect(pattern.test("axb (c)*")).toBe(false);
  });
});
