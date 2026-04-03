// controllers/user.controller.js
import User from '../models/user.model.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// 🔹 Helper to validate email
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// 🔹 Helper to validate user input
const validateUser = ({ name, email, password }) => {
  if (!name || !email) return 'Missing name or email';
  if (!isValidEmail(email)) return 'Invalid email format';
  if (password && password.length < 6) return 'Password must be at least 6 characters';
  return null;
};

// ✅ Create User Controller (for contact creation)
export const createUser = async (req, res) => {
  try {
    const { name, email, profilePic, password } = req.body;
    
    // Debug: Log incoming request
    console.log('Create user request:', { name, email, hasProfilePic: !!profilePic, hasPassword: !!password });
    
    // Validate required fields
    const error = validateUser({ name, email, password });
    if (error) {
      console.error('Validation error:', error);
      return res.status(400).json({ error });
    }
    
    // Check if email is a string
    if (typeof email !== 'string') {
      console.error('Email is not a string:', email);
      return res.status(400).json({ error: 'Email must be a string' });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) {
      console.log('User already exists:', email);
      return res.status(409).json({ error: 'User with this email already exists' });
    }
    
    // Generate a random password if not provided (for contacts)
    let finalPassword = password;
    if (!finalPassword) {
      finalPassword = Math.random().toString(36).slice(-12);
      console.log('Generated random password for contact user');
    }
    
    // Hash password
    let hashedPassword;
    try {
      hashedPassword = await bcrypt.hash(finalPassword, 10);
    } catch (hashError) {
      console.error('Error hashing password:', hashError);
      return res.status(500).json({ error: 'Error processing password' });
    }
    
    // Create user object with all required fields
    const userData = {
      name,
      email,
      password: hashedPassword,
      profilePic: profilePic || '/default-profile.jpg'
    };
    
    // Create new user
    const newUser = await User.create(userData);
    
    console.log('User created successfully:', newUser._id);
    
    return res.status(201).json({
      message: 'User created successfully',
      data: newUser
    });
  } catch (err) {
    console.error('Create user error:', err);
    
    // Handle specific validation errors
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    
    return res.status(500).json({ error: err.message || 'Server error creating user' });
  }
};

// ✅ Signup Controller (for actual user registration)
export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    // Debug: Log incoming request
    console.log('Signup request:', { name, email, hasPassword: !!password });
    
    // Validate input
    const error = validateUser({ name, email, password });
    if (error) {
      console.error('Validation error:', error);
      return res.status(400).json({ error });
    }
    
    // Check if email is a string
    if (typeof email !== 'string') {
      console.error('Email is not a string:', email);
      return res.status(400).json({ error: 'Email must be a string' });
    }
    
    // Check if password is a string
    if (typeof password !== 'string') {
      console.error('Password is not a string:', password);
      return res.status(400).json({ error: 'Password must be a string' });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) {
      console.log('User already exists:', email);
      return res.status(409).json({ error: 'Email already registered' });
    }
    
    // Hash password
    let hashedPassword;
    try {
      hashedPassword = await bcrypt.hash(password, 10);
    } catch (hashError) {
      console.error('Error hashing password:', hashError);
      return res.status(500).json({ error: 'Error processing password' });
    }
    
    // Create user object with all required fields
    const userData = {
      name,
      email,
      password: hashedPassword,
    };
    
    // Add optional fields if provided
    if (req.body.profilePic) {
      userData.profilePic = req.body.profilePic;
    }
    
    // Create new user
    const newUser = await User.create(userData);
    
    console.log('User created successfully:', newUser._id);
    
    return res.status(201).json({
      message: 'Signup successful',
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email
      }
    });
  } catch (err) {
    console.error('Signup error:', err);
    
    // Handle specific validation errors
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    
    return res.status(500).json({ error: err.message || 'Server error during signup' });
  }
};

// ✅ Login Controller
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Debug: Log incoming request
    console.log('Login request:', { email, hasPassword: !!password });
    
    // Validate input
    if (!email || !password) {
      console.error('Missing email or password');
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    // Check if email is a string
    if (typeof email !== 'string') {
      console.error('Email is not a string:', email);
      return res.status(400).json({ error: 'Email must be a string' });
    }
    
    // Check if password is a string
    if (typeof password !== 'string') {
      console.error('Password is not a string:', password);
      return res.status(400).json({ error: 'Password must be a string' });
    }
    
    // Find user
    const user = await User.findOne({ email }).lean();
    if (!user) {
      console.log('User not found:', email);
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Compare passwords
    let isMatch;
    try {
      isMatch = await bcrypt.compare(password, user.password);
    } catch (compareError) {
      console.error('Error comparing passwords:', compareError);
      return res.status(500).json({ error: 'Error verifying password' });
    }
    
    if (!isMatch) {
      console.log('Invalid password for user:', email);
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Generate JWT token
    let token;
    try {
      token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '3d' });
    } catch (tokenError) {
      console.error('Error generating token:', tokenError);
      return res.status(500).json({ error: 'Error generating authentication token' });
    }
    
    console.log('User logged in successfully:', user._id);
    
    return res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: err.message || 'Server error during login' });
  }
};

// controllers/user.controller.js
// ... existing code ...

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.status(200).json(user);
  } catch (error) {
    console.error('Error getting user by ID:', error);
    res.status(500).json({ error: error.message });
  }
};