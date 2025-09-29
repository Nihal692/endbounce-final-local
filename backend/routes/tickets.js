// routes/tickets.js
import express from 'express';
import {
  createTicket,
  getTickets,
  getMessagesForTicket,
  updateTicketStatus,
  replyToTicket,
  getMyTickets,
  replyToTicketAsUser
} from '../controllers/ticketsController.js';
import multer from 'multer';

const router = express.Router();
const replyUpload = multer({ dest: 'uploads/ticket_replies/' });
// Create a new support ticket
const upload = multer({ dest: 'uploads/ticket_attachments/' });
router.post('/create', upload.single('file'), createTicket);

// Get all tickets for the logged-in user or all if superadmin
router.get('/list', getTickets);

// Get messages for a specific ticket
router.get('/:id/messages', getMessagesForTicket);

// Update ticket status (Open, Closed, Processing)
router.put('/:id/status', updateTicketStatus);

// Optional: Superadmin replies via dashboard
router.post('/:id/reply', replyToTicket);

router.get('/my-tickets', getMyTickets);
router.post('/:id/reply-user', replyUpload.single('file'), replyToTicketAsUser);

export default router;