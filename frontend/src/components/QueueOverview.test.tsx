import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { TicketStats } from "../types";
import { QueueOverview } from "./QueueOverview";

const stats: TicketStats = { total: 10, open: 4, in_progress: 3, resolved: 2, closed: 1, unassigned: 2 };

function setup(overrides: Partial<React.ComponentProps<typeof QueueOverview>> = {}) {
  const onSelectStatus = vi.fn();
  const onToggleUnassigned = vi.fn();
  render(
    <QueueOverview
      stats={stats}
      onSelectStatus={onSelectStatus}
      isAgent={false}
      unassignedActive={false}
      onToggleUnassigned={onToggleUnassigned}
      {...overrides}
    />,
  );
  return { onSelectStatus, onToggleUnassigned };
}

describe("QueueOverview", () => {
  it("shows a count for every status", () => {
    setup();
    expect(screen.getByRole("button", { name: /4\s*Open/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /3\s*In progress/ })).toBeInTheDocument();
  });

  it("filters by status when a count is clicked", async () => {
    const { onSelectStatus } = setup();
    await userEvent.click(screen.getByRole("button", { name: /Resolved/ }));
    expect(onSelectStatus).toHaveBeenCalledWith("resolved");
  });

  it("clears the filter when the active status is clicked again", async () => {
    const { onSelectStatus } = setup({ activeStatus: "open" });
    await userEvent.click(screen.getByRole("button", { name: /Open/ }));
    expect(onSelectStatus).toHaveBeenCalledWith(undefined);
  });

  it("only shows the unassigned shortcut to agents", () => {
    setup();
    expect(screen.queryByText(/Show unassigned/)).not.toBeInTheDocument();
  });

  it("lets agents jump to unassigned tickets", async () => {
    const { onToggleUnassigned } = setup({ isAgent: true });
    await userEvent.click(screen.getByRole("button", { name: "Show unassigned" }));
    expect(onToggleUnassigned).toHaveBeenCalledOnce();
  });
});
