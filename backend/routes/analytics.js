const express = require('express');
const { requireAuth } = require('../middleware/auth');
const ScoredSubmission = require('../models/ScoredSubmission');

const router = express.Router();
const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const PLATFORMS = ['codeforces', 'leetcode', 'codechef', 'atcoder'];
const LC_ORDER = { Easy: 1, Medium: 2, Hard: 3, Unrated: 4 };

function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

function trailingDays() {
  const days = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * DAY_MS);
    days.push({
      date: dayKey(d),
      label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      shortLabel: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    });
  }
  return days;
}

function sortBuckets(platform, entries) {
  return entries.sort((a, b) => {
    if (platform === 'leetcode') {
      return (LC_ORDER[a.label] || 99) - (LC_ORDER[b.label] || 99);
    }
    if (a.label === 'Unrated') return 1;
    if (b.label === 'Unrated') return -1;
    return Number(a.label) - Number(b.label);
  });
}

function summarizeSubmissions(subs) {
  const platforms = { codeforces: 0, leetcode: 0, codechef: 0, atcoder: 0 };
  const maps = {
    codeforces: new Map(),
    leetcode: new Map(),
    codechef: new Map(),
    atcoder: new Map()
  };
  const ratingMap = new Map();

  for (const s of subs) {
    const p = PLATFORMS.includes(s.platform) ? s.platform : null;
    if (p) {
      platforms[p] += 1;
      const bucket = p === 'leetcode'
        ? (s.difficulty || 'Unrated')
        : (s.problemRating != null ? String(s.problemRating) : 'Unrated');
      maps[p].set(bucket, (maps[p].get(bucket) || 0) + 1);
    }

    const rKey = s.problemRating != null ? String(s.problemRating) : 'Unrated';
    ratingMap.set(rKey, (ratingMap.get(rKey) || 0) + 1);
  }

  const details = {};
  for (const p of PLATFORMS) {
    const entries = Array.from(maps[p].entries()).map(([label, count]) => ({ label, count }));
    details[p] = sortBuckets(p, entries);
  }

  const breakdown = Array.from(ratingMap.entries())
    .map(([rating, count]) => ({ rating: rating === 'Unrated' ? 'Unrated' : Number(rating), count }))
    .sort((a, b) => {
      if (a.rating === 'Unrated') return 1;
      if (b.rating === 'Unrated') return -1;
      return a.rating - b.rating;
    });

  return {
    totalCount: subs.length,
    platforms,
    details,
    breakdown
  };
}

router.get('/days', requireAuth, (req, res) => {
  res.json({ days: trailingDays() });
});

router.get('/day/:date', requireAuth, async (req, res) => {
  try {
    const { date } = req.params;
    const start = new Date(`${date}T00:00:00.000Z`);
    if (isNaN(start.getTime())) return res.status(400).json({ error: 'Invalid date' });
    const end = new Date(start.getTime() + DAY_MS);

    const subs = await ScoredSubmission.find({
      userId: req.user._id,
      solvedAt: { $gte: start, $lt: end }
    })
      .select('platform problemRating difficulty solvedAt')
      .lean();

    const payload = summarizeSubmissions(subs);
    res.json({ date, ...payload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/range', requireAuth, async (req, res) => {
  try {
    const days = trailingDays();
    const start = new Date(`${days[0].date}T00:00:00.000Z`);

    const subs = await ScoredSubmission.find({
      userId: req.user._id,
      solvedAt: { $gte: start }
    })
      .select('platform problemRating difficulty solvedAt')
      .lean();

    const byDate = new Map(days.map(d => [d.date, []]));
    for (const s of subs) {
      const key = dayKey(new Date(s.solvedAt));
      if (byDate.has(key)) {
        byDate.get(key).push(s);
      }
    }

    const daily = days.map(d => {
      const summary = summarizeSubmissions(byDate.get(d.date) || []);
      return {
        date: d.date,
        label: d.shortLabel,
        fullLabel: d.label,
        totalCount: summary.totalCount,
        platforms: summary.platforms,
        details: summary.details
      };
    });

    const overall = summarizeSubmissions(subs);
    res.json({ windowStart: start, daily, ...overall });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/deductions', requireAuth, async (req, res) => {
  try {
    const nowMs = Date.now();
    const windowStart = new Date(nowMs - WINDOW_MS);

    // tzOffset matches JS Date.getTimezoneOffset() (UTC - local, in minutes; e.g. -330 for IST)
    const rawOffset = Number(req.query.tzOffset);
    const tzOffsetMin = Number.isFinite(rawOffset) ? rawOffset : 0;
    const shiftMs = tzOffsetMin * 60 * 1000;
    const localNow = new Date(nowMs - shiftMs);
    const localEndOfTodayMs = Date.UTC(
      localNow.getUTCFullYear(),
      localNow.getUTCMonth(),
      localNow.getUTCDate() + 1,
      0, 0, 0, 0
    ) + shiftMs;
    const expireCutoff = new Date(localEndOfTodayMs - WINDOW_MS);

    const [expiringRows, rows] = await Promise.all([
      ScoredSubmission.aggregate([
        { $match: { userId: req.user._id, solvedAt: { $gte: windowStart, $lt: expireCutoff } } },
        { $group: { _id: null, points: { $sum: '$points' } } }
      ]),
      ScoredSubmission.aggregate([
        { $match: { userId: req.user._id, solvedAt: { $gte: windowStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$solvedAt' } },
            points: { $sum: '$points' }
          }
        }
      ])
    ]);

    const expiringToday = expiringRows[0]?.points || 0;
    const byDate = new Map(rows.map(r => [r._id, r.points]));

    const forecast = trailingDays().map(d => ({
      date: d.date,
      label: d.label,
      pointsExpiring: byDate.get(d.date) || 0,
      expiresOn: dayKey(new Date(new Date(`${d.date}T00:00:00.000Z`).getTime() + WINDOW_MS))
    }));

    res.json({ expiringToday, forecast });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
