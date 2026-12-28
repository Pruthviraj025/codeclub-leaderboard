const dns = require("dns");
dns.setServers(["1.1.1.1", "8.8.8.8"]);
console.log("Node DNS:", dns.getServers());
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const authRoutes = require('./routes/auth');
const cfRoutes = require('./routes/cf');
const lcRoutes = require('./routes/lc');
const ccRoutes = require('./routes/cc');
const atcoderRoutes = require('./routes/atcoder');
const leaderboardRoutes = require('./routes/leaderboard');
const profileRoutes = require('./routes/profile');
const adminRoutes = require('./routes/admin');
const analyticsRoutes = require('./routes/analytics');
const contestsRoutes = require('./routes/contests');
const suggestionsRoutes = require('./routes/suggestions');
const hackathonsRoutes = require('./routes/hackathons');
const discussRoutes = require('./routes/discuss');
const sheetsRoutes = require('./routes/sheets');
const { startLeaderboardSync } = require('./jobs/leaderboardSync');

// Stateless Bearer JWT API; no cookie-based session auth
const app = express();
const allowedOrigins = new Set(
  [
    'https://codeclub-leaderboard.vercel.app',
    'http://localhost:5173',
    'http://localhost:3000',
    process.env.CLIENT_URL,
    ...(process.env.CORS_ORIGINS || '').split(','),
  ]
    .map((o) => (o || '').trim())
    .filter(Boolean)
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
  })
);
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/cf', cfRoutes);
app.use('/api/lc', lcRoutes);
app.use('/api/cc', ccRoutes);
app.use('/api/atcoder', atcoderRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/contests', contestsRoutes);
app.use('/api/suggestions', suggestionsRoutes);
app.use('/api/hackathons', hackathonsRoutes);
app.use('/api/discuss', discussRoutes);
app.use('/api/sheets', sheetsRoutes);
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      startLeaderboardSync();
    });
  })
  .catch(err => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });