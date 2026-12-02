import type { Request, Response } from "express";
import mongoose from "mongoose";
import { currentUser } from "../middleware/auth.js";
import { Comment } from "../models/Comment.js";
import { Ticket, type TicketDoc, TICKET_STATUSES, type TicketStatus } from "../models/Ticket.js";
import { User, type UserDoc } from "../models/User.js";
import { canAccessTicket, isAgent } from "../utils/access.js";
import { HttpError } from "../utils/errors.js";
import { escapeRegex } from "../utils/regex.js";
import { toCommentDTO, toTicketDTO } from "../utils/serialize.js";
import {
  commentSchema,
  createTicketSchema,
  listTicketsQuery,
  updateTicketSchema,
} from "../validators/schemas.js";

const USER_FIELDS = "name email role";
const POPULATE_TICKET = [
  { path: "createdBy", select: USER_FIELDS },
  { path: "assignedTo", select: USER_FIELDS },
];

/** Customers get a 404 for tickets that are not theirs so ids cannot be probed. */
async function loadTicket(id: string, user: UserDoc): Promise<TicketDoc> {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Ticket not found");

  const ticket = await Ticket.findById(id).populate(POPULATE_TICKET);
  if (!ticket) throw new HttpError(404, "Ticket not found");

  const ownerId = ticket.createdBy ? String((ticket.createdBy as unknown as { _id: unknown })._id) : null;
  if (!canAccessTicket({ id: user.id as string, role: user.role }, ownerId)) {
    throw new HttpError(404, "Ticket not found");
  }
  return ticket;
}

export async function listTickets(req: Request, res: Response) {
  const user = currentUser(req);
  const query = listTicketsQuery.parse(req.query);
  const agent = isAgent(user);

  const filter: Record<string, unknown> = {};
  if (!agent) filter.createdBy = user._id;
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (agent && query.assigned === "me") filter.assignedTo = user._id;
  if (agent && query.assigned === "unassigned") filter.assignedTo = null;
  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), "i");
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate(POPULATE_TICKET),
    Ticket.countDocuments(filter),
  ]);

  res.json({
    items: tickets.map(toTicketDTO),
    total,
    page: query.page,
    pages: Math.max(1, Math.ceil(total / query.limit)),
    limit: query.limit,
  });
}

export async function ticketStats(req: Request, res: Response) {
  const user = currentUser(req);
  const agent = isAgent(user);

  const rows = await Ticket.aggregate<{ _id: TicketStatus; count: number }>([
    { $match: agent ? {} : { createdBy: user._id } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const stats = { total: 0, open: 0, in_progress: 0, resolved: 0, closed: 0, unassigned: 0 };
  for (const row of rows) {
    if (TICKET_STATUSES.includes(row._id)) {
      stats[row._id] = row.count;
      stats.total += row.count;
    }
  }

  if (agent) {
    stats.unassigned = await Ticket.countDocuments({
      assignedTo: null,
      status: { $in: ["open", "in_progress"] },
    });
  }

  res.json(stats);
}

export async function getTicket(req: Request, res: Response) {
  const ticket = await loadTicket(String(req.params.id), currentUser(req));
  res.json(toTicketDTO(ticket));
}

export async function createTicket(req: Request, res: Response) {
  const user = currentUser(req);
  const input = createTicketSchema.parse(req.body);

  const ticket = await Ticket.create({ ...input, createdBy: user._id });
  await ticket.populate(POPULATE_TICKET);

  res.status(201).json(toTicketDTO(ticket));
}

export async function updateTicket(req: Request, res: Response) {
  const user = currentUser(req);
  const input = updateTicketSchema.parse(req.body);
  const ticket = await loadTicket(String(req.params.id), user);

  if (isAgent(user)) {
    if (input.title !== undefined) ticket.title = input.title;
    if (input.description !== undefined) ticket.description = input.description;
    if (input.priority !== undefined) ticket.priority = input.priority;
    if (input.status !== undefined) ticket.status = input.status;

    if (input.assignedTo !== undefined) {
      if (input.assignedTo === null) {
        ticket.assignedTo = null;
      } else {
        const assignee = await User.findOne({ _id: input.assignedTo, role: "agent" });
        if (!assignee) throw new HttpError(400, "Tickets can only be assigned to agents");
        ticket.assignedTo = assignee._id;
      }
    } else if (input.status === "in_progress" && !ticket.assignedTo) {
      // Picking a ticket up means you own it.
      ticket.assignedTo = user._id;
    }
  } else {
    if (input.priority !== undefined || input.assignedTo !== undefined) {
      throw new HttpError(403, "Only support agents can change priority or assignee");
    }
    if (input.status !== undefined && input.status !== "closed") {
      throw new HttpError(403, "You can only close your own ticket");
    }
    if (input.title !== undefined) ticket.title = input.title;
    if (input.description !== undefined) ticket.description = input.description;
    if (input.status !== undefined) ticket.status = input.status;
  }

  await ticket.save();
  await ticket.populate(POPULATE_TICKET);
  res.json(toTicketDTO(ticket));
}

export async function deleteTicket(req: Request, res: Response) {
  const ticket = await loadTicket(String(req.params.id), currentUser(req));

  await Promise.all([ticket.deleteOne(), Comment.deleteMany({ ticket: ticket._id })]);
  res.json({ message: "Ticket deleted" });
}

export async function listComments(req: Request, res: Response) {
  const ticket = await loadTicket(String(req.params.id), currentUser(req));

  const comments = await Comment.find({ ticket: ticket._id })
    .sort({ createdAt: 1 })
    .populate("author", USER_FIELDS);

  res.json(comments.map(toCommentDTO));
}

export async function addComment(req: Request, res: Response) {
  const user = currentUser(req);
  const { body } = commentSchema.parse(req.body);
  const ticket = await loadTicket(String(req.params.id), user);

  const comment = await Comment.create({ ticket: ticket._id, author: user._id, body });
  await Ticket.updateOne({ _id: ticket._id }, { $inc: { commentCount: 1 } });
  await comment.populate("author", USER_FIELDS);

  res.status(201).json(toCommentDTO(comment));
}
