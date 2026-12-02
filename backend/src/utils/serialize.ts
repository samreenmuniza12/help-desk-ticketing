import type { Types } from "mongoose";
import type { CommentDoc } from "../models/Comment.js";
import type { TicketDoc } from "../models/Ticket.js";
import type { Role, UserDoc } from "../models/User.js";

export interface UserLiteDTO {
  id: string;
  name: string;
  email: string;
  role: Role;
}

interface UserLike {
  _id: Types.ObjectId;
  name: string;
  email: string;
  role: Role;
}

/** Returns null when a populated user no longer exists (for example a deleted account). */
export function toUserLite(user: UserLike | null | undefined): UserLiteDTO | null {
  if (!user || typeof user !== "object" || !("name" in user)) return null;
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export function toPublicUser(user: UserDoc): UserLiteDTO {
  return {
    id: user.id as string,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

/** Expects createdBy and assignedTo to be populated. */
export function toTicketDTO(ticket: TicketDoc) {
  return {
    id: ticket.id as string,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status,
    priority: ticket.priority,
    commentCount: ticket.commentCount,
    createdBy: toUserLite(ticket.createdBy as unknown as UserLike | null),
    assignedTo: toUserLite(ticket.assignedTo as unknown as UserLike | null),
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}

/** Expects author to be populated. */
export function toCommentDTO(comment: CommentDoc) {
  return {
    id: comment.id as string,
    ticketId: comment.ticket.toString(),
    body: comment.body,
    author: toUserLite(comment.author as unknown as UserLike | null),
    createdAt: comment.createdAt,
  };
}
