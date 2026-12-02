import { MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { cn, formatRelative, ticketRef } from "../lib/utils";
import type { Ticket } from "../types";
import { Avatar } from "./Avatar";
import { PRIORITY_META, PriorityLabel, StatusBadge } from "./badges";

export function TicketRow({ ticket, showRequester }: { ticket: Ticket; showRequester: boolean }) {
  const rail = PRIORITY_META[ticket.priority]?.rail ?? "bg-slate-300";

  return (
    <li>
      <Link
        to={`/tickets/${ticket.id}`}
        className="group relative flex items-start gap-4 px-5 py-4 hover:bg-slate-50 focus-visible:bg-slate-50"
      >
        <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", rail)} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="truncate font-semibold group-hover:text-brand-800">{ticket.title}</h3>
            <StatusBadge status={ticket.status} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-sm text-muted">
            <span className="tabular-nums">{ticketRef(ticket.id)}</span>
            <PriorityLabel priority={ticket.priority} />
            {showRequester && <span>Raised by {ticket.createdBy?.name ?? "a deleted user"}</span>}
            <span>{formatRelative(ticket.createdAt)}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-4 pt-0.5">
          {ticket.commentCount > 0 && (
            <span className="flex items-center gap-1 text-sm text-muted" title={`${ticket.commentCount} comments`}>
              <MessageSquare className="size-4" aria-hidden />
              <span className="tabular-nums">{ticket.commentCount}</span>
              <span className="sr-only">comments</span>
            </span>
          )}
          {ticket.assignedTo ? (
            <span title={`Assigned to ${ticket.assignedTo.name}`} className="flex items-center">
              <Avatar name={ticket.assignedTo.name} size="sm" />
              <span className="sr-only">Assigned to {ticket.assignedTo.name}</span>
            </span>
          ) : (
            <span className="hidden text-sm text-muted sm:inline">Unassigned</span>
          )}
        </div>
      </Link>
    </li>
  );
}
