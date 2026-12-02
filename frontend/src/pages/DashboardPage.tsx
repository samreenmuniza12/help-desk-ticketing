import { Inbox, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ticketsApi, type TicketQuery } from "../api/endpoints";
import { NewTicketModal } from "../components/NewTicketModal";
import { Pagination } from "../components/Pagination";
import { QueueOverview } from "../components/QueueOverview";
import { TicketRow } from "../components/TicketRow";
import { Button, ErrorNotice, Skeleton, inputClass } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { messageOf } from "../lib/utils";
import { PRIORITIES, STATUSES, type Paginated, type Ticket, type TicketPriority, type TicketStats, type TicketStatus } from "../types";

const PAGE_SIZE = 8;

function pick<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
  return allowed.includes(value as T) ? (value as T) : undefined;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const isAgent = user?.role === "agent";

  const status = pick<TicketStatus>(params.get("status"), STATUSES);
  const priority = pick<TicketPriority>(params.get("priority"), PRIORITIES);
  const assigned = isAgent ? pick(params.get("assigned"), ["me", "unassigned"] as const) : undefined;
  const q = params.get("q") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [search, setSearch] = useState(q);
  const debouncedSearch = useDebouncedValue(search, 300);

  const [data, setData] = useState<Paginated<Ticket> | null>(null);
  const [stats, setStats] = useState<TicketStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);

  const updateParams = useCallback(
    (changes: Record<string, string | undefined>, resetPage = true) => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          if (resetPage) next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  useEffect(() => {
    if (debouncedSearch !== q) updateParams({ q: debouncedSearch || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const query = useMemo<TicketQuery>(
    () => ({ status, priority, assigned, q: q || undefined, page, limit: PAGE_SIZE }),
    [status, priority, assigned, q, page],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([ticketsApi.list(query), ticketsApi.stats()])
      .then(([list, summary]) => {
        if (cancelled) return;
        setData(list);
        setStats(summary);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(messageOf(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query, reloadKey]);

  const hasFilters = Boolean(status || priority || assigned || q);
  const firstName = user?.name.split(" ")[0] ?? "";

  function clearFilters() {
    setSearch("");
    setParams({}, { replace: true });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{isAgent ? "Support queue" : `Hi ${firstName}, how can we help?`}</h1>
          <p className="mt-1 text-muted">
            {isAgent ? "Every request from across the company, newest first." : "Your requests to the support team."}
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="size-4" aria-hidden />
          New ticket
        </Button>
      </div>

      <QueueOverview
        stats={stats}
        activeStatus={status}
        onSelectStatus={(next) => updateParams({ status: next })}
        isAgent={Boolean(isAgent)}
        unassignedActive={assigned === "unassigned"}
        onToggleUnassigned={() => updateParams({ assigned: assigned === "unassigned" ? undefined : "unassigned" })}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or description"
            aria-label="Search tickets"
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          aria-label="Filter by priority"
          value={priority ?? ""}
          onChange={(e) => updateParams({ priority: e.target.value || undefined })}
          className={`${inputClass} w-auto`}
        >
          <option value="">Any priority</option>
          {PRIORITIES.map((value) => (
            <option key={value} value={value}>
              {value.charAt(0).toUpperCase() + value.slice(1)}
            </option>
          ))}
        </select>
        {isAgent && (
          <select
            aria-label="Filter by assignee"
            value={assigned ?? ""}
            onChange={(e) => updateParams({ assigned: e.target.value || undefined })}
            className={`${inputClass} w-auto`}
          >
            <option value="">Anyone</option>
            <option value="me">Assigned to me</option>
            <option value="unassigned">Unassigned</option>
          </select>
        )}
        {hasFilters && (
          <Button variant="ghost" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {error ? (
        <ErrorNotice message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : (
        <section aria-label="Tickets" aria-busy={loading}>
          {loading && !data ? (
            <div className="space-y-px overflow-hidden rounded-xl border border-line bg-white">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="space-y-2 px-5 py-4">
                  <Skeleton className="h-4 w-2/5" />
                  <Skeleton className="h-3 w-3/5" />
                </div>
              ))}
            </div>
          ) : data && data.items.length > 0 ? (
            <>
              <ul className={`divide-y divide-line overflow-hidden rounded-xl border border-line bg-white transition-opacity ${loading ? "opacity-60" : ""}`}>
                {data.items.map((ticket) => (
                  <TicketRow key={ticket.id} ticket={ticket} showRequester={Boolean(isAgent)} />
                ))}
              </ul>
              <Pagination
                page={data.page}
                pages={data.pages}
                total={data.total}
                limit={data.limit}
                onPage={(next) => updateParams({ page: next > 1 ? String(next) : undefined }, false)}
              />
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <Inbox className="mx-auto size-8 text-muted" aria-hidden />
              <h2 className="mt-3 text-lg font-semibold">{hasFilters ? "No tickets match these filters" : "No tickets yet"}</h2>
              <p className="mx-auto mt-1 max-w-sm text-muted">
                {hasFilters
                  ? "Try a different search or clear the filters to see everything."
                  : isAgent
                    ? "New requests will appear here as soon as someone raises them."
                    : "When something is not working, raise a ticket and the support team will pick it up."}
              </p>
              <div className="mt-5">
                {hasFilters ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  !isAgent && <Button onClick={() => setModalOpen(true)}>Raise your first ticket</Button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      <NewTicketModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(ticket) => {
          setModalOpen(false);
          toast.success("Ticket created");
          navigate(`/tickets/${ticket.id}`);
        }}
      />
    </div>
  );
}
