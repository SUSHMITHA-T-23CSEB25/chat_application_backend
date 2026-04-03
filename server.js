import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import http from 'http';
import { Server } from 'socket.io';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose'; // Import mongoose for ObjectId validation
import multer from 'multer';
import connectDB from './config/db.js';

// === Fix for __dirname in ES Modules ===
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// === Load environment variables ===
dotenv.config();

// === ROUTE IMPORTS ===
import authRoutes from './routes/authRoutes.js';
import callRoutes from './routes/callRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import settingRoutes from './routes/settingRoutes.js';
import statusRoutes from './routes/statusRoutes.js';
import threadRoutes from './routes/threadRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import userRoutes from './routes/userRoutes.js';

// === EXPRESS APP SETUP ===
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:3000'],
    credentials: true,
  },
});

// === CORS CONFIG ===
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5000'],
  credentials: true,
}));

// === MIDDLEWARES ===
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  console.log(`[${req.method}] ${req.originalUrl}`);
  next();
});

// === SERVE STATIC FILES ===
app.use('/images', express.static(path.join(__dirname, 'public', 'images')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// === Configure Multer for file uploads ===
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    // Create a unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: function (req, file, cb) {
    // Accept images, videos, audio, and documents
    if (file.mimetype.startsWith('image/') || 
        file.mimetype.startsWith('video/') || 
        file.mimetype.startsWith('audio/') ||
        file.mimetype === 'application/pdf' ||
        file.mimetype === 'application/msword' ||
        file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        file.mimetype === 'application/vnd.ms-excel' ||
        file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.mimetype === 'text/plain') {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// === API ROUTES ===
app.use('/api/auth', authRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/statuses', statusRoutes);
app.use('/api/threads', threadRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/users', userRoutes);

// === File Upload Endpoints ===
// For profile image upload
app.post('/api/upload/profile', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    if (!req.file.mimetype.startsWith('image/')) {
      return res.status(400).json({ error: 'Only image files are allowed' });
    }
    // Return the relative path
    const filePath = '/uploads/' + req.file.filename;
    res.status(200).json({ image: filePath });
  } catch (error) {
    console.error('Error uploading profile image:', error);
    res.status(500).json({ error: 'Failed to upload profile image' });
  }
});

// For group image upload
app.post('/api/upload/group', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    if (!req.file.mimetype.startsWith('image/')) {
      return res.status(400).json({ error: 'Only image files are allowed' });
    }
    // Return the relative path
    const filePath = '/uploads/' + req.file.filename;
    res.status(200).json({ image: filePath });
  } catch (error) {
    console.error('Error uploading group image:', error);
    res.status(500).json({ error: 'Failed to upload group image' });
  }
});

// For message file upload
app.post('/api/upload/message', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    // Determine file type and return appropriate response
    const fileType = req.file.mimetype.split('/')[0];
    const filePath = '/uploads/' + req.file.filename;
    
    let response = {};
    
    if (fileType === 'image') {
      response = { image: filePath };
    } else if (fileType === 'video') {
      response = { video: filePath };
    } else if (fileType === 'audio') {
      response = { audio: filePath };
    } else {
      // For documents and other files
      response = { 
        file: filePath,
        fileName: req.file.originalname,
        fileSize: req.file.size
      };
    }
    
    res.status(200).json(response);
  } catch (error) {
    console.error('Error uploading file:', error);
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

// === HEALTH CHECK ===
app.get('/', (req, res) => {
  res.send('✅ API Server is up and running!');
});

// === ERROR HANDLER ===
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.stack);
  res.status(500).json({ message: err.message || 'Something went wrong!' });
});

