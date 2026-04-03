import Thread from '../models/thread.model.js';
import Message from '../models/message.model.js';
import User from '../models/user.model.js';
import mongoose from 'mongoose';

// Helper function to validate ObjectId
const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// ✅ Create a new individual thread
export const createThread = async (req, res) => {
  try {
    const { contactName, contactEmail, contactImg, isGroup = false, members } = req.body;
    
    // Validate required fields
    if (!contactName || !contactEmail || !contactImg || !members || !Array.isArray(members) || members.length < 2) {
      return res.status(400).json({ 
        error: 'All fields (name, email, image, members) are required for contact thread.' 
      });
    }
    
    // Validate all member IDs
    for (const memberId of members) {
      if (!memberId || typeof memberId !== 'string') {
        return res.status(400).json({ 
          error: 'Invalid member ID. All member IDs must be strings.' 
        });
      }
    }
    
    // Check if thread already exists between these users
    const existingThread = await Thread.findOne({
      members: { $all: members, $size: members.length },
      isGroup: false
    });
    
    if (existingThread) {
      return res.status(409).json({ 
        error: 'Thread already exists between these users',
        data: existingThread
      });
    }
    
    // Ensure image path is properly formatted
    let formattedImage = contactImg;
    if (contactImg && !contactImg.startsWith('http') && !contactImg.startsWith('/')) {
      formattedImage = `/${contactImg}`;
    }
    
    const newThread = new Thread({
      contactName,
      contactEmail,
      contactImg: formattedImage,
      isGroup,
      members,
      isUnread: false,
      isFavourite: false
    });
    
    await newThread.save();
    res.status(201).json({
      message: 'Thread created successfully',
      data: newThread,
    });
  } catch (error) {
    console.error('Error creating thread:', error);
    res.status(500).json({ error: error.message || 'Error creating thread' });
  }
};

// ✅ Create a group thread
export const createGroupThread = async (req, res) => {
  try {
    const { groupName, groupAdmin, members, contactImg } = req.body;
    
    // Validate required fields
    if (!groupName || !groupAdmin || !members || !Array.isArray(members) || members.length < 2) {
      return res.status(400).json({
        error: 'Group name, admin, and at least 2 members are required to create a group.'
      });
    }
    
    // Validate all member IDs
    for (const memberId of members) {
      if (!memberId || typeof memberId !== 'string') {
        return res.status(400).json({ 
          error: 'Invalid member ID. All member IDs must be strings.' 
        });
      }
    }
    
    // Ensure image path is properly formatted
    let formattedImage = contactImg || '/group-default.png';
    if (contactImg && !contactImg.startsWith('http') && !contactImg.startsWith('/')) {
      formattedImage = `/${contactImg}`;
    }
    
    const newGroup = new Thread({
      contactName: groupName,
      contactImg: formattedImage,
      isGroup: true,
      groupName,
      groupAdmin,
      members,
      isUnread: false,
      isFavourite: false
    });
    
    await newGroup.save();
    res.status(201).json({
      message: 'Group created successfully',
      data: newGroup,
    });
  } catch (error) {
    console.error('Error creating group:', error);
    res.status(500).json({ error: error.message || 'Error creating group thread' });
  }
};

