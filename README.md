# CodeClub Leaderboard

A competitive programming leaderboard and practice hub built for CodeClub, KLE Tech's competitive programming club.

It pulls everyone's **Codeforces**, **LeetCode**, **CodeChef**, and **AtCoder** stats automatically and puts them side by side on a ranked leaderboard, so members can track their consistency, see where they stand against each other, and keep the momentum going year-round.

Rankings aren't based on raw rating or a plain problem count. Points come from problems solved, weighted by how hard each problem is. A Codeforces problem rated 3000 is worth 4600 points; an unrated one is worth 100. LeetCode problems score dynamically based on difficulty, acceptance rate, and submission volume. CodeChef and AtCoder problems scale by rating/task points as well. Grinding easy problems for volume doesn't get you far up the board.

Stats are tracked on a moving 7-day window, so the board reflects who's actually been active recently rather than who solved a pile of problems months ago and then went quiet.

## Who it's for

Current and incoming members of CodeClub. Anyone with a Codeforces, LeetCode, CodeChef, or AtCoder handle can register, verify and link their profiles, and show up on the board.

## What you can do on it

- **Live Leaderboard** — Ranked club standings weighted by problem difficulty over a rolling 7-day window across Codeforces, LeetCode, CodeChef, and AtCoder.
- **On-Demand Refresh** — Refresh your own stats per platform independently (each with a cooldown), alongside automatic periodic background refreshes.
- **Profile & Lifetime Heatmap** — View per-platform point breakdowns, linked handles, and a lifetime submission activity heatmap going back to 2023.
- **Sheets Tracker** — Track progress across curated problem sheets (Assiut, CP-31, Striver, and NeetCode) with automatic syncing from your linked Codeforces and LeetCode accounts.
- **Contests & Hackathons** — Browse upcoming and recent contests across platforms, plus hackathons.
- **Analytics** — Visualize club-wide and personal solving trends.
- **Discuss & Suggestions** — Ask questions, share resources, and submit feature requests or bug reports to club admins.
- **Light & Dark Mode** — Smooth theme switching with persistent preferences.

## Scoring

### Codeforces

Points scale with problem rating:

| Rating | Points | Rating | Points | Rating | Points |
|---|---|---|---|---|---|
| unrated | 100 | 1600 | 1800 | 2500 | 3500 |
| 800 | 200 | 1700 | 1900 | 2600 | 3800 |
| 900 | 300 | 1800 | 2200 | 2700 | 3900 |
| 1000 | 600 | 1900 | 2300 | 2800 | 4200 |
| 1100 | 700 | 2000 | 2600 | 2900 | 4300 |
| 1200 | 1000 | 2100 | 2700 | 3000 | 4600 |
| 1300 | 1100 | 2200 | 3000 | 3100 | 4700 |
| 1400 | 1400 | 2300 | 3100 | 3200 | 5000 |
| 1500 | 1500 | 2400 | 3400 | 3300 | 5100 |
| | | | | 3400 | 5400 |
| | | | | 3500 | 5500 |

### LeetCode

Points depend on difficulty, acceptance rate, and total submissions:

| Difficulty | Points range |
|---|---|
| Easy | 200–400 |
| Medium | 700–1200 |
| Hard | 1500–2500 |

`Final Score = Base Score × Acceptance Factor × Submission Factor`, rounded to the nearest 100 and clamped to the range above. Rarer, less-solved problems score higher within their band.

### CodeChef

Points scale with problem difficulty rating:

| Rating | Points | Rating | Points | Rating | Points |
|---|---|---|---|---|---|
| unrated / < 500 | 100 | 1400+ | 900 | 2300+ | 3200 |
| 500+ | 100 | 1500+ | 1100 | 2400+ | 3500 |
| 600+ | 150 | 1600+ | 1300 | 2500+ | 3800 |
| 700+ | 200 | 1700+ | 1500 | 2600+ | 4100 |
| 800+ | 250 | 1800+ | 1800 | 2700+ | 4400 |
| 900+ | 300 | 1900+ | 2000 | 2800+ | 4700 |
| 1000+ | 400 | 2000+ | 2300 | 2900+ | 5000 |
| 1100+ | 500 | 2100+ | 2600 | 3000+ | 5500 |
| 1200+ | 600 | 2200+ | 2900 | | |
| 1300+ | 700 | | | | |

### AtCoder

Points scale with AtCoder task points (with a difficulty rating fallback if task points are unavailable or `0`):

| Task Points | Difficulty Fallback | Leaderboard Points |
|---|---|---|
| unrated | — | 100 |
| 100 | 0–199 | 200 |
| 200 | 200–399 | 400 |
| 300 | 400–799 | 500 |
| 400 | 800–1199 | 800 |
| 500 | 1200–1399 | 1400 |
| 600 | 1400–1599 | 2000 |
| 700 | 1600–1799 | 2600 |
| 800 | 1800–1999 | 3200 |
| 900 | 2000–2199 | 3800 |
| 1000 | 2200–2399 | 4400 |
| 1100 | 2400–2599 | 5000 |
| 1200+ | 2600+ | 5500 |

## Project Structure

```text
codeclub-leaderboard/
├── frontend/   # React + Vite web app
└── backend/    # Express + MongoDB API, scrapers, and cron jobs
```

### Local Development

**Backend**
```bash
cd backend
npm install
npm start
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

## Site

https://codeclub-leaderboard.vercel.app

Built and maintained as an ongoing project for the club — not a one-off assignment. Stats refresh periodically on their own, and features get added as members ask for them.