// === SOCKET.IO IMPLEMENTATION ===
const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);
  
  socket.on('userConnect', (userId, status) => {
    // Validate userId
    if (!userId || typeof userId !== 'string') {
      console.error('Invalid userId provided for userConnect');
      return;
    }
    
    // Validate status
    const userStatus = status || 'online';
    if (!['online', 'away', 'busy', 'offline', 'whatsup'].includes(userStatus)) {
      console.error('Invalid status provided for userConnect');
      return;
    }
    
    onlineUsers.set(userId, {
      socketId: socket.id,
      lastActive: Date.now(),
      status: userStatus
    });
    
    // Store userId in socket for easy access
    socket.userId = userId;
    
    io.emit('userOnline', {
      userId,
      isOnline: userStatus !== 'offline'
    });
    
    if (userStatus !== 'online') {
      io.emit('statusUpdate', { userId, status: userStatus });
    }
  });
  
  socket.on('joinRoom', (roomId) => {
    // Validate roomId
    if (!roomId || typeof roomId !== 'string') {
      console.error('Invalid roomId provided for joinRoom');
      return;
    }
    
    socket.join(roomId);
    console.log(`📥 Socket ${socket.id} joined room: ${roomId}`);
  });
  
  socket.on('sendMessage', async (msgData) => {
    // Validate message data
    if (!msgData || typeof msgData !== 'object') {
      console.error('Invalid message data provided');
      return;
    }
    
    if (!msgData.threadId || typeof msgData.threadId !== 'string') {
      console.error('Invalid or missing threadId in message data');
      return;
    }
    
    const roomId = msgData.threadId;
    console.log(`📨 Message in room ${roomId}:`, msgData);
    
    try {
      // Ensure senderId is available
      if (!msgData.senderId && socket.userId) {
        msgData.senderId = socket.userId;
      }
      
      // Validate senderId
      if (!msgData.senderId || typeof msgData.senderId !== 'string') {
        console.error('Invalid or missing senderId in message data');
        return;
      }
      
      // Validate sender name
      if (!msgData.sender || typeof msgData.sender !== 'string') {
        console.error('Invalid or missing sender in message data');
        return;
      }
      
      const message = await saveMessageToDB(msgData);
      io.to(roomId).emit('receiveMessage', {
        ...message,
        status: 'sent'
      });
      
      // Update unread count for all participants except sender
      await updateUnreadCount(roomId, msgData.senderId);
      
      setTimeout(() => {
        io.to(roomId).emit('messageStatus', {
          messageId: message._id,
          status: 'delivered'
        });
      }, 1000);
    } catch (error) {
      console.error('Error saving message:', error);
    }
  });
  
  socket.on('typing', (data) => {
    // Validate typing data
    if (!data || typeof data !== 'object') {
      console.error('Invalid typing data provided');
      return;
    }
    
    if (!data.threadId || typeof data.threadId !== 'string') {
      console.error('Invalid or missing threadId in typing data');
      return;
    }
    
    if (!data.userId || typeof data.userId !== 'string') {
      console.error('Invalid or missing userId in typing data');
      return;
    }
    
    const { threadId, userId } = data;
    socket.to(threadId).emit('typing', {
      userId,
      isTyping: true
    });
    
    setTimeout(() => {
      socket.to(threadId).emit('typing', {
        userId,
        isTyping: false
      });
    }, 3000);
  });
  
  socket.on('statusUpdate', (data) => {
    // Validate status update data
    if (!data || typeof data !== 'object') {
      console.error('Invalid status update data provided');
      return;
    }
    
    if (!data.userId || typeof data.userId !== 'string') {
      console.error('Invalid or missing userId in status update data');
      return;
    }
    
    if (!data.status || typeof data.status !== 'string') {
      console.error('Invalid or missing status in status update data');
      return;
    }
    
    const { userId, status } = data;
    
    // Validate status value
    if (!['online', 'away', 'busy', 'offline', 'whatsup'].includes(status)) {
      console.error('Invalid status value in status update data');
      return;
    }
    
    if (onlineUsers.has(userId)) {
      onlineUsers.set(userId, {
        ...onlineUsers.get(userId),
        status
      });
    }
    
    io.emit('statusUpdate', { userId, status });
  });
  
  socket.on('markMessagesSeen', async (data) => {
    // Validate markMessagesSeen data
    if (!data || typeof data !== 'object') {
      console.error('Invalid markMessagesSeen data provided');
      return;
    }
    
    if (!data.threadId || typeof data.threadId !== 'string') {
      console.error('Invalid or missing threadId in markMessagesSeen data');
      return;
    }
    
    if (!data.messageIds || !Array.isArray(data.messageIds)) {
      console.error('Invalid or missing messageIds in markMessagesSeen data');
      return;
    }
    
    // Validate each message ID
    const validMessageIds = data.messageIds.filter(id => 
      id && typeof id === 'string' && mongoose.Types.ObjectId.isValid(id)
    );
    
    if (validMessageIds.length === 0) {
      console.error('No valid message IDs in markMessagesSeen data');
      return;
    }
    
    const { threadId, messageIds: validIds } = data;
    await markMessagesAsSeen(validIds);
    
    // Emit status update for each message
    validIds.forEach(messageId => {
      io.to(threadId).emit('messageStatus', {
        messageId,
        status: 'seen'
      });
    });
  });
  
  socket.on('disconnect', () => {
    console.log(`❌ Client disconnected: ${socket.id}`);
    
    // Find and remove the user from onlineUsers
    for (const [userId, userInfo] of onlineUsers.entries()) {
      if (userInfo.socketId === socket.id) {
        onlineUsers.delete(userId);
        io.emit('userOnline', {
          userId,
          isOnline: false
        });
        break;
      }
    }
  });
});

