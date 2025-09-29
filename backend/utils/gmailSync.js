import { google } from 'googleapis';
import { getOAuthClient, loadToken } from './gmailAuth.js';
import mysql from 'mysql2/promise';

const syncEmails = async () => {
  const oAuth2Client = getOAuthClient();
  const token = loadToken();
  oAuth2Client.setCredentials(token);
  const gmail = google.gmail({ version: 'v1', auth: oAuth2Client });

  const db = await mysql.createConnection({
    host: 'bouncelessemail.com',
    user: 'root',
    password: '',
    database: 'verifier'
  });

  const res = await gmail.users.messages.list({
    userId: 'me',
    q: 'in:anywhere (from:support@endbounce.com OR to:support@endbounce.com) subject:"Ticket"',
    maxResults: 50
    });

  for (const msg of res.data.messages || []) {
    const full = await gmail.users.messages.get({
      userId: 'me',
      id: msg.id,
      format: 'full'
    });

    const headers = full.data.payload.headers;
    const subject = headers.find(h => h.name === 'Subject')?.value || '';
    const from = headers.find(h => h.name === 'From')?.value || '';
    const to = headers.find(h => h.name === 'To')?.value || '';
    const dateHeader = headers.find(h => h.name === 'Date')?.value;
    const timestamp = new Date(dateHeader);
    const threadId = full.data.threadId;
    const ticketIdHeader = headers.find(h => h.name === 'X-Ticket-ID')?.value;
    const messageId = full.data.id;

    // Extract plain text body
    let body = '';
    if (full.data.payload.parts) {
      const part = full.data.payload.parts.find(p => p.mimeType === 'text/plain');
      if (part?.body?.data) {
        body = Buffer.from(part.body.data, 'base64').toString('utf-8');
      }
    } else if (full.data.payload?.body?.data) {
      body = Buffer.from(full.data.payload.body.data, 'base64').toString('utf-8');
    }

    // Extract email from "From" header
    const fromEmail = from.match(/<(.+)>/)?.[1] || from;

    // ✅ 1. Try to extract Ticket ID from subject or body
    const ticketIdMatch = subject.match(/\[Ticket ID: (\d+)\]/i) || body.match(/\[Ticket ID: (\d+)\]/i);
    let ticketId;

    if (ticketIdHeader) {
    // Use custom header if available
    const [rows] = await db.execute('SELECT id FROM tickets WHERE id = ?', [ticketIdHeader]);
    if (rows.length > 0) {
        ticketId = rows[0].id;
    }
    }

    if (!ticketId) {
    // Fallback to thread ID
    const [rows] = await db.execute('SELECT id FROM tickets WHERE thread_id = ?', [threadId]);
    if (rows.length > 0) {
        ticketId = rows[0].id;
    }
    }

    // If still no match, create new ticket
    if (!ticketId) {
    const [userMatch] = await db.execute('SELECT id FROM users WHERE email = ?', [from]);
    const userId = userMatch.length > 0 ? userMatch[0].id : null;

    const [insertResult] = await db.execute(
        'INSERT INTO tickets (thread_id, subject, from_email, to_email, status, user_id) VALUES (?, ?, ?, ?, ?, ?)',
        [threadId, subject, from, to, 'open', userId]
    );
    ticketId = insertResult.insertId;
    }

    // ✅ 3. Insert message if not already inserted
    const [msgExists] = await db.execute(
      'SELECT id FROM ticket_messages WHERE message_id = ?',
      [messageId]
    );

    if (msgExists.length === 0) {
    await db.execute(
        'INSERT INTO ticket_messages (ticket_id, message_id, sender, body, timestamp) VALUES (?, ?, ?, ?, ?)',
        [ticketId, messageId, fromEmail, body, timestamp]
    );

    // ✅ Update last_message_id in the tickets table
    await db.execute(
        'UPDATE tickets SET last_message_id = ? WHERE id = ?',
        [messageId, ticketId]
    );
    }
  }

  console.log('✅ Email sync complete');
  await db.end();
};

export default syncEmails;
