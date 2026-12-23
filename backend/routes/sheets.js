const express = require('express');
const axios = require('axios');
const { requireAuth } = require('../middleware/auth');
const User = require('../models/User');
const ScoredSubmission = require('../models/ScoredSubmission');
const SheetProgress = require('../models/SheetProgress');

const router = express.Router();

const CF_SHEETS = ['assiut', 'cp31'];
const LC_SHEETS = ['striver', 'neetcode'];

function formatAccounts(user) {
  return {
    cfConnected: Boolean(user.cfConnected && user.cfHandle),
    cfHandle: user.cfHandle || null,
    lcConnected: Boolean(user.lcConnected && user.lcUsername),
    lcUsername: user.lcUsername || null,
    tufUsername: user.tufUsername || null,
    tufTotalSolved: typeof user.tufTotalSolved === 'number' ? user.tufTotalSolved : null
  };
}

async function fetchTufTotalSolved(tufUsername) {
  const res = await axios.get(
    `https://backend-go.takeuforward.org/api/v1/progress/dsa/${encodeURIComponent(tufUsername)}`,
    {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Origin: 'https://takeuforward.org',
        Referer: 'https://takeuforward.org/'
      }
    }
  );
  const solved = res.data?.data?.total_solved;
  if (typeof solved !== 'number') {
    throw new Error('Could not fetch solved count from takeUforward profile.');
  }
  return solved;
}

async function getProgressMap(userId) {
  const docs = await SheetProgress.find({ userId }).lean();
  const map = { assiut: [], cp31: [], striver: [], neetcode: [] };
  for (const doc of docs) {
    if (map[doc.sheetId]) {
      map[doc.sheetId] = Array.from(new Set(doc.solvedIds || []));
    }
  }
  return map;
}

function normTitle(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '');
}

async function fetchCfSolved(cfHandle) {
  const ids = new Set();
  const names = new Set();
  const res = await axios.get('https://codeforces.com/api/user.status', {
    params: { handle: cfHandle },
    timeout: 20000
  });
  if (res.data?.status === 'OK' && Array.isArray(res.data.result)) {
    for (const sub of res.data.result) {
      if (sub.verdict === 'OK' && sub.problem) {
        if (sub.problem.contestId && sub.problem.index) {
          ids.add(`${sub.problem.contestId}${sub.problem.index}`);
        }
        if (sub.problem.name) {
          names.add(normTitle(sub.problem.name));
        }
      }
    }
  }
  return { ids, names };
}

async function fetchLcSolvedSlugs(lcUsername) {
  const slugs = new Set();
  const query = `
    query recentAcSubmissions($username: String!, $limit: Int!) {
      recentAcSubmissionList(username: $username, limit: $limit) {
        titleSlug
      }
    }
  `;
  try {
    const res = await axios.post(
      'https://leetcode.com/graphql',
      { query, variables: { username: lcUsername, limit: 50 } },
      {
        timeout: 12000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0',
          Referer: 'https://leetcode.com',
          Origin: 'https://leetcode.com'
        }
      }
    );
    const list = res.data?.data?.recentAcSubmissionList;
    if (Array.isArray(list)) {
      for (const item of list) {
        if (item?.titleSlug) slugs.add(item.titleSlug);
      }
      return slugs;
    }
  } catch {
    // Fall back to alfa-leetcode-api if LeetCode GraphQL blocks request
  }

  const fallback = await axios.get(
    `https://alfa-leetcode-api.onrender.com/${encodeURIComponent(lcUsername)}/acSubmission`,
    { params: { limit: 50 }, timeout: 15000 }
  );
  const subs = fallback.data?.submission || fallback.data;
  if (Array.isArray(subs)) {
    for (const item of subs) {
      if (item?.titleSlug) slugs.add(item.titleSlug);
    }
  }
  return slugs;
}

