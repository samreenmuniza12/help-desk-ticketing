import { cn } from "../lib/utils";
import { STATUSES, type TicketStats, type TicketStatus } from "../types";
import { STATUS_META } from "./badges";

interface Props {
  stats: TicketStats | null;
  activeStatus?: TicketStatus;
  onSelectStatus: (status: TicketStatus | undefined) => void;
  isAgent: boolean;
  unassignedActive: boolean;
  onToggleUnassigned: () => void;
}

/**
 * One proportional bar plus four counts. Each count filters the list below,
 * so the overview and the queue stay in step.
 */
export function QueueOverview({ stats, activeStatus, onSelectStatus, isAgent, unassignedActive, onToggleUnassigned }: Props) {
  const total = stats?.total ?? 0;

  return (
    <section aria-label="Queue overview" className="rounded-xl border border-line bg-white p-4 sm:p-5">
      <div className="flex h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden>
        {total > 0 &&
          STATUSES.map((status) => {
            const count = stats?.[status] ?? 0;
            return count > 0 ? (
              <div key={status} className={STATUS_META[status].bar} style={{ width: `${(count / total) * 100}%` }} />
            ) : null;
          })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-1 sm:grid-cols-4">
        {STATUSES.map((status) => {
          const active = activeStatus === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectStatus(active ? undefined : status)}
              className={cn(
                "rounded-lg border px-3 py-2 text-left transition-colors",
                active ? "border-brand-600 bg-brand-50" : "border-transparent hover:bg-slate-50",
              )}
            >
              <span className="block text-2xl font-semibold tabular-nums">{stats ? stats[status] : "–"}</span>
              <span className="flex items-center gap-1.5 text-sm text-muted">
                <span aria-hidden className={cn("size-2 rounded-full", STATUS_META[status].dot)} />
                {STATUS_META[status].label}
              </span>
            </button>
          );
        })}
      </div>

      {isAgent && stats && (
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
          <span className="text-muted">
            <span className="font-semibold tabular-nums text-ink">{stats.unassigned}</span> waiting for someone to pick them up
          </span>
          <button
            type="button"
            aria-pressed={unassignedActive}
            onClick={onToggleUnassigned}
            className="font-semibold text-brand-700 underline-offset-2 hover:underline"
          >
            {unassignedActive ? "Show all" : "Show unassigned"}
          </button>
        </div>
      )}
    </section>
  );
}
