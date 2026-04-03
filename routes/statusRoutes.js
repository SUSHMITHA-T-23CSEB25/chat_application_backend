import express from 'express';
import {
  createStatus,
  createBulkStatuses,
  getAllStatuses,
} from '../controllers/status.controller.js';

const router = express.Router();

// ✅ Create single status via JSON
router.post('/', createStatus);

// ✅ Bulk insert statuses via JSON
router.post('/bulk', createBulkStatuses);

// ✅ Get all statuses
router.get('/', getAllStatuses);

export default router;