// GET /api/sheets/progress
router.get('/progress', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).lean();
    if (!user) return res.status(404).json({ error: 'User not found' });

    const [progress, scoredSubs] = await Promise.all([
      getProgressMap(user._id),
      ScoredSubmission.find({
        userId: user._id,
        platform: { $in: ['codeforces', 'leetcode'] }
      })
        .select('platform problemId problemName')
        .lean()
    ]);

    const cfScored = new Set();
    const cfScoredNames = new Set();
    const lcScored = new Set();
    for (const sub of scoredSubs) {
      if (sub.platform === 'codeforces') {
        if (sub.problemId) cfScored.add(sub.problemId);
        if (sub.problemName) cfScoredNames.add(normTitle(sub.problemName));
      }
      if (sub.platform === 'leetcode' && sub.problemId) lcScored.add(sub.problemId);
    }

    res.json({
      accounts: formatAccounts(user),
      progress,
      scoredSolved: {
        codeforces: Array.from(cfScored),
        codeforcesNames: Array.from(cfScoredNames),
        leetcode: Array.from(lcScored)
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/sheets/sync
router.post('/sync', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).lean();
    if (!user) return res.status(404).json({ error: 'User not found' });

    const accounts = formatAccounts(user);
    const cfSolved = new Set();
    const cfSolvedNames = new Set();
    const lcSolved = new Set();
    const warnings = [];

    const scoredSubs = await ScoredSubmission.find({
      userId: user._id,
      platform: { $in: ['codeforces', 'leetcode'] }
    })
      .select('platform problemId problemName')
      .lean();

    for (const sub of scoredSubs) {
      if (sub.platform === 'codeforces') {
        if (sub.problemId) cfSolved.add(sub.problemId);
        if (sub.problemName) cfSolvedNames.add(normTitle(sub.problemName));
      }
      if (sub.platform === 'leetcode' && sub.problemId) lcSolved.add(sub.problemId);
    }

    if (accounts.cfConnected) {
      try {
        const liveCf = await fetchCfSolved(accounts.cfHandle);
        for (const id of liveCf.ids) cfSolved.add(id);
        for (const name of liveCf.names) cfSolvedNames.add(name);
      } catch (err) {
        warnings.push(`Codeforces live sync partial: ${err.message}`);
      }
    }

    if (accounts.lcConnected) {
      try {
        const liveLc = await fetchLcSolvedSlugs(accounts.lcUsername);
        for (const slug of liveLc) lcSolved.add(slug);
      } catch (err) {
        warnings.push(`LeetCode live sync partial: ${err.message}`);
      }
    }

    if (accounts.tufUsername) {
      try {
        const tufSolved = await fetchTufTotalSolved(accounts.tufUsername);
        accounts.tufTotalSolved = tufSolved;
        await User.updateOne({ _id: user._id }, { $set: { tufTotalSolved: tufSolved } });
      } catch (err) {
        warnings.push(`takeUforward sync partial: ${err.message}`);
      }
    }

    const now = new Date();
    const updates = [];

    if (accounts.cfConnected && cfSolved.size > 0) {
      const cfArray = Array.from(cfSolved);
      for (const sheetId of CF_SHEETS) {
        updates.push(
          SheetProgress.findOneAndUpdate(
            { userId: user._id, sheetId },
            {
              $addToSet: { solvedIds: { $each: cfArray } },
              $set: { lastSyncedAt: now }
            },
            { upsert: true, new: true }
          )
        );
      }
    }

    if (accounts.lcConnected && lcSolved.size > 0) {
      const lcArray = Array.from(lcSolved);
      for (const sheetId of LC_SHEETS) {
        updates.push(
          SheetProgress.findOneAndUpdate(
            { userId: user._id, sheetId },
            {
              $addToSet: { solvedIds: { $each: lcArray } },
              $set: { lastSyncedAt: now }
            },
            { upsert: true, new: true }
          )
        );
      }
    }

    if (updates.length > 0) {
      await Promise.all(updates);
    }

    const progress = await getProgressMap(user._id);
    res.json({
      accounts,
      progress,
      scoredSolved: {
        codeforces: Array.from(cfSolved),
        codeforcesNames: Array.from(cfSolvedNames),
        leetcode: Array.from(lcSolved)
      },
      warnings
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/sheets/toggle
router.post('/toggle', requireAuth, async (req, res) => {
  try {
    const { sheetId, problemId, solved } = req.body;
    if (!['assiut', 'cp31', 'striver', 'neetcode'].includes(sheetId)) {
      return res.status(400).json({ error: 'Invalid sheetId' });
    }
    if (!problemId || typeof problemId !== 'string') {
      return res.status(400).json({ error: 'problemId is required' });
    }

    const platform = CF_SHEETS.includes(sheetId) ? 'codeforces' : 'leetcode';

    let doc;
    if (solved) {
      // Remove any stale ticked entry for this problemId first, then push fresh one with today's timestamp
      await SheetProgress.updateOne(
        { userId: req.user._id, sheetId },
        { $pull: { tickedEntries: { problemId } } }
      );
      doc = await SheetProgress.findOneAndUpdate(
        { userId: req.user._id, sheetId },
        {
          $addToSet: { solvedIds: problemId },
          $push: { tickedEntries: { problemId, platform, tickedAt: new Date() } }
        },
        { upsert: true, new: true }
      ).lean();
    } else {
      doc = await SheetProgress.findOneAndUpdate(
        { userId: req.user._id, sheetId },
        {
          $pull: {
            solvedIds: problemId,
            tickedEntries: { problemId }
          }
        },
        { upsert: true, new: true }
      ).lean();
    }

    res.json({
      sheetId,
      solvedIds: doc.solvedIds || []
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/sheets/import-lc (one-time full LeetCode solved slugs import; does NOT affect heatmap)
router.post('/import-lc', requireAuth, async (req, res) => {
  try {
    const raw = req.body?.slugs;
    if (!Array.isArray(raw) || raw.length === 0) {
      return res.status(400).json({ error: 'slugs array is required' });
    }

    const cleaned = Array.from(
      new Set(
        raw
          .map((s) => String(s || '').trim().toLowerCase())
          .map((s) => {
            const m = s.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i);
            return m ? m[1] : s.replace(/^\/+|\/+$/g, '');
          })
          .filter((s) => /^[a-z0-9-]+$/.test(s))
      )
    );

    if (cleaned.length === 0) {
      return res.status(400).json({ error: 'No valid LeetCode problem slugs found.' });
    }

    const now = new Date();
    await Promise.all(
      LC_SHEETS.map((sheetId) =>
        SheetProgress.findOneAndUpdate(
          { userId: req.user._id, sheetId },
          {
            $addToSet: { solvedIds: { $each: cleaned } },
            $set: { lastSyncedAt: now }
          },
          { upsert: true, new: true }
        )
      )
    );

    const progress = await getProgressMap(req.user._id);
    res.json({ importedCount: cleaned.length, progress });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/sheets/tuf (connect takeUforward username & fetch DSA solved count)
router.post('/tuf', requireAuth, async (req, res) => {
  try {
    const raw = String(req.body?.tufUsername || '').trim();
    const match = raw.match(/takeuforward\.org\/profile\/([a-zA-Z0-9._-]+)/i);
    const tufUsername = match ? match[1] : raw;
    if (!tufUsername) {
      return res.status(400).json({ error: 'takeUforward username is required' });
    }

    const tufTotalSolved = await fetchTufTotalSolved(tufUsername);
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { tufUsername, tufTotalSolved } },
      { new: true }
    ).lean();

    res.json({ accounts: formatAccounts(user) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
