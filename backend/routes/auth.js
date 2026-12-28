const express = require('express');
const axios = require('axios');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendOtpEmail } = require('../utils/mailer');

const router = express.Router();

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const USN_REGEX = /^01FE(?!00)\d{2}[BMR](CS|EC|CI|ME|CV|EE|AR|BT)(?!000)\d{3}$/;

function generateOtp() {
  return crypto.randomInt(100000, 999999).toString();
}

router.post('/signup', async (req, res) => {
  try {
    const { name, usn, email, password, rememberMe } = req.body;
    if (!name || !usn || !email || !password) {
      return res.status(400).json({ error: 'name, usn, email, and password are all required' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const cleanUsn = String(usn).trim().toUpperCase();
    if (!USN_REGEX.test(cleanUsn)) {
      return res.status(400).json({ error: 'Invalid USN format (expected e.g. 01FE24BCS229)' });
    }

    const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { usn: cleanUsn }] });
    if (existing) return res.status(409).json({ error: 'Email or USN already registered' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, usn: cleanUsn, email, passwordHash });

    const expiresIn = rememberMe === false ? '1d' : '90d';
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn });
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user || !user.isActive) return res.status(401).json({ error: 'Invalid credentials' });
    if (!user.passwordHash) {
      return res.status(401).json({ error: 'This account uses Google Sign-In. Please continue with Google.' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const expiresIn = rememberMe === false ? '1d' : '90d';
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, cfConnected: user.cfConnected, lcConnected: user.lcConnected, ccConnected: user.ccConnected, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'email is required' });

    const cleanEmail = (email || '').trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });

    if (!user || !user.isActive) {
      return res.json({ message: 'If that email is registered, an OTP has been sent.' });
    }

    const otp = generateOtp();
    user.resetOtpHash = await bcrypt.hash(otp, 10);
    user.resetOtpExpiry = new Date(Date.now() + OTP_EXPIRY_MS);
    user.resetOtpAttempts = 0;
    await user.save();

    await sendOtpEmail(user.email, otp);

    res.json({ message: 'If that email is registered, an OTP has been sent.' });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: err.message || 'Failed to send OTP email. Please try again.' });
  }
});

router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'email is required' });

    const cleanEmail = (email || '').trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });
    if (!user || !user.isActive) {
      return res.json({ message: 'If that email is registered, an OTP has been sent.' });
    }

    const otp = generateOtp();
    user.resetOtpHash = await bcrypt.hash(otp, 10);
    user.resetOtpExpiry = new Date(Date.now() + OTP_EXPIRY_MS);
    user.resetOtpAttempts = 0;
    await user.save();

    await sendOtpEmail(user.email, otp);
    return res.json({ message: 'If that email is registered, an OTP has been sent.' });
  } catch (err) {
    console.error('Resend OTP error:', err);
    return res.status(500).json({ error: err.message || 'Failed to resend OTP email. Please try again.' });
  }
});

router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ error: 'email and otp are required' });

    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanOtp = String(otp || '').trim();

    const user = await User.findOne({ email: cleanEmail });
    if (!user || !user.resetOtpHash || !user.resetOtpExpiry) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    if (user.resetOtpExpiry < new Date()) {
      return res.status(400).json({ error: 'OTP expired' });
    }

    if (user.resetOtpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ error: 'Too many attempts. Request a new OTP.' });
    }

    const match = await bcrypt.compare(cleanOtp, user.resetOtpHash);
    if (!match) {
      user.resetOtpAttempts += 1;
      await user.save();
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    const resetToken = jwt.sign(
      { userId: user._id, purpose: 'password-reset' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    res.json({ resetToken });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;
    if (!resetToken || !newPassword) {
      return res.status(400).json({ error: 'resetToken and newPassword are required' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    let payload;
    try {
      payload = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    if (payload.purpose !== 'password-reset') {
      return res.status(400).json({ error: 'Invalid reset token' });
    }

    const user = await User.findById(payload.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetOtpHash = null;
    user.resetOtpExpiry = null;
    user.resetOtpAttempts = 0;
    await user.save();

    res.json({ message: 'Password reset successful' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/google-config', (req, res) => {
  res.json({ clientId: process.env.GOOGLE_CLIENT_ID || '' });
});

router.post('/google', async (req, res) => {
  try {
    const { credential, rememberMe } = req.body;
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(503).json({ error: 'Google Sign-In is not configured on the server' });
    }
    if (!credential) {
      return res.status(400).json({ error: 'Google credential is required' });
    }

    const { data } = await axios.get('https://oauth2.googleapis.com/tokeninfo', {
      params: { id_token: credential },
      timeout: 10000
    });

    if (data.aud !== clientId || data.email_verified !== 'true' || !data.email) {
      return res.status(401).json({ error: 'Invalid Google token' });
    }

    const cleanEmail = String(data.email).trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });

    if (user) {
      if (!user.isActive) {
        return res.status(401).json({ error: 'Account is deactivated' });
      }
      if (!user.googleId) {
        user.googleId = data.sub;
        await user.save();
      }
      const expiresIn = rememberMe === false ? '1d' : '90d';
      const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn });
      return res.json({
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          cfConnected: user.cfConnected,
          lcConnected: user.lcConnected,
          ccConnected: user.ccConnected,
          atcoderConnected: user.atcoderConnected,
          role: user.role
        }
      });
    }

    const googleToken = jwt.sign(
      {
        purpose: 'google-signup',
        email: cleanEmail,
        name: (data.name || cleanEmail.split('@')[0]).trim(),
        sub: data.sub
      },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    return res.json({
      needsUsn: true,
      googleToken,
      email: cleanEmail,
      name: (data.name || cleanEmail.split('@')[0]).trim()
    });
  } catch (err) {
    console.error('Google auth error:', err.response?.data || err.message);
    return res.status(401).json({ error: 'Google Sign-In failed. Please try again.' });
  }
});

router.post('/google/complete', async (req, res) => {
  try {
    const { googleToken, usn, rememberMe } = req.body;
    if (!googleToken || !usn) {
      return res.status(400).json({ error: 'googleToken and usn are required' });
    }

    let payload;
    try {
      payload = jwt.verify(googleToken, process.env.JWT_SECRET);
    } catch {
      return res.status(400).json({ error: 'Google session expired. Please sign in with Google again.' });
    }

    if (payload.purpose !== 'google-signup' || !payload.email || !payload.sub) {
      return res.status(400).json({ error: 'Invalid Google signup token' });
    }

    const cleanUsn = String(usn).trim().toUpperCase();
    if (!USN_REGEX.test(cleanUsn)) {
      return res.status(400).json({ error: 'Invalid USN format (expected e.g. 01FE24BCS229)' });
    }

    const existing = await User.findOne({ $or: [{ email: payload.email }, { usn: cleanUsn }] });
    if (existing) {
      return res.status(409).json({ error: 'Email or USN already registered' });
    }

    const user = await User.create({
      name: payload.name,
      usn: cleanUsn,
      email: payload.email,
      googleId: payload.sub,
      authProvider: 'google',
      passwordHash: null
    });

    const expiresIn = rememberMe === false ? '1d' : '90d';
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn });
    return res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
