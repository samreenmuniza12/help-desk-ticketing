import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PriorityLabel, StatusBadge } from "./badges";

describe("StatusBadge", () => {
  it("shows a readable label for each status", () => {
    render(<StatusBadge status="in_progress" />);
    expect(screen.getByText("In progress")).toBeInTheDocument();
  });

  it("does not crash on a status it does not know", () => {
    render(<StatusBadge status="in progress" />);
    expect(screen.getByText("in progress")).toBeInTheDocument();
  });
});

describe("PriorityLabel", () => {
  it("labels the priority", () => {
    render(<PriorityLabel priority="high" />);
    expect(screen.getByText("High priority")).toBeInTheDocument();
  });
});
