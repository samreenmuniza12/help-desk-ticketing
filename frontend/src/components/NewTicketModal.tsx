import { X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ticketsApi } from "../api/endpoints";
import { cn, messageOf } from "../lib/utils";
import { PRIORITIES, type Ticket, type TicketPriority } from "../types";
import { PRIORITY_META } from "./badges";
import { Button, inputClass } from "./ui";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (ticket: Ticket) => void;
}

export function NewTicketModal({ open, onClose, onCreated }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    titleRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (title.trim().length < 3) {
      setError("Give the ticket a title of at least 3 characters.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const ticket = await ticketsApi.create({ title: title.trim(), description: description.trim(), priority });
      setTitle("");
      setDescription("");
      setPriority("medium");
      onCreated(ticket);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="new-ticket-title" className="w-full max-w-lg rounded-t-2xl bg-white shadow-xl sm:rounded-xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="new-ticket-title" className="text-lg font-semibold">
            New ticket
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-muted hover:bg-slate-100">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
          <div>
            <label htmlFor="ticket-title" className="mb-1.5 block text-sm font-medium">
              What do you need help with?
            </label>
            <input
              ref={titleRef}
              id="ticket-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Short summary, for example: VPN keeps disconnecting"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="ticket-description" className="mb-1.5 block text-sm font-medium">
              Details
            </label>
            <textarea
              id="ticket-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              maxLength={5000}
              placeholder="What happened, what you expected, and anything you have already tried."
              className={inputClass}
            />
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">How urgent is it?</legend>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITIES.map((value) => (
                <label
                  key={value}
                  className={cn(
                    "cursor-pointer rounded-md border px-3 py-2 text-center text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-600",
                    priority === value ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line text-ink-soft hover:bg-slate-50",
                  )}
                >
                  <input
                    type="radio"
                    name="priority"
                    value={value}
                    checked={priority === value}
                    onChange={() => setPriority(value)}
                    className="sr-only"
                  />
                  {PRIORITY_META[value].label.replace(" priority", "")}
                </label>
              ))}
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-800">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Create ticket
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
