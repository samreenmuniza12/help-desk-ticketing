export type Role = "customer" | "agent";
export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type TicketPriority = "low" | "medium" | "high";

export interface UserLite {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  commentCount: number;
  createdBy: UserLite | null;
  assignedTo: UserLite | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketComment {
  id: string;
  ticketId: string;
  body: string;
  author: UserLite | null;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
  limit: number;
}

export interface TicketStats {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
  unassigned: number;
}

export const STATUSES: TicketStatus[] = ["open", "in_progress", "resolved", "closed"];
export const PRIORITIES: TicketPriority[] = ["low", "medium", "high"];
