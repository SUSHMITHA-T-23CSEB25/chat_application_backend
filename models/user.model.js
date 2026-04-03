// models/user.model.js
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  profilePic: {
    type: String,
    default: '/default-profile.jpg'
  },
  status: {
    type: String,
    enum: ['online', 'away', 'busy', 'offline', 'whatsup'],
    default: 'offline'
  }
}, {
  timestamps: true
});

const User = mongoose.model('User', userSchema);
export default User;