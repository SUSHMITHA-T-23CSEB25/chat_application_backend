import express from 'express';
import User from '../models/user.model.js';
import { createUser, signup, login, getUserById } from '../controllers/user.controller.js';
const router = express.Router();


// ✅ GET /api/users/by-email?email=example@gmail.com
router.get('/by-email', async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Trim and sanitize input
    const trimmedEmail = email.trim().toLowerCase();

    // Case-insensitive search
    const user = await User.findOne({ email: { $regex: new RegExp(`^${trimmedEmail}$`, 'i') } });

    if (!user) {
      console.warn(`User not found for email: ${trimmedEmail}`);
      return res.status(404).json({ error: 'User not found' });
    }

    // Return only required user fields
    const userInfo = {
      _id: user._id,
      name: user.name,
      email: user.email,
      profilePic: user.profilePic
    };

    res.json(userInfo);
  } catch (err) {
    console.error('Error finding user by email:', err.message);
    res.status(500).json({ error: 'Server error while fetching user by email' });
  }
});

// ✅ GET /api/users/all
router.get('/all', async (req, res) => {
  try {
    const users = await User.find({}, '_id name email profilePic');
    res.json(users);
  } catch (err) {
    console.error('Error fetching users:', err.message);
    res.status(500).json({ error: 'Server error while fetching all users' });
  }
});
router.post('/', createUser);
router.post('/signup', signup);
router.post('/login', login);
router.get('/:id', getUserById);
export default router;






