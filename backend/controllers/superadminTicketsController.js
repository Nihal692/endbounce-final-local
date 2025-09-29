// controllers/superadminTicketsController.js
import db from "../config/db.js";
// import sendMail from '../utils/sendMail.js';
import path from "path";
import { v4 as uuidv4 } from "uuid";
const uploadDir = path.resolve("uploads/ticket_replies");

export const getAllTicketsWithUser = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT tickets.*, users.first_name, users.last_name, users.email
      FROM tickets
      LEFT JOIN users ON tickets.user_id = users.id
      ORDER BY tickets.created_at DESC
    `);
    res.status(200).json(rows);
  } catch (err) {
    console.error("Error fetching tickets:", err);
    res.status(500).json({ message: "Error loading tickets" });
  }
};

export const getTicketMessagesById = async (req, res) => {
  try {
    const ticketId = req.params.id;
    const [messages] = await db.query(
      "SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY timestamp ASC",
      [ticketId]
    );
    // ✅ Normalize attachments so frontend always gets { url, name }
    const normalized = messages.map((m) => ({
      ...m,
      attachment: m.attachment
        ? { url: m.attachment, name: path.basename(m.attachment) }
        : null,
    }));
    res.status(200).json(normalized);
  } catch (err) {
    console.error("Error fetching messages:", err);
    res.status(500).json({ message: "Error loading messages" });
  }
};

export const replyToTicketAsSuperadmin = async (req, res) => {
  try {
    const ticketId = req.params.id;
    const { message } = req.body;
    const file = req.file;

    const [[ticket]] = await db.query(
      "SELECT user_id FROM tickets WHERE id = ?",
      [ticketId]
    );
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    const [[user]] = await db.query("SELECT email FROM users WHERE id = ?", [
      ticket.user_id,
    ]);
    if (!user) return res.status(404).json({ message: "User not found" });

    const sender = "support@endbounce.com";

    // ✅ Save reply message to database
    const messageId = uuidv4();
    const attachmentPath = file
      ? `/uploads/ticket_replies/${file.filename}`
      : null;
    await db.query(
      "INSERT INTO ticket_messages (ticket_id, message_id, sender, body, attachment, timestamp) VALUES (?, ?, ?, ?, ?, NOW())",
      [ticketId, messageId, sender, message, attachmentPath]
    );

    // ✅ No email is sent
    res.status(200).json({ message: "Reply saved successfully" });
  } catch (err) {
    console.error("Error replying to ticket:", err);
    res.status(500).json({ message: "Failed to save reply" });
  }
};

export const updateTicketStatus = async (req, res) => {
  try {
    const ticketId = req.params.id;
    const { status } = req.body;

    // Validate input
    if (!["Open", "Processing", "Closed"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    // Update the ticket's status
    const [result] = await db.query(
      "UPDATE tickets SET status = ? WHERE id = ?",
      [status, ticketId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    res.status(200).json({ message: "Ticket status updated successfully" });
  } catch (err) {
    console.error("Error updating ticket status:", err);
    res.status(500).json({ message: "Failed to update ticket status" });
  }
};
