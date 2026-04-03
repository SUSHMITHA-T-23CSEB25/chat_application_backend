import Thread from '../models/thread.model.js';
import Message from '../models/message.model.js';
import Status from '../models/status.model.js';
import Call from '../models/call.model.js';

const SERVER_URL = process.env.SERVER_URL || 'http://localhost:5000';

const modelMap = {
  thread: Thread,
  message: Message,
  status: Status,
  call: Call,
};

export const uploadMedia = (entityType) => async (req, res) => {
  try {
    const { id, callMode } = req.body;
    console.log('➡️ Upload Request Body:', req.body);
    console.log('➡️ Uploaded Files:', req.files);

    if (!id) return res.status(400).json({ error: 'Missing "id" in request body.' });

    const modelKey = entityType.toLowerCase();
    const Model = modelMap[modelKey];

    if (!Model) return res.status(400).json({ error: `Invalid entity: ${entityType}` });

    const makeUrl = (file) => {
      const safeFilename = encodeURIComponent(file.filename.replace(/\s+/g, '-'));
      return `${SERVER_URL}/uploads/${modelKey}/${safeFilename}`;
    };

    const imgUrls = (req.files?.img || []).map(makeUrl);
    const videoUrls = (req.files?.video || []).map(makeUrl);
    const audioUrls = (req.files?.audio || []).map(makeUrl);
    const fileUrls = (req.files?.file || []).map(makeUrl);

    const noFilesUploaded = !imgUrls.length && !videoUrls.length && !audioUrls.length && !fileUrls.length;
    if (noFilesUploaded) return res.status(400).json({ error: 'No valid media files uploaded.' });

    let update = {};

    switch (modelKey) {
      case 'message':
        if (imgUrls.length) update.image = imgUrls[0];
        if (videoUrls.length) update.video = videoUrls[0];
        if (audioUrls.length) update.audio = audioUrls[0];
        if (fileUrls.length) update.file = fileUrls[0];
        break;

      case 'call':
        if (imgUrls.length) update.avatar = imgUrls[0];
        const isVideo = (callMode || '').toLowerCase() === 'video';
        if (isVideo && videoUrls.length) update.mediaUrl = videoUrls[0];
        else if (!isVideo && audioUrls.length) update.mediaUrl = audioUrls[0];
        else if (videoUrls.length) update.mediaUrl = videoUrls[0];
        else if (audioUrls.length) update.mediaUrl = audioUrls[0];

        if (!update.mediaUrl) {
          return res.status(400).json({ error: 'No valid media file provided for call.' });
        }
        break;

      case 'status':
        if (imgUrls.length) {
          update.media = imgUrls[0];
          update.type = 'image';
        } else if (videoUrls.length) {
          update.media = videoUrls[0];
          update.type = 'video';
        } else if (audioUrls.length) {
          update.media = audioUrls[0];
          update.type = 'audio';
        } else if (fileUrls.length) {
          update.media = fileUrls[0];
          update.type = 'file';
        } else {
          return res.status(400).json({ error: 'No valid media file provided for status.' });
        }
        break;

      case 'thread': {
        const pushObj = {};
        const setObj = {};

        if (imgUrls.length) {
          setObj.contactImg = imgUrls[0]; // ✅ important for frontend
          pushObj.images = { $each: imgUrls };
        }
        if (videoUrls.length) pushObj.videos = { $each: videoUrls };
        if (audioUrls.length) pushObj.audios = { $each: audioUrls };
        if (fileUrls.length) pushObj.files = { $each: fileUrls };

        if (!Object.keys(pushObj).length && !Object.keys(setObj).length) {
          return res.status(400).json({ error: 'No valid media files for thread.' });
        }

        update = {};
        if (Object.keys(pushObj).length) update.$push = pushObj;
        if (Object.keys(setObj).length) update.$set = setObj;
        break;
      }

      default:
        return res.status(400).json({ error: 'Unsupported entity.' });
    }

    // Skip empty update for non-message entities
    if (!Object.keys(update).length && modelKey !== 'message') {
      return res.status(400).json({ error: 'No fields to update.' });
    }

    const updatedDoc = await Model.findByIdAndUpdate(id, update, { new: true });
    if (!updatedDoc) {
      return res.status(404).json({ error: `Document with ID ${id} not found.` });
    }

    return res.status(200).json({
      message: '✅ Media uploaded successfully.',
      data: updatedDoc,
      image: imgUrls.length ? imgUrls[0] : null // ✅ return image URL for frontend
    });

  } catch (err) {
    console.error('❌ Upload Error:', err);
    return res.status(500).json({ error: 'Internal server error.', details: err.message });
  }
};
