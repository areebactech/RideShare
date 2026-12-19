import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

function signToken(userId) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is missing in environment variables.');
  }
  return jwt.sign({ id: userId }, secret, { expiresIn: '7d' });
}

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    universityEmail: user.universityEmail,
    studentOrStaffId: user.studentOrStaffId,
    role: user.role,
    contact: user.contact,
  };
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const {
      name,
      universityEmail,
      studentOrStaffId,
      password,
      role,
      contact,
    } = req.body || {};

    if (!name || !universityEmail || !studentOrStaffId || !password || !role || !contact) {
      return res.status(400).json({ message: 'All registration fields are required.' });
    }

    const normalizedEmail = String(universityEmail).trim().toLowerCase();
    const normalizedId = String(studentOrStaffId).trim().toUpperCase();

    const existingUser = await User.findOne({
      $or: [
        { universityEmail: normalizedEmail },
        { studentOrStaffId: normalizedId },
      ],
    });

    if (existingUser) {
      const conflictField =
        existingUser.universityEmail === normalizedEmail
          ? 'University email'
          : 'Student/Staff ID';
      return res.status(409).json({ message: `${conflictField} is already registered.` });
    }

    const user = await User.create({
      name: String(name).trim(),
      universityEmail: normalizedEmail,
      studentOrStaffId: normalizedId,
      password: String(password),
      role: String(role).trim().toLowerCase(),
      contact: String(contact).trim(),
    });

    const token = signToken(user._id);
    return res.status(201).json({
      token,
      user: formatUser(user),
      notice:
        'Account created using self-declared campus credentials (no official institutional verification in MVP).',
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstMsg = Object.values(error.errors)[0]?.message || 'Invalid registration data.';
      return res.status(400).json({ message: firstMsg });
    }
    if (error.code === 11000) {
      return res.status(409).json({ message: 'University email or Student/Staff ID already exists.' });
    }
    console.error('Register error:', error);
    return res.status(500).json({ message: 'Failed to register account.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { universityEmail, password } = req.body || {};
    if (!universityEmail || !password) {
      return res.status(400).json({ message: 'University email and password are required.' });
    }

    const user = await User.findOne({
      universityEmail: String(universityEmail).trim().toLowerCase(),
    }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'Invalid university email or password.' });
    }

    const isMatch = await user.comparePassword(String(password));
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid university email or password.' });
    }

    const token = signToken(user._id);
    return res.json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Failed to log in.' });
  }
});

// GET /api/auth/me
router.get('/me', protect, (req, res) => {
  return res.json({ user: formatUser(req.user) });
});

export default router;
