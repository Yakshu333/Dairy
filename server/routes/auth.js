import express from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = express.Router();

function isPasswordStrongEnough(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return false;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score >= 2;
}

// GET /api/auth/google-config — public Web Client ID for frontend
router.get('/google-config', (_req, res) => {
  res.json({ clientId: (process.env.GOOGLE_CLIENT_ID || '').trim() });
});

// POST /api/auth/google — verify Google ID token and sign in / create user
router.post('/google', async (req, res) => {
  try {
    const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (!clientId) {
      return res.status(503).json({ error: 'Google Sign-In is not configured on the server yet.' });
    }
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ error: 'Missing Google credential token.' });
    }

    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return res.status(401).json({ error: 'Could not verify Google account email.' });
    }

    const email = payload.email.toLowerCase();
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: payload.name || email.split('@')[0],
        email,
        passwordHash: '',
        authProvider: 'google',
        googleId: payload.sub || '',
        picture: payload.picture || '',
        city: 'Mumbai',
        av: 'av-cyan',
      });
    } else {
      let changed = false;
      if (!user.googleId && payload.sub) {
        user.googleId = payload.sub;
        changed = true;
      }
      if (payload.picture && user.picture !== payload.picture) {
        user.picture = payload.picture;
        changed = true;
      }
      if (changed) await user.save();
    }

    const token = signToken(user._id.toString());
    res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    res.status(401).json({ error: `Google authentication failed: ${err.message}` });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, city } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (!isPasswordStrongEnough(password)) {
      return res.status(400).json({
        error: 'Password must be Normal strength or higher (at least 8 chars and 2 criteria: 8+ length, upper/lower case, number, or symbol).',
      });
    }
    const normalized = email.trim().toLowerCase();
    const exists = await User.findOne({ email: normalized });
    if (exists) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalized,
      passwordHash,
      authProvider: 'local',
      city: city || 'Mumbai',
      av: 'av-teal',
    });
    const token = signToken(user._id.toString());
    res.status(201).json({ token, user: user.toSafeJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'No account found with this email.' });
    }
    if (!user.passwordHash) {
      return res.status(401).json({ error: 'This account uses Google Sign-In. Please click "Continue with Google".' });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = signToken(user._id.toString());
    res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/auth/profile
router.put('/profile', requireAuth, async (req, res) => {
  try {
    const { name, city } = req.body;
    const user = await User.findByIdAndUpdate(
      req.userId,
      { ...(name ? { name: name.trim() } : {}), ...(city ? { city } : {}) },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/auth/password
router.put('/password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    if (user.authProvider === 'google' && !user.passwordHash) {
      return res.status(400).json({ error: 'Google Sign-In accounts manage passwords in your Google Account.' });
    }
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }
    if (!isPasswordStrongEnough(newPassword)) {
      return res.status(400).json({
        error: 'New password must be Normal strength or higher (at least 8 chars and 2 criteria).',
      });
    }
    const matchesCurrent = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matchesCurrent) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'New password must be different from your current password.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
