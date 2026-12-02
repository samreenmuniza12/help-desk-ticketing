import { Router } from "express";
import {
  addComment,
  createTicket,
  deleteTicket,
  getTicket,
  listComments,
  listTickets,
  ticketStats,
  updateTicket,
} from "../controllers/ticketController.js";

const router = Router();

router.get("/", listTickets);
router.get("/stats", ticketStats);
router.post("/", createTicket);
router.get("/:id", getTicket);
router.patch("/:id", updateTicket);
router.delete("/:id", deleteTicket);
router.get("/:id/comments", listComments);
router.post("/:id/comments", addComment);

export default router;
