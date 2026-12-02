import { cn } from "../lib/utils";
import type { TicketPriority, TicketStatus } from "../types";

export const STATUS_META: Record<TicketStatus, { label: string; badge: string; dot: string; bar: string }> = {
  open: { label: "Open", badge: "bg-sky-100 text-sky-900", dot: "bg-sky-500", bar: "bg-sky-500" },
  in_progress: { label: "In progress", badge: "bg-amber-100 text-amber-900", dot: "bg-amber-500", bar: "bg-amber-400" },
  resolved: { label: "Resolved", badge: "bg-emerald-100 text-emerald-900", dot: "bg-emerald-500", bar: "bg-emerald-500" },
  closed: { label: "Closed", badge: "bg-slate-200 text-slate-700", dot: "bg-slate-500", bar: "bg-slate-400" },
};

export const PRIORITY_META: Record<TicketPriority, { label: string; text: string; rail: string }> = {
  low: { label: "Low priority", text: "text-slate-600", rail: "bg-slate-300" },
  medium: { label: "Medium priority", text: "text-amber-700", rail: "bg-amber-400" },
  high: { label: "High priority", text: "text-rose-700", rail: "bg-rose-500" },
};

export function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status as TicketStatus];
  if (!meta) {
    return <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">{status}</span>;
  }
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", meta.badge)}>
      <span aria-hidden className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

export function PriorityLabel({ priority }: { priority: string }) {
  const meta = PRIORITY_META[priority as TicketPriority];
  return <span className={cn("text-xs font-medium", meta?.text ?? "text-slate-600")}>{meta?.label ?? priority}</span>;
}
