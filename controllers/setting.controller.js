// controllers/settings.controller.js
import Settings from '../models/setting.model.js';

// Create a single settings section
export const createSettingsSection = async (req, res) => {
  try {
    const { label, icon, isLogout, features } = req.body;

    const newSetting = new Settings({
      label,
      icon,
      isLogout: isLogout || false,
      features: features || [],
    });

    await newSetting.save();
    res.status(201).json({ message: 'Settings section created', data: newSetting });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Bulk insert settings (for seeding)
export const createBulkSettings = async (req, res) => {
  try {
    const settingsArray = Array.isArray(req.body) ? req.body : [];

    const inserted = await Settings.insertMany(settingsArray);
    res.status(201).json({ message: 'Bulk settings created', data: inserted });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Get all settings
export const getAllSettings = async (req, res) => {
  try {
    const settings = await Settings.find();
    res.status(200).json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
