import mongoose from 'mongoose';
const callSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['incoming', 'outgoing', 'missed'],
    required: true
  },
  callMode: {
    type: String,
    enum: ['audio', 'video'],
    required: true
  },
  time: {
    type: String,
    required: true
  },
  missed: {
    type: Boolean,
    default: false
  },
  duration: {
    type: String,
    required: true
  },
  callStatus: {
    type: String,
    enum: ['connected', 'rejected', 'missed'],
    required: true
  },
  avatar: {
    type: String, 
    required: true
  },
  mediaUrl: {
    type: String, 
    required: true
  }
}, {
  timestamps: true
});
const Call = mongoose.model('Call', callSchema);
export default Call;
