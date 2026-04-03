import Status from '../models/status.model.js';

// ✅ Create a single status
const createStatus = async (req, res) => {
  try {
    const { name, type, media, time, viewed, isMyStatus = false } = req.body;

    if (!name || !type || !media || !time) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const newStatus = new Status({
      name,
      type, // should be 'image', 'video', or 'audio'
      media,
      time,
      viewed: viewed ?? false,
      isMyStatus,
    });

    await newStatus.save();
    res.status(201).json(newStatus);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// ✅ Bulk insert statuses (all from JSON body)
const createBulkStatuses = async (req, res) => {
  try {
    const inputArray = Array.isArray(req.body) ? req.body : [];

    if (inputArray.length === 0) {
      return res.status(400).json({ error: 'Input array cannot be empty' });
    }

    const validStatuses = inputArray.map((item) => ({
      name: item.name || 'Unknown',
      type: item.type, // 'image', 'video', or 'audio'
      media: item.media,
      time: item.time,
      viewed: item.viewed ?? false,
      isMyStatus: item.isMyStatus ?? false,
    }));

    const insertedStatuses = await Status.insertMany(validStatuses);
    res.status(201).json({
      message: 'Statuses inserted successfully',
      count: insertedStatuses.length,
      data: insertedStatuses,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// ✅ Get all statuses
const getAllStatuses = async (req, res) => {
  try {
    const statuses = await Status.find().sort({ createdAt: -1 });
    res.status(200).json(statuses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ✅ Export controller functions
export {
  createStatus,
  createBulkStatuses,
  getAllStatuses,
};
