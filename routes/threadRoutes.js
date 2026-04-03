import express from 'express';
import {
  createThread,
  createGroupThread,
  createBulkThreads,
  getAllThreads,
  getAllGroupThreads,
  getThreadById,
  getGroupThreadById,
  getThreadsWithMessages,
  deleteThreadById,
  getGroupMembers  // ✅ Add this
} from '../controllers/thread.controller.js';

const router = express.Router();

router.post('/', createThread);
router.post('/group', createGroupThread);
router.post('/bulk', createBulkThreads);

router.get('/', getAllThreads);
router.get('/group/all', getAllGroupThreads);
router.get('/:id', getThreadById);
router.get('/group/:id', getGroupThreadById);
router.get('/:id/members', getGroupMembers); // ✅ Add this

router.get('/with/messages', getThreadsWithMessages);
router.delete('/:id', deleteThreadById);

export default router;
