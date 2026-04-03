import Call from '../models/call.model.js';

// Create a single call
export const createCall = async (req, res) => {
  try {
    const {
      name,
      type,
      callMode,
      time,
      missed,
      duration,
      callStatus,
      avatar,
      mediaUrl
    } = req.body;

    const newCall = new Call({
      name,
      type,
      callMode,
      time,
      missed,
      duration,
      callStatus,
      avatar,
      mediaUrl
    });

    await newCall.save();
    res.status(201).json(newCall);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Create multiple calls
export const createBulkCalls = async (req, res) => {
  try {
    const callData = Array.isArray(req.body) ? req.body : [];

    const validCalls = callData.map(call => ({
      name: call.name,
      type: call.type,
      callMode: call.callMode,
      time: call.time,
      missed: call.missed,
      duration: call.duration,
      callStatus: call.callStatus,
      avatar: call.avatar,
      mediaUrl: call.mediaUrl
    }));

    const insertedCalls = await Call.insertMany(validCalls);
    res.status(201).json(insertedCalls);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Get all calls (sorted by latest first)
export const getAllCalls = async (req, res) => {
  try {
    const calls = await Call.find().sort({ createdAt: -1 });
    res.status(200).json(calls);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get single call by ID
export const getCallById = async (req, res) => {
  try {
    const call = await Call.findById(req.params.id);
    if (!call) return res.status(404).json({ message: 'Call not found' });

    res.status(200).json(call);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update call by ID
export const updateCall = async (req, res) => {
  try {
    const updatedCall = await Call.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedCall) return res.status(404).json({ message: 'Call not found' });

    res.status(200).json(updatedCall);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Delete call by ID
export const deleteCall = async (req, res) => {
  try {
    const deletedCall = await Call.findByIdAndDelete(req.params.id);
    if (!deletedCall) return res.status(404).json({ message: 'Call not found' });

    res.status(200).json({ message: 'Call deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
