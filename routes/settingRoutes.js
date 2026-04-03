// routes/settingsRoutes.js
import express from 'express';
import {
  createSettingsSection,
  createBulkSettings,
  getAllSettings,
} from '../controllers/setting.controller.js';

const router = express.Router();

router.post('/', createSettingsSection);       // ➕ Single insert
router.post('/bulk', createBulkSettings);      // 🗂️  Bulk insert
router.get('/', getAllSettings);               // 📄 Get all

export default router;
