import mongoose from 'mongoose';
const featureSchema = new mongoose.Schema({
  title: String,
  description: String,
  hasNext: Boolean,
  toggle: Boolean,
  icon: String,
  link: String,
});
const settingsSchema = new mongoose.Schema({
  label: { type: String, required: true },
  icon: String,
  isLogout: { type: Boolean, default: false },
  features: [featureSchema],
});
const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;
