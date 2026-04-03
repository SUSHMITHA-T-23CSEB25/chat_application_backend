import express from 'express';
import {
  createCall,
  createBulkCalls,
  getAllCalls,
  getCallById,
  updateCall,
  deleteCall
} from '../controllers/call.controller.js';

const router = express.Router();

router.post('/', createCall);
router.post('/bulk', createBulkCalls);
router.get('/', getAllCalls);
router.get('/:id', getCallById);
router.put('/:id', updateCall);
router.delete('/:id', deleteCall);

export default router;
