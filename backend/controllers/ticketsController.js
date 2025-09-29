// controllers/ticketsController.js
import db from "../config/db.js";
import { v4 as uuidv4 } from "uuid";
import path from "path";
// import sendMail from '../utils/sendMail.js';

export const createTicket = async (req, res) => {
  try {
    if (!req.session.user) {
      return res
        .status(403)
        .json({ success: false, message: "Unauthorized. Please log in." });
    }

    const { subject, message } = req.body;
    const userId = req.session.user.id;

    // 1) create ticket
    const [ticketResult] = await db.query(
      `INSERT INTO tickets (user_id, subject, status, created_at) 
       VALUES (?, ?, ?, NOW())`,
      [userId, subject, "Open"] // use capitalized status (matches your badge text)
    );
    const ticketId = ticketResult.insertId;

    // 2) first message with message_id
    const firstMsgId = uuidv4();
    const file = req.file;
    await db.query(
      `INSERT INTO ticket_messages (ticket_id, message_id, sender, body, attachment, timestamp) 
      VALUES (?, ?, ?, ?, ?, NOW())`,
      [
        ticketId,
        firstMsgId,
        req.session.user.email,
        message,
        file ? `ticket_attachments/${file.filename}` : null,
      ]
    );

    // 3) set last_message_id on ticket
    await db.query(`UPDATE tickets SET last_message_id = ? WHERE id = ?`, [
      firstMsgId,
      ticketId,
    ]);

    return res.status(200).json({
      success: true,
      message: "Ticket created successfully",
      ticketId,
    });
  } catch (error) {
    console.error("Error creating ticket:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to create ticket" });
  }
};

export const getTickets = async (req, res) => {
  try {
    const isSuperadmin = req.session.user.role === "superadmin";
    const userId = req.session.user.id;

    const sqlBase = `
      SELECT 
        t.id,
        t.user_id,
        t.subject,
        t.status,
        t.created_at,
        t.last_message_id,
        -- latest message body
        (
          SELECT tm.body 
          FROM ticket_messages tm 
          WHERE tm.ticket_id = t.id 
          ORDER BY tm.timestamp DESC 
          LIMIT 1
        ) AS latestMessageSnippet,
        -- last activity time for sorting/display
        COALESCE(
          (SELECT tm.timestamp 
           FROM ticket_messages tm 
           WHERE tm.ticket_id = t.id 
           ORDER BY tm.timestamp DESC 
           LIMIT 1),
          t.created_at
        ) AS updatedAt
      FROM tickets t
    `;

    const params = [];
    const where = isSuperadmin ? "" : "WHERE t.user_id = ?";
    if (!isSuperadmin) params.push(userId);

    const order = " ORDER BY updatedAt DESC";

    const [tickets] = await db.query(sqlBase + where + order, params);

    return res.status(200).json({ success: true, tickets });
  } catch (error) {
    console.error("Error fetching tickets:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to load tickets" });
  }
};

export const getMessagesForTicket = async (req, res) => {
  try {
    const ticketId = req.params.id;
    const [messages] = await db.query(
      "SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY timestamp ASC",
      [ticketId]
    );
    const normalized = messages.map((m) => ({
      ...m,
      attachment: m.attachment
        ? {
            url: `${process.env.BASE_URL}/uploads/${m.attachment}`,
            name: path.basename(m.attachment),
          }
        : null,
    }));
    res.status(200).json({ success: true, messages: normalized });
  } catch (error) {
    console.error("Error fetching messages:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to load messages" });
  }
};

export const updateTicketStatus = async (req, res) => {
  try {
    const ticketId = req.params.id;
    const { status } = req.body;
    await db.query("UPDATE tickets SET status = ? WHERE id = ?", [
      status,
      ticketId,
    ]);
    res.status(200).json({ success: true, message: "Status updated" });
  } catch (error) {
    console.error("Error updating ticket status:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to update status" });
  }
};

export const replyToTicket = async (req, res) => {
  try {
    const ticketId = req.params.id;
    const { message } = req.body;

    const messageId = uuidv4();

    const file = req.file;
    await db.query(
      `INSERT INTO ticket_messages (ticket_id, message_id, sender, body, attachment, timestamp)
      VALUES (?, ?, ?, ?, ?, NOW())`,
      [
        ticketId,
        messageId,
        "support@endbounce.com",
        message,
        file ? `ticket_replies/${file.filename}` : null,
      ]
    );

    await db.query(`UPDATE tickets SET last_message_id = ? WHERE id = ?`, [
      messageId,
      ticketId,
    ]);

    return res
      .status(200)
      .json({ success: true, message: "Reply sent successfully" });
  } catch (error) {
    console.error("Error replying to ticket:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to send reply" });
  }
};

export const getMyTickets = async (req, res) => {
  try {
    const userId = req.session.user?.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const [rows] = await db.execute("SELECT * FROM tickets WHERE user_id = ?", [
      userId,
    ]);
    res.json(rows);
  } catch (err) {
    console.error("Error fetching tickets:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const replyToTicketAsUser = async (req, res) => {
  try {
    const ticketId = req.params.id;
    const user = req.session.user;
    const message = req.body.message;

    if (!user || !message) {
      return res.status(400).json({
        success: false,
        message: "Missing user session or message body",
      });
    }

    const messageId = uuidv4();

    const file = req.file;
    await db.query(
      `INSERT INTO ticket_messages (ticket_id, message_id, sender, body, attachment, timestamp)
      VALUES (?, ?, ?, ?, ?, NOW())`,
      [
        ticketId,
        messageId,
        user.email,
        message,
        file ? `ticket_attachments/${file.filename}` : null,
      ]
    );

    await db.query(`UPDATE tickets SET last_message_id = ? WHERE id = ?`, [
      messageId,
      ticketId,
    ]);

    return res
      .status(200)
      .json({ success: true, message: "Reply saved successfully" });
  } catch (error) {
    console.error("❌ Error saving user reply:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to save reply" });
  }
};
