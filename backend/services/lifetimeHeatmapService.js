const axios = require('axios');

const CACHE_TTL_MS = 15 * 60 * 1000;
const cache = new Map();

function formatDateInTz(ms, tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date(ms));
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback to UTC
  }
  return new Date(ms).toISOString().slice(0, 10);
}

function padYmd(raw) {
  const m = String(raw || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

async function fetchCfDailyCounts(handle, tz) {
  const counts = {};
  const seenProblems = new Set();
  const res = await axios.get('https://codeforces.com/api/user.status', {
    params: { handle },
    timeout: 15000
  });
  if (res.data?.status === 'OK' && Array.isArray(res.data.result)) {
    // Sort oldest-first so each solved problem counts on the day it was first solved
    const okSubs = res.data.result
      .filter((s) => s.verdict === 'OK' && s.creationTimeSeconds && s.problem)
      .sort((a, b) => a.creationTimeSeconds - b.creationTimeSeconds);

    for (const sub of okSubs) {
      const pid = sub.problem.contestId && sub.problem.index
        ? `${sub.problem.contestId}${sub.problem.index}`
        : sub.problem.name;
      if (pid && seenProblems.has(pid)) continue;
      if (pid) seenProblems.add(pid);

      const dateStr = formatDateInTz(sub.creationTimeSeconds * 1000, tz);
      counts[dateStr] = (counts[dateStr] || 0) + 1;
    }
  }
  return counts;
}

async function fetchLcDailyCounts(username, tz) {
  const counts = {};
  const headers = {
    'Content-Type': 'application/json',
    'User-Agent': 'Mozilla/5.0',
    Referer: 'https://leetcode.com',
    Origin: 'https://leetcode.com'
  };

  const baseRes = await axios.post(
    'https://leetcode.com/graphql',
    {
      query: 'query($u:String!){matchedUser(username:$u){userCalendar{activeYears submissionCalendar}} recentAcSubmissionList(username:$u,limit:20){titleSlug timestamp}}',
      variables: { u: username }
    },
    { timeout: 12000, headers }
  );

  const cal = baseRes.data?.data?.matchedUser?.userCalendar;
  const recentAcs = Array.isArray(baseRes.data?.data?.recentAcSubmissionList)
    ? baseRes.data.data.recentAcSubmissionList
    : [];
  if (!cal && recentAcs.length === 0) return counts;

  const mergeCalendar = (jsonStr) => {
    if (!jsonStr) return;
    let parsed;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      return;
    }
    for (const [tsSec, val] of Object.entries(parsed)) {
      const sec = Number(tsSec);
      const n = Number(val);
      if (!Number.isFinite(sec) || !Number.isFinite(n) || n <= 0) continue;
      const dateStr = formatDateInTz(sec * 1000, tz);
      counts[dateStr] = Math.max(counts[dateStr] || 0, n);
    }
  };

  if (cal) {
    mergeCalendar(cal.submissionCalendar);

    // Fetch all activeYears from 2023 onwards so multi-year heatmap is populated
    const years = Array.isArray(cal.activeYears)
      ? [...cal.activeYears].filter((y) => y >= 2023).sort((a, b) => b - a)
      : [];
    await Promise.all(
      years.map(async (year) => {
        try {
          const yRes = await axios.post(
            'https://leetcode.com/graphql',
            {
              query: 'query($u:String!,$y:Int){matchedUser(username:$u){userCalendar(year:$y){submissionCalendar}}}',
              variables: { u: username, y: year }
            },
            { timeout: 10000, headers }
          );
          mergeCalendar(yRes.data?.data?.matchedUser?.userCalendar?.submissionCalendar);
        } catch {
          // Ignore individual year failures
        }
      })
    );
  }

  // Override recent dates (covered by recentAcSubmissionList) with exact unique accepted problems
  if (recentAcs.length > 0) {
    const sortedAcs = recentAcs
      .filter((s) => s.titleSlug && s.timestamp)
      .sort((a, b) => Number(a.timestamp) - Number(b.timestamp));

    if (sortedAcs.length > 0) {
      const minRecentDate = formatDateInTz(Number(sortedAcs[0].timestamp) * 1000, tz);
      for (const dateKey of Object.keys(counts)) {
        if (dateKey >= minRecentDate) {
          delete counts[dateKey];
        }
      }
      const seenSlugs = new Set();
      for (const sub of sortedAcs) {
        if (seenSlugs.has(sub.titleSlug)) continue;
        seenSlugs.add(sub.titleSlug);
        const dateStr = formatDateInTz(Number(sub.timestamp) * 1000, tz);
        counts[dateStr] = (counts[dateStr] || 0) + 1;
      }
    }
  }

  return counts;
}

async function fetchAcDailyCounts(handle, tz) {
  const counts = {};
  const seenProblems = new Set();
  const res = await axios.get('https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions', {
    params: { user: handle, from_second: 0 },
    timeout: 15000,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  if (Array.isArray(res.data)) {
    const acSubs = res.data
      .filter((s) => s.result === 'AC' && s.epoch_second && s.problem_id)
      .sort((a, b) => a.epoch_second - b.epoch_second);

    for (const sub of acSubs) {
      if (seenProblems.has(sub.problem_id)) continue;
      seenProblems.add(sub.problem_id);
      const dateStr = formatDateInTz(sub.epoch_second * 1000, tz);
      counts[dateStr] = (counts[dateStr] || 0) + 1;
    }
  }
  return counts;
}

async function fetchCcDailyCounts(handle) {
  const counts = {};
  const res = await axios.get(`https://www.codechef.com/users/${encodeURIComponent(handle)}`, {
    timeout: 15000,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  const m = String(res.data || '').match(/userDailySubmissionsStats\s*=\s*(\[[\s\S]*?\]);/);
  if (m) {
    try {
      const arr = JSON.parse(m[1]);
      for (const item of arr) {
        const d = padYmd(item?.date);
        const v = Number(item?.value);
        if (d && Number.isFinite(v) && v > 0) {
          counts[d] = (counts[d] || 0) + v;
        }
      }
    } catch {
      // Ignore parse error
    }
  }
  return counts;
}

async function getLifetimeHeatmap(user, tz = 'UTC') {
  const cacheKey = `${user._id}:${tz}:${user.cfHandle || ''}:${user.lcUsername || ''}:${user.ccHandle || ''}:${user.atcoderHandle || ''}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.data;
  }

  const tasks = [];
  if (user.cfConnected && user.cfHandle) {
    tasks.push(
      fetchCfDailyCounts(user.cfHandle, tz)
        .then((counts) => ({ platform: 'codeforces', counts }))
        .catch(() => ({ platform: 'codeforces', counts: {} }))
    );
  }
  if (user.lcConnected && user.lcUsername) {
    tasks.push(
      fetchLcDailyCounts(user.lcUsername, tz)
        .then((counts) => ({ platform: 'leetcode', counts }))
        .catch(() => ({ platform: 'leetcode', counts: {} }))
    );
  }
  if (user.ccConnected && user.ccHandle) {
    tasks.push(
      fetchCcDailyCounts(user.ccHandle)
        .then((counts) => ({ platform: 'codechef', counts }))
        .catch(() => ({ platform: 'codechef', counts: {} }))
    );
  }
  if (user.atcoderConnected && user.atcoderHandle) {
    tasks.push(
      fetchAcDailyCounts(user.atcoderHandle, tz)
        .then((counts) => ({ platform: 'atcoder', counts }))
        .catch(() => ({ platform: 'atcoder', counts: {} }))
    );
  }

  const results = await Promise.all(tasks);
  cache.set(cacheKey, { data: results, fetchedAt: Date.now() });
  return results;
}

module.exports = { getLifetimeHeatmap };
