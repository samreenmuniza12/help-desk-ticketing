import { ArrowLeft, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ticketsApi, usersApi, type TicketUpdate } from "../api/endpoints";
import { ApiError } from "../api/client";
import { Avatar } from "../components/Avatar";
import { PRIORITY_META, STATUS_META, PriorityLabel, StatusBadge } from "../components/badges";
import { Button, ErrorNotice, Skeleton, inputClass } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDate, formatRelative, messageOf, ticketRef } from "../lib/utils";
import { PRIORITIES, STATUSES, type Ticket, type TicketComment, type TicketPriority, type TicketStatus, type UserLite } from "../types";

function Property({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-sm">{children}</dd>
    </div>
  );
}

export default function TicketDetailPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const isAgent = user?.role === "agent";

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<TicketComment[]>([]);
  const [agents, setAgents] = useState<UserLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; notFound: boolean } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [saving, setSaving] = useState(false);
  const [reply, setReply] = useState("");
  const [posting, setPosting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([ticketsApi.get(id), ticketsApi.comments(id), isAgent ? usersApi.agents() : Promise.resolve([])])
      .then(([loadedTicket, loadedComments, loadedAgents]) => {
        if (cancelled) return;
        setTicket(loadedTicket);
        setComments(loadedComments);
        setAgents(loadedAgents);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError({ message: messageOf(err), notFound: err instanceof ApiError && err.status === 404 });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, isAgent, reloadKey]);

  const save = useCallback(
    async (changes: TicketUpdate, successMessage: string) => {
      setSaving(true);
      try {
        setTicket(await ticketsApi.update(id, changes));
        toast.success(successMessage);
      } catch (err) {
        toast.error(messageOf(err));
      } finally {
        setSaving(false);
      }
    },
    [id, toast],
  );

  async function handleReply(event: FormEvent) {
    event.preventDefault();
    if (!reply.trim()) return;
    setPosting(true);
    try {
      const created = await ticketsApi.addComment(id, reply.trim());
      setComments((current) => [...current, created]);
      setTicket((current) => (current ? { ...current, commentCount: current.commentCount + 1 } : current));
      setReply("");
    } catch (err) {
      toast.error(messageOf(err));
    } finally {
      setPosting(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await ticketsApi.remove(id);
      toast.success("Ticket deleted");
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(messageOf(err));
      setDeleting(false);
    }
  }

  const back = (
    <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-brand-800">
      <ArrowLeft className="size-4" aria-hidden />
      All tickets
    </Link>
  );

  if (loading) {
    return (
      <div className="space-y-6">
        {back}
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="space-y-6">
        {back}
        {error?.notFound ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h1 className="text-lg font-semibold">We could not find that ticket</h1>
            <p className="mt-1 text-muted">It may have been deleted, or it belongs to someone else.</p>
          </div>
        ) : (
          <ErrorNotice message={error?.message ?? "Unknown error"} onRetry={() => setReloadKey((k) => k + 1)} />
        )}
      </div>
    );
  }

  const isOwner = ticket.createdBy?.id === user?.id;
  const canDelete = isAgent || isOwner;

  return (
    <div className="space-y-6">
      {back}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="space-y-8">
          <header>
            <p className="text-sm tabular-nums text-muted">{ticketRef(ticket.id)}</p>
            <h1 className="mt-1 text-2xl font-bold leading-snug tracking-tight">{ticket.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <StatusBadge status={ticket.status} />
              <PriorityLabel priority={ticket.priority} />
            </div>
          </header>

          <section aria-label="Description" className="rounded-xl border border-line bg-white p-5">
            {ticket.description ? (
              <p className="max-w-prose whitespace-pre-wrap leading-relaxed">{ticket.description}</p>
            ) : (
              <p className="text-muted">No description was added.</p>
            )}
          </section>

          <section aria-labelledby="conversation">
            <h2 id="conversation" className="text-lg font-semibold">
              Conversation
            </h2>

            {comments.length === 0 ? (
              <p className="mt-3 text-muted">
                {isAgent ? "No replies yet. Say hello to the requester." : "No replies yet. The support team will respond here."}
              </p>
            ) : (
              <ol className="mt-4 space-y-5">
                {comments.map((comment) => {
                  const fromAgent = comment.author?.role === "agent";
                  return (
                    <li key={comment.id} className="flex gap-3">
                      <Avatar name={comment.author?.name ?? "Deleted user"} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm">
                          <span className="font-semibold">{comment.author?.name ?? "Deleted user"}</span>
                          <span className="ml-2 text-muted">{fromAgent ? "Support agent" : "Requester"}</span>
                          <span className="ml-2 text-muted" title={formatDate(comment.createdAt)}>
                            {formatRelative(comment.createdAt)}
                          </span>
                        </p>
                        <p
                          className={`mt-1 max-w-prose whitespace-pre-wrap rounded-lg border px-3.5 py-2.5 leading-relaxed ${
                            fromAgent ? "border-brand-100 bg-brand-50" : "border-line bg-white"
                          }`}
                        >
                          {comment.body}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            <form onSubmit={handleReply} className="mt-6">
              <label htmlFor="reply" className="mb-1.5 block text-sm font-medium">
                Add a comment
              </label>
              <textarea
                id="reply"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder={isAgent ? "Ask a question or share what you found." : "Add more detail or answer a question."}
                className={inputClass}
              />
              <div className="mt-2 flex justify-end">
                <Button type="submit" loading={posting} disabled={!reply.trim()}>
                  Post comment
                </Button>
              </div>
            </form>
          </section>
        </div>

        <aside aria-label="Ticket details" className="h-fit space-y-5 rounded-xl border border-line bg-white p-5">
          <h2 className="text-lg font-semibold">Details</h2>
          <dl className="space-y-4">
            <Property label="Status">
              {isAgent ? (
                <select
                  aria-label="Status"
                  value={ticket.status}
                  disabled={saving}
                  onChange={(e) => save({ status: e.target.value as TicketStatus }, "Status updated")}
                  className={inputClass}
                >
                  {STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {STATUS_META[value].label}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="space-y-2">
                  <StatusBadge status={ticket.status} />
                  {ticket.status !== "closed" && (
                    <div>
                      <Button variant="secondary" disabled={saving} onClick={() => save({ status: "closed" }, "Ticket closed")}>
                        Close this ticket
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </Property>

            <Property label="Priority">
              {isAgent ? (
                <select
                  aria-label="Priority"
                  value={ticket.priority}
                  disabled={saving}
                  onChange={(e) => save({ priority: e.target.value as TicketPriority }, "Priority updated")}
                  className={inputClass}
                >
                  {PRIORITIES.map((value) => (
                    <option key={value} value={value}>
                      {PRIORITY_META[value].label}
                    </option>
                  ))}
                </select>
              ) : (
                <PriorityLabel priority={ticket.priority} />
              )}
            </Property>

            <Property label="Assigned to">
              {isAgent ? (
                <select
                  aria-label="Assigned to"
                  value={ticket.assignedTo?.id ?? ""}
                  disabled={saving}
                  onChange={(e) => save({ assignedTo: e.target.value || null }, e.target.value ? "Ticket assigned" : "Ticket unassigned")}
                  className={inputClass}
                >
                  <option value="">Unassigned</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                      {agent.id === user?.id ? " (you)" : ""}
                    </option>
                  ))}
                </select>
              ) : ticket.assignedTo ? (
                <span className="flex items-center gap-2">
                  <Avatar name={ticket.assignedTo.name} size="sm" />
                  {ticket.assignedTo.name}
                </span>
              ) : (
                <span className="text-muted">Not assigned yet</span>
              )}
            </Property>

            <Property label="Raised by">
              {ticket.createdBy ? (
                <span className="flex items-center gap-2">
                  <Avatar name={ticket.createdBy.name} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate">{ticket.createdBy.name}</span>
                    {isAgent && <span className="block truncate text-muted">{ticket.createdBy.email}</span>}
                  </span>
                </span>
              ) : (
                <span className="text-muted">A deleted user</span>
              )}
            </Property>

            <Property label="Created">{formatDate(ticket.createdAt)}</Property>
            <Property label="Last updated">{formatRelative(ticket.updatedAt)}</Property>
          </dl>

          {canDelete && (
            <div className="border-t border-line pt-4">
              {confirmingDelete ? (
                <div className="space-y-2">
                  <p className="text-sm">Delete this ticket and its comments? This cannot be undone.</p>
                  <div className="flex gap-2">
                    <Button variant="danger" loading={deleting} onClick={handleDelete}>
                      Delete ticket
                    </Button>
                    <Button variant="ghost" disabled={deleting} onClick={() => setConfirmingDelete(false)}>
                      Keep it
                    </Button>
                  </div>
                </div>
              ) : (
                <Button variant="ghost" className="text-rose-700 hover:bg-rose-50" onClick={() => setConfirmingDelete(true)}>
                  <Trash2 className="size-4" aria-hidden />
                  Delete ticket
                </Button>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