// ✅ Bulk insert threads
export const createBulkThreads = async (req, res) => {
  try {
    const threads = req.body;
    
    if (!Array.isArray(threads) || threads.length === 0) {
      return res.status(400).json({ 
        error: 'Request body must be a non-empty array of threads.' 
      });
    }
    
    // Add default values to each thread and format image paths
    const threadsWithDefaults = threads.map(thread => {
      let formattedImage = thread.contactImg;
      if (thread.contactImg && !thread.contactImg.startsWith('http') && !thread.contactImg.startsWith('/')) {
        formattedImage = `/${thread.contactImg}`;
      }
      
      return {
        ...thread,
        contactImg: formattedImage || '/default-profile.jpg',
        isUnread: false,
        isFavourite: false
      };
    });
    
    const result = await Thread.insertMany(threadsWithDefaults);
    res.status(201).json({ 
      message: 'Threads inserted successfully', 
      data: result 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ✅ Get all threads with last message and user-specific data
export const getAllThreads = async (req, res) => {
  try {
    const userId = req.headers['user-id'];
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    // Find threads where the user is a member
    const threads = await Thread.find({ members: userId });
    
    // Get threads with last message and user-specific data
    const threadsWithDetails = await Promise.all(
      threads.map(async (thread) => {
        // Get last message for this thread
        const lastMessage = await Message.findOne({ threadId: thread._id })
          .sort({ timestamp: -1 })
          .select('text timestamp sender');
        
        // Get user-specific data for this thread
        const userSpecificData = thread.userSpecific?.find(
          us => us.userId.toString() === userId
        ) || { isUnread: false, isFavourite: false };
        
        return {
          ...thread.toObject(),
          lastMessage: lastMessage ? lastMessage.text : 'No messages yet',
          lastMessageTimestamp: lastMessage ? lastMessage.timestamp : null,
          isUnread: userSpecificData.isUnread,
          isFavourite: userSpecificData.isFavourite
        };
      })
    );
    
    res.status(200).json(threadsWithDetails);
  } catch (error) {
    console.error('Error fetching threads:', error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ Get all group threads only
export const getAllGroupThreads = async (req, res) => {
  try {
    const userId = req.headers['user-id'];
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const groupThreads = await Thread.find({ 
      isGroup: true,
      members: userId
    });
    
    res.status(200).json(groupThreads);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ✅ Get thread by ID with messages
export const getThreadById = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate thread ID
    if (!id || !isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid thread ID' });
    }
    
    const thread = await Thread.findById(id)
      .populate({
        path: 'messages',
        options: { sort: { timestamp: 1 } },
        populate: {
          path: 'sender',
          select: 'name profilePic'
        }
      });
    
    if (!thread) {
      return res.status(404).json({ error: 'Thread not found' });
    }
    
    res.status(200).json(thread);
  } catch (error) {
    console.error('Error fetching thread by ID:', error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ Get group thread by ID
export const getGroupThreadById = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate thread ID
    if (!id || !isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid thread ID' });
    }
    
    const groupThread = await Thread.findOne({ 
      _id: id, 
      isGroup: true 
    }).populate('members', 'name email profilePic');
    
    if (!groupThread) {
      return res.status(404).json({ error: 'Group thread not found' });
    }
    
    res.status(200).json(groupThread);
  } catch (error) {
    console.error('Error fetching group thread by ID:', error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ Get all threads with messages populated
export const getThreadsWithMessages = async (req, res) => {
  try {
    const threadsWithMessages = await Thread.find()
      .populate({
        path: 'messages',
        options: { sort: { timestamp: 1 } },
        populate: {
          path: 'sender',
          select: 'name profilePic'
        }
      });
    
    res.status(200).json(threadsWithMessages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ✅ Delete thread by ID (also deletes messages)
export const deleteThreadById = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate thread ID
    if (!id || !isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid thread ID' });
    }
    
    const thread = await Thread.findByIdAndDelete(id);
    
    if (!thread) {
      return res.status(404).json({ error: 'Thread not found' });
    }
    
    // Delete all messages associated with the thread
    await Message.deleteMany({ threadId: id });
    
    res.status(200).json({ 
      message: 'Thread and its messages deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting thread:', error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ Get group members by thread ID
export const getGroupMembers = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate thread ID
    if (!id || !isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid thread ID' });
    }
    
    const thread = await Thread.findById(id)
      .populate('members', 'name email profilePic status');
    
    if (!thread || !thread.isGroup) {
      return res.status(404).json({ error: 'Group thread not found' });
    }
    
    res.status(200).json({ members: thread.members });
  } catch (error) {
    console.error('Error fetching group members:', error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ Update thread (add/remove members, change name, etc.)
export const updateThread = async (req, res) => {
  try {
    const { id } = req.params;
    const { contactName, contactImg, members, groupName } = req.body;
    
    // Validate thread ID
    if (!id || !isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid thread ID' });
    }
    
    const thread = await Thread.findById(id);
    
    if (!thread) {
      return res.status(404).json({ error: 'Thread not found' });
    }
    
    // Update thread fields
    if (contactName) thread.contactName = contactName;
    
    // Format image path if provided
    if (contactImg) {
      if (!contactImg.startsWith('http') && !contactImg.startsWith('/')) {
        thread.contactImg = `/${contactImg}`;
      } else {
        thread.contactImg = contactImg;
      }
    }
    
    if (members) {
      // Validate all member IDs
      if (!Array.isArray(members)) {
        return res.status(400).json({ error: 'Members must be an array' });
      }
      
      for (const memberId of members) {
        if (!memberId || typeof memberId !== 'string') {
          return res.status(400).json({ 
            error: 'Invalid member ID. All member IDs must be strings.' 
          });
        }
      }
      
      thread.members = members;
    }
    
    if (groupName && thread.isGroup) thread.groupName = groupName;
    
    await thread.save();
    
    res.status(200).json({
      message: 'Thread updated successfully',
      data: thread
    });
  } catch (error) {
    console.error('Error updating thread:', error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ Mark thread as read/unread
export const markThreadAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, isRead } = req.body;
    
    // Validate thread ID
    if (!id || !isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid thread ID' });
    }
    
    // Validate user ID
    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    
    const thread = await Thread.findById(id);
    
    if (!thread) {
      return res.status(404).json({ error: 'Thread not found' });
    }
    
    // Initialize userSpecific array if not exists
    if (!thread.userSpecific) {
      thread.userSpecific = [];
    }
    
    // Find user-specific data or create if not exists
    let userSpecific = thread.userSpecific.find(
      us => us.userId.toString() === userId
    );
    
    if (!userSpecific) {
      userSpecific = {
        userId,
        isUnread: !isRead,
        isFavourite: false
      };
      thread.userSpecific.push(userSpecific);
    } else {
      userSpecific.isUnread = !isRead;
    }
    
    await thread.save();
    
    res.status(200).json({
      message: `Thread marked as ${isRead ? 'read' : 'unread'}`,
      data: thread
    });
  } catch (error) {
    console.error('Error marking thread as read:', error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ Toggle thread as favorite
export const toggleFavoriteThread = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    
    // Validate thread ID
    if (!id || !isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid thread ID' });
    }
    
    // Validate user ID
    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    
    const thread = await Thread.findById(id);
    
    if (!thread) {
      return res.status(404).json({ error: 'Thread not found' });
    }
    
    // Initialize userSpecific array if not exists
    if (!thread.userSpecific) {
      thread.userSpecific = [];
    }
    
    // Find user-specific data or create if not exists
    let userSpecific = thread.userSpecific.find(
      us => us.userId.toString() === userId
    );
    
    if (!userSpecific) {
      userSpecific = {
        userId,
        isUnread: false,
        isFavourite: true
      };
      thread.userSpecific.push(userSpecific);
    } else {
      userSpecific.isFavourite = !userSpecific.isFavourite;
    }
    
    await thread.save();
    
    res.status(200).json({
      message: `Thread ${userSpecific.isFavourite ? 'added to' : 'removed from'} favorites`,
      data: thread
    });
  } catch (error) {
    console.error('Error toggling favorite thread:', error);
    res.status(500).json({ error: error.message });
  }
};