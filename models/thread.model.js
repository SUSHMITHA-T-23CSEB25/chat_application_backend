// models/thread.model.js
import mongoose from 'mongoose';

const threadSchema = new mongoose.Schema({
  contactName: {
    type: String,
    required: true
  },
  contactEmail: {
    type: String,
    required: false
  },
  contactImg: {
    type: String,
    default: '/default-profile.jpg'
  },
  isGroup: {
    type: Boolean,
    default: false
  },
  groupName: {
    type: String,
    required: function() { return this.isGroup; }
  },
  groupAdmin: {
    type: String,
    required: function() { return this.isGroup; }
  },
  members: [{
    type: String, // Use String instead of ObjectId
    required: true
  }],
  messages: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  }],
  userSpecific: [{
    userId: {
      type: String, // Use String instead of ObjectId
      required: true
    },
    isUnread: {
      type: Boolean,
      default: false
    },
    isFavourite: {
      type: Boolean,
      default: false
    }
  }]
}, {
  timestamps: true
});

const Thread = mongoose.model('Thread', threadSchema);
export default Thread;