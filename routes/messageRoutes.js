import express from 'express';
import {
  createMessage,
  createMessageForThread,
  createBulkMessages,
  getAllMessages,
  getMessagesByThread,
  getMessageById,
} from '../controllers/message.controller.js';

const router = express.Router();

// POST /api/messages
router.post('/', createMessage);

// POST /api/messages/thread/:threadId
router.post('/thread/:threadId', createMessageForThread);

// POST /api/messages/bulk?threadId=...
router.post('/bulk', createBulkMessages);

// GET /api/messages
router.get('/', getAllMessages);

// GET /api/messages/thread/:threadId
router.get('/thread/:threadId', getMessagesByThread);

// GET /api/messages/:id
router.get('/:id', getMessageById);

export default router;
