import mongoose from 'mongoose';
const statusSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['image', 'video', 'audio'],
    required: true,
  },
  media: {
    type: String, 
    required: true,
  },
  time: {
    type: String,
    required: true,
  },
  viewed: {
    type: Boolean,
    default: false,
  },
  isMyStatus: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});
const Status = mongoose.model('Status', statusSchema);
export default Status;