// === HELPER FUNCTIONS ===
async function saveMessageToDB(msgData) {
  try {
    const Message = await import('../models/Message.js');
    
    // Validate required fields
    if (!msgData.threadId || typeof msgData.threadId !== 'string') {
      throw new Error('Valid threadId is required');
    }
    
    if (!msgData.sender || typeof msgData.sender !== 'string') {
      throw new Error('Valid sender is required');
    }
    
    // Create message object with all fields
    const messageData = {
      threadId: msgData.threadId,
      sender: msgData.sender,
      senderId: msgData.senderId || null,
      text: msgData.text || '',
      timestamp: new Date().toISOString(),
      status: 'sent'
    };
    
    // Add optional media fields if they exist
    if (msgData.image) messageData.image = msgData.image;
    if (msgData.video) messageData.video = msgData.video;
    if (msgData.audio) messageData.audio = msgData.audio;
    if (msgData.file) messageData.file = msgData.file;
    if (msgData.fileName) messageData.fileName = msgData.fileName;
    if (msgData.fileSize) messageData.fileSize = msgData.fileSize;
    
    const message = new Message.default(messageData);
    await message.save();
    return message;
  } catch (error) {
    console.error('Error saving message:', error);
    throw error;
  }
}

async function updateUnreadCount(threadId, senderId) {
  try {
    // Validate parameters
    if (!threadId || typeof threadId !== 'string') {
      console.error('Invalid threadId provided for updateUnreadCount');
      return;
    }
    
    if (!senderId || typeof senderId !== 'string') {
      console.error('Invalid senderId provided for updateUnreadCount');
      return;
    }
    
    const Thread = await import('../models/Thread.js');
    const thread = await Thread.default.findById(threadId);
    
    if (!thread) {
      console.error('Thread not found for updateUnreadCount');
      return;
    }
    
    // Initialize userSpecific array if not exists
    if (!thread.userSpecific) {
      thread.userSpecific = [];
    }
    
    // Update unread status for all members except sender
    thread.members.forEach(memberId => {
      if (memberId !== senderId) {
        const userSpecificIndex = thread.userSpecific.findIndex(
          us => us.userId.toString() === memberId.toString()
        );
        
        if (userSpecificIndex === -1) {
          // Add new userSpecific entry
          thread.userSpecific.push({
            userId: memberId,
            isUnread: true,
            isFavourite: false
          });
        } else {
          // Update existing entry
          thread.userSpecific[userSpecificIndex].isUnread = true;
        }
      }
    });
    
    await thread.save();
    
    // Emit update to the room
    io.to(threadId).emit('updateUnreadCount', {
      threadId,
      senderId,
      unread: true
    });
  } catch (error) {
    console.error('Error updating unread count:', error);
  }
}

async function markMessagesAsSeen(messageIds) {
  try {
    // Validate messageIds
    if (!messageIds || !Array.isArray(messageIds) || messageIds.length === 0) {
      console.error('Valid message IDs array is required for markMessagesAsSeen');
      return;
    }
    
    // Filter out invalid ObjectIds
    const validObjectIds = messageIds.filter(id => 
      id && typeof id === 'string' && mongoose.Types.ObjectId.isValid(id)
    );
    
    if (validObjectIds.length === 0) {
      console.error('No valid ObjectIds in markMessagesAsSeen');
      return;
    }
    
    const Message = await import('../models/Message.js');
    await Message.default.updateMany(
      { _id: { $in: validObjectIds } },
      { $set: { status: 'seen' } }
    );
    
    console.log('Marked messages as seen:', validObjectIds);
  } catch (error) {
    console.error('Error marking messages as seen:', error);
  }
}

// === START SERVER ===
const PORT = process.env.PORT || 5000;
const startServer = async () => {
  try {
    await connectDB();
    server.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  }
};

startServer();