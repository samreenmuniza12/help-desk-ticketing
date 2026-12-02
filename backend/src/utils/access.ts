import type { Role } from "../models/User.js";

interface Actor {
  id: string;
  role: Role;
}

export const isAgent = (actor: Pick<Actor, "role">): boolean => actor.role === "agent";

/** Agents can open every ticket. Customers can only open the ones they created. */
export function canAccessTicket(actor: Actor, ownerId: string | null): boolean {
  if (isAgent(actor)) return true;
  return ownerId !== null && ownerId === actor.id;
}
