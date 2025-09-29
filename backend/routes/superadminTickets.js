import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

import {
  getAllTicketsWithUser,
  getTicketMessagesById,
  replyToTicketAsSuperadmin,
  updateTicketStatus
} from '../controllers/superadminTicketsController.js';

import requireAuth from '../middleware/requireAuth.js';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const uploadDir = path.join(__dirname, '../uploads/ticket_replies');

// ✅ Ensure upload folder exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// ✅ Multer setup
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${unique}-${file.originalname}`);
  }
});
const upload = multer({ storage });

// ✅ Protected routes
router.use(requireAuth);
router.get('/tickets', getAllTicketsWithUser);
router.get('/tickets/:id/messages', getTicketMessagesById);
router.post('/tickets/:id/reply', upload.single('file'), replyToTicketAsSuperadmin);
router.patch('/tickets/:id/status', updateTicketStatus);

export default router;
