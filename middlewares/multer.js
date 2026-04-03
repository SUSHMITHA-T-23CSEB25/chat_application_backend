// backend/middlewares/multer.js
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Decide folder based on file type
const getUploadFolder = (mimetype) => {
  if (mimetype.startsWith('image/')) return 'uploads/images';
  if (mimetype.startsWith('video/')) return 'uploads/videos';
  if (mimetype.startsWith('audio/')) return 'uploads/audio';
  return 'uploads/files';
};

// Configure disk storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const folder = getUploadFolder(file.mimetype);
    fs.mkdirSync(folder, { recursive: true });
    cb(null, folder);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const filename = Date.now() + '-' + Math.round(Math.random() * 1e9) + ext;
    cb(null, filename);
  },
});

// Export named upload
export const upload = multer({ storage });
