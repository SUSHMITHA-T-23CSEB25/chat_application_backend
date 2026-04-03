import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folderMap = {
      'image': 'uploads/images',
      'video': 'uploads/videos',
      'audio': 'uploads/audio',
      'file':'uploads/file'
    };

    const type = file.mimetype.split('/')[0];
    const folder = folderMap[type] || 'uploads/files';

    const fullPath = path.join(process.cwd(), folder);
    if (!fs.existsSync(fullPath)) fs.mkdirSync(fullPath, { recursive: true });

    cb(null, fullPath);
  },
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, unique);
  },
});

const upload = multer({ storage });

router.post('/message', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const relativePath = path.relative(path.join(process.cwd(), 'uploads'), req.file.path).replace(/\\/g, '/');
  const fileUrl = `/uploads/${relativePath}`;

  const fileType = req.file.mimetype.split('/')[0];
  const response = {};
  response[fileType === 'image' ? 'image' :
           fileType === 'video' ? 'video' :
           fileType === 'audio' ? 'audio' : 'file'] = fileUrl;

  return res.status(200).json(response);
});

export default router;
