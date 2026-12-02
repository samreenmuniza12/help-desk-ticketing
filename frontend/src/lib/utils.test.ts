import { describe, expect, it } from "vitest";
import { formatRelative, initials, ticketRef } from "./utils";

describe("ticketRef", () => {
  it("uses the last six characters in upper case", () => {
    expect(ticketRef("64b7f0c2a1b2c3d4e5f60718")).toBe("#F60718");
  });
});

describe("initials", () => {
  it("takes up to two initials", () => {
    expect(initials("Aoife Murphy")).toBe("AM");
    expect(initials("  conor  ")).toBe("C");
    expect(initials("Mary Jane Watson")).toBe("MJ");
  });

  it("never returns an empty string", () => {
    expect(initials("")).toBe("?");
  });
});

describe("formatRelative", () => {
  const now = new Date("2026-11-25T12:00:00Z").getTime();

  it("describes recent times in plain words", () => {
    expect(formatRelative("2026-11-25T11:59:50Z", now)).toBe("just now");
    expect(formatRelative("2026-11-25T11:30:00Z", now)).toBe("30 minutes ago");
    expect(formatRelative("2026-11-25T09:00:00Z", now)).toBe("3 hours ago");
    expect(formatRelative("2026-11-23T12:00:00Z", now)).toBe("2 days ago");
  });

  it("falls back to a date after a week", () => {
    expect(formatRelative("2026-10-01T12:00:00Z", now)).toMatch(/Oct/);
  });
});
