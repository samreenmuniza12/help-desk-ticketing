/**
 * Fills the database with a demo agent, a demo customer and sample tickets.
 * Run with: npm run seed
 * Safe to run more than once: demo tickets are replaced each time.
 */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { Comment } from "../models/Comment.js";
import { Ticket, type TicketPriority, type TicketStatus } from "../models/Ticket.js";
import { User } from "../models/User.js";

const DEMO_PASSWORD = "Helpdesk-demo-1";
const AGENT_EMAIL = "agent@helpdesk.demo";
const CUSTOMER_EMAIL = "customer@helpdesk.demo";

async function upsertUser(name: string, email: string, role: "agent" | "customer") {
  const password = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = await User.findOneAndUpdate(
    { email },
    { name, email, password, role },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  if (!user) throw new Error(`Could not create ${email}`);
  return user;
}

interface SeedTicket {
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigned: boolean;
  daysAgo: number;
  comments: Array<{ by: "agent" | "customer"; body: string }>;
}

const SAMPLE: SeedTicket[] = [
  {
    title: "VPN drops every 20 minutes",
    description: "Working from home. The VPN disconnects roughly every 20 minutes and I have to sign in again.",
    status: "resolved",
    priority: "high",
    assigned: true,
    daysAgo: 6,
    comments: [
      { by: "agent", body: "Can you tell me which client version you are on? Settings, then About." },
      { by: "customer", body: "Version 5.2.1 on Windows 11." },
      { by: "agent", body: "That version has a known keep-alive bug. I have pushed 5.3 to your machine. Restart and let me know." },
      { by: "customer", body: "Stable for two hours now. Thanks!" },
    ],
  },
  {
    title: "Cannot access the finance shared drive",
    description: "I get 'access denied' when opening the Q4 forecast folder. I could open it last week.",
    status: "in_progress",
    priority: "high",
    assigned: true,
    daysAgo: 2,
    comments: [
      { by: "agent", body: "Checking group membership now. It looks like you were removed during last week's clean-up." },
    ],
  },
  {
    title: "Request: second monitor for desk 14",
    description: "Approved by my manager. Looking for a 27 inch monitor and a DisplayPort cable.",
    status: "open",
    priority: "low",
    assigned: false,
    daysAgo: 1,
    comments: [],
  },
  {
    title: "Printer on floor 3 prints blank pages",
    description: "Every job comes out blank. Toner was replaced on Monday.",
    status: "open",
    priority: "medium",
    assigned: false,
    daysAgo: 1,
    comments: [{ by: "customer", body: "Still happening this morning." }],
  },
  {
    title: "Laptop battery drains in under an hour",
    description: "Three years old. Used to last a full day.",
    status: "closed",
    priority: "medium",
    assigned: true,
    daysAgo: 12,
    comments: [
      { by: "agent", body: "Battery health reports 38 percent. Replacement ordered." },
      { by: "customer", body: "Received and installed. Closing this one." },
    ],
  },
  {
    title: "Outlook calendar not syncing to phone",
    description: "Meetings created on my laptop do not appear on my phone.",
    status: "open",
    priority: "medium",
    assigned: false,
    daysAgo: 0,
    comments: [],
  },
];

async function main() {
  await connectDB();

  const agent = await upsertUser("Aoife Murphy", AGENT_EMAIL, "agent");
  const customer = await upsertUser("Conor Walsh", CUSTOMER_EMAIL, "customer");

  const old = await Ticket.find({ createdBy: customer._id }).select("_id");
  await Comment.deleteMany({ ticket: { $in: old.map((t) => t._id) } });
  await Ticket.deleteMany({ createdBy: customer._id });

  for (const sample of SAMPLE) {
    const createdAt = new Date(Date.now() - sample.daysAgo * 24 * 60 * 60 * 1000);
    const ticket = await Ticket.create({
      title: sample.title,
      description: sample.description,
      status: sample.status,
      priority: sample.priority,
      createdBy: customer._id,
      assignedTo: sample.assigned ? agent._id : null,
      commentCount: sample.comments.length,
      createdAt,
    });

    let offset = 1;
    for (const comment of sample.comments) {
      await Comment.create({
        ticket: ticket._id,
        author: comment.by === "agent" ? agent._id : customer._id,
        body: comment.body,
        createdAt: new Date(createdAt.getTime() + offset * 45 * 60 * 1000),
      });
      offset += 1;
    }
  }

  console.log(`Seeded ${SAMPLE.length} tickets.`);
  console.log(`Agent login:    ${AGENT_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`Customer login: ${CUSTOMER_EMAIL} / ${DEMO_PASSWORD}`);
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
