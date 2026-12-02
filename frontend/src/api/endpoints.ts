import type {
  Paginated,
  Ticket,
  TicketComment,
  TicketPriority,
  TicketStats,
  TicketStatus,
  UserLite,
} from "../types";
import { request } from "./client";

interface AuthResponse {
  token: string;
  user: UserLite;
}

export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>("/auth/login", { method: "POST", body: { email, password } }),
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>("/auth/register", { method: "POST", body: { name, email, password } }),
  me: () => request<{ user: UserLite }>("/auth/me"),
};

export interface TicketQuery {
  status?: TicketStatus;
  priority?: TicketPriority;
  assigned?: "me" | "unassigned";
  q?: string;
  page?: number;
  limit?: number;
}

export interface TicketUpdate {
  title?: string;
  description?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  assignedTo?: string | null;
}

export const ticketsApi = {
  list: (query: TicketQuery) => request<Paginated<Ticket>>("/tickets", { query: { ...query } }),
  stats: () => request<TicketStats>("/tickets/stats"),
  get: (id: string) => request<Ticket>(`/tickets/${id}`),
  create: (input: { title: string; description: string; priority: TicketPriority }) =>
    request<Ticket>("/tickets", { method: "POST", body: input }),
  update: (id: string, input: TicketUpdate) =>
    request<Ticket>(`/tickets/${id}`, { method: "PATCH", body: input }),
  remove: (id: string) => request<{ message: string }>(`/tickets/${id}`, { method: "DELETE" }),
  comments: (id: string) => request<TicketComment[]>(`/tickets/${id}/comments`),
  addComment: (id: string, body: string) =>
    request<TicketComment>(`/tickets/${id}/comments`, { method: "POST", body: { body } }),
};

export const usersApi = {
  agents: () => request<UserLite[]>("/users/agents"),
};
