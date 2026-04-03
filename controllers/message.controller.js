import mongoose from 'mongoose';
import Message from '../models/message.model.js';
import User from '../models/user.model.js'; // Add this to resolve sender name

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// ✅ Create a single text/media message
export const createMessage = async (req, res) => {
  try {
    const {
      threadId,
      sender, // sender name like "Sush"
      text = '',
      timestamp = new Date().toISOString(),
      image = '',
      video = '',
      audio = '',
      file = '',
    } = req.body;

    if (!threadId || !sender) {
      return res.status(400).json({ error: 'threadId and sender are required.' });
    }

    if (!isValidObjectId(threadId)) {
      return res.status(400).json({ error: 'Invalid threadId format.' });
    }

    const user = await User.findOne({ name: sender });
    if (!user) {
      return res.status(404).json({ error: `Sender "${sender}" not found.` });
    }

    const message = new Message({
      threadId,
      sender: user._id,
      text,
      timestamp,
      image,
      video,
      audio,
      file,
    });

    const saved = await message.save();
    return res.status(201).json(saved);
  } catch (err) {
    console.error('❌ createMessage error:', err.message);
    res.status(500).json({ error: 'Failed to create message', details: err.message });
  }
};

// ✅ Create a message in a specific thread
export const createMessageForThread = async (req, res) => {
  try {
    const { threadId } = req.params;
    const {
      sender,
      text = '',
      timestamp = new Date().toISOString(),
      image = '',
      video = '',
      audio = '',
      file = '',
    } = req.body;

    if (!sender || (!text && !image && !video && !audio && !file)) {
      return res.status(400).json({
        error: 'Sender and at least one message content (text/media) required.',
      });
    }

    if (!isValidObjectId(threadId)) {
      return res.status(400).json({ error: 'Invalid threadId format.' });
    }

    const user = await User.findOne({ name: sender });
    if (!user) {
      return res.status(404).json({ error: `Sender "${sender}" not found.` });
    }

    const message = new Message({
      threadId,
      sender: user._id,
      text,
      timestamp,
      image,
      video,
      audio,
      file,
    });

    const saved = await message.save();
    return res.status(201).json(saved);
  } catch (err) {
    console.error('❌ createMessageForThread error:', err.message);
    res.status(500).json({ error: 'Failed to create thread message', details: err.message });
  }
};

// ✅ Create bulk messages
export const createBulkMessages = async (req, res) => {
  try {
    const { threadId } = req.query;
    const messages = req.body;

    if (!threadId || !isValidObjectId(threadId)) {
      return res.status(400).json({ error: 'Valid threadId is required.' });
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages must be a non-empty array.' });
    }

    // Resolve each sender name to ObjectId
    const payload = await Promise.all(
      messages.map(async (msg) => {
        const user = await User.findOne({ name: msg.sender });
        if (!user) throw new Error(`Sender "${msg.sender}" not found.`);
        return {
          threadId,
          sender: user._id,
          text: msg.text || '',
          timestamp: msg.timestamp || new Date().toISOString(),
          image: msg.image || '',
          video: msg.video || '',
          audio: msg.audio || '',
          file: msg.file || '',
        };
      })
    );

    const result = await Message.insertMany(payload);
    return res.status(201).json(result);
  } catch (err) {
    console.error('❌ createBulkMessages error:', err.message);
    res.status(500).json({ error: 'Failed to insert messages', details: err.message });
  }
};

// ✅ Get all messages (sorted)
export const getAllMessages = async (req, res) => {
  try {
    const messages = await Message.find().sort({ timestamp: 1 });
    return res.status(200).json(messages);
  } catch (err) {
    console.error('❌ getAllMessages error:', err.message);
    res.status(500).json({ error: 'Failed to retrieve messages', details: err.message });
  }
};

// ✅ Get messages by thread ID
export const getMessagesByThread = async (req, res) => {
  try {
    const { threadId } = req.params;

    if (!isValidObjectId(threadId)) {
      return res.status(400).json({ error: 'Invalid threadId format.' });
    }

    const messages = await Message.find({ threadId }).sort({ timestamp: 1 });
    return res.status(200).json(messages);
  } catch (err) {
    console.error('❌ getMessagesByThread error:', err.message);
    res.status(500).json({ error: 'Failed to get thread messages', details: err.message });
  }
};

// ✅ Get a single message by ID
export const getMessageById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid message ID format.' });
    }

    const message = await Message.findById(id);

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    return res.status(200).json(message);
  } catch (err) {
    console.error('❌ getMessageById error:', err.message);
    res.status(500).json({ error: 'Failed to get message', details: err.message });
  }
};
