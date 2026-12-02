import { describe, expect, it } from "vitest";
import {
  commentSchema,
  createTicketSchema,
  listTicketsQuery,
  loginSchema,
  registerSchema,
  updateTicketSchema,
} from "../src/validators/schemas.js";

describe("registerSchema", () => {
  it("normalises the email and accepts a valid payload", () => {
    const result = registerSchema.parse({
      name: "  Aoife Murphy ",
      email: "  Aoife@Example.COM ",
      password: "supersecret",
    });
    expect(result.email).toBe("aoife@example.com");
    expect(result.name).toBe("Aoife Murphy");
  });

  it("rejects short passwords and bad emails", () => {
    expect(registerSchema.safeParse({ name: "Ann", email: "ann@example.com", password: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ name: "Ann", email: "not-an-email", password: "supersecret" }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires a password", () => {
    expect(loginSchema.safeParse({ email: "a@b.ie", password: "" }).success).toBe(false);
  });
});

describe("createTicketSchema", () => {
  it("applies defaults", () => {
    const result = createTicketSchema.parse({ title: "Printer jam" });
    expect(result.priority).toBe("medium");
    expect(result.description).toBe("");
  });

  it("rejects unknown priorities and tiny titles", () => {
    expect(createTicketSchema.safeParse({ title: "ab" }).success).toBe(false);
    expect(createTicketSchema.safeParse({ title: "Printer jam", priority: "urgent" }).success).toBe(false);
  });
});

describe("updateTicketSchema", () => {
  it("needs at least one field", () => {
    expect(updateTicketSchema.safeParse({}).success).toBe(false);
  });

  it("allows unassigning with null and rejects malformed ids", () => {
    expect(updateTicketSchema.safeParse({ assignedTo: null }).success).toBe(true);
    expect(updateTicketSchema.safeParse({ assignedTo: "123" }).success).toBe(false);
    expect(updateTicketSchema.safeParse({ assignedTo: "64b7f0c2a1b2c3d4e5f60718" }).success).toBe(true);
  });

  it("only accepts known statuses", () => {
    expect(updateTicketSchema.safeParse({ status: "resolved" }).success).toBe(true);
    expect(updateTicketSchema.safeParse({ status: "in progress" }).success).toBe(false);
  });
});

describe("listTicketsQuery", () => {
  it("coerces paging values from strings", () => {
    const result = listTicketsQuery.parse({ page: "2", limit: "25" });
    expect(result).toMatchObject({ page: 2, limit: 25 });
  });

  it("caps the page size", () => {
    expect(listTicketsQuery.safeParse({ limit: "500" }).success).toBe(false);
  });
});

describe("commentSchema", () => {
  it("rejects empty comments", () => {
    expect(commentSchema.safeParse({ body: "   " }).success).toBe(false);
    expect(commentSchema.safeParse({ body: "Restarted, still broken." }).success).toBe(true);
  });
});
