import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Snowflake } from 'lucide-react';
import { api, getSessionUser } from '../api';
import { useTheme } from '../context/ThemeContext';
import SidebarLayout from '../components/SidebarLayout';


export default function LeaderboardPage() {
  const [data, setData] = useState(null);
  const [loadingBoard, setLoadingBoard] = useState(true);
  const [error, setError] = useState('');
  const [refreshingCf, setRefreshingCf] = useState(false);
  const [refreshingLc, setRefreshingLc] = useState(false);
  const [refreshingCc, setRefreshingCc] = useState(false);
  const [refreshingAc, setRefreshingAc] = useState(false);
  const [cfMsg, setCfMsg] = useState('');
  const [lcMsg, setLcMsg] = useState('');
  const [ccMsg, setCcMsg] = useState('');
  const [acMsg, setAcMsg] = useState('');
  const [showInfo, setShowInfo] = useState(false);
  const { snowSpeed, setSnowSpeed } = useTheme();
  const user = getSessionUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) { navigate('/'); return; }
    loadLeaderboard();
  }, []);

  async function loadLeaderboard() {
    try {
      setLoadingBoard(true);
      const res = await api.currentLeaderboard();
      setData(res);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load leaderboard.');
    } finally {
      setLoadingBoard(false);
    }
  }

  async function handleRefreshCf() {
    setRefreshingCf(true);
    setCfMsg('');
    try {
      const res = await api.refreshCf();
      const added = res.pointsAdded || 0;
      setCfMsg(added > 0 ? `CF: +${added} points` : 'CF: No new solves found.');
      await loadLeaderboard();
    } catch (err) {
      setCfMsg(`CF: ${err.message}`);
    } finally {
      setRefreshingCf(false);
    }
  }

  async function handleRefreshLc() {
    setRefreshingLc(true);
    setLcMsg('');
    try {
      const res = await api.refreshLc();
      const added = res.pointsAdded || 0;
      setLcMsg(added > 0 ? `LC: +${added} points` : 'LC: No new solves found.');
      await loadLeaderboard();
    } catch (err) {
      setLcMsg(`LC: ${err.message}`);
    } finally {
      setRefreshingLc(false);
    }
  }

  async function handleRefreshCc() {
    setRefreshingCc(true);
    setCcMsg('');
    try {
      const res = await api.refreshCc();
      const added = res.pointsAdded || 0;
      setCcMsg(added > 0 ? `CC: +${added} points` : 'CC: No new solves found.');
      await loadLeaderboard();
    } catch (err) {
      setCcMsg(`CC: ${err.message}`);
    } finally {
      setRefreshingCc(false);
    }
  }

  async function handleRefreshAc() {
    setRefreshingAc(true);
    setAcMsg('');
    try {
      const res = await api.refreshAtcoder();
      const added = res.pointsAdded || 0;
      setAcMsg(added > 0 ? `AC: +${added} points` : 'AC: No new solves found.');
      await loadLeaderboard();
    } catch (err) {
      setAcMsg(`AC: ${err.message}`);
    } finally {
      setRefreshingAc(false);
    }
  }

  if (!user) return null;

  return (
    <SidebarLayout active="leaderboard">
      <div style={styles.titleRow} className="title-row">
        <div>
          <div style={styles.titleWithInfo}>
            <h1 style={styles.title}>Leaderboard</h1>
            <button
              style={styles.infoBtn}
              className="info-btn"
              onClick={() => setShowInfo(true)}
              aria-label="How scoring works"
              title="How scoring works"
            >
              i
            </button>
          </div>
          <div style={styles.snowControl}>
            <Snowflake size={13} color="var(--text-dim, #9CA3AF)" />
            <span style={styles.snowLabel}>Snow</span>
            <input
              type="range"
              min="0"
              max="3"
              step="0.1"
              value={snowSpeed}
              onChange={(e) => setSnowSpeed(parseFloat(e.target.value))}
              aria-label="Snowfall speed"
              style={styles.snowSlider}
            />
            <span style={styles.snowValue}>{snowSpeed === 0 ? 'Off' : `${snowSpeed.toFixed(1)}x`}</span>
          </div>
        </div>
        <div style={styles.refreshBtnGroup} className="refresh-btn-group">
          {[
            { key: 'cf', label: 'Refresh Codeforces', color: '#0EA5E9', loading: refreshingCf, onClick: handleRefreshCf, icon: <CfIcon /> },
            { key: 'lc', label: 'Refresh LeetCode', color: '#FFA116', loading: refreshingLc, onClick: handleRefreshLc, icon: <LeetCodeIcon /> },
            { key: 'cc', label: 'Refresh CodeChef', color: '#D48843', loading: refreshingCc, onClick: handleRefreshCc, icon: <CodeChefIcon /> },
            { key: 'ac', label: 'Refresh AtCoder', color: '#94A3B8', loading: refreshingAc, onClick: handleRefreshAc, icon: <AtCoderIcon /> },
          ].map(({ key, label, color, loading, onClick, icon }) => (
            <button
              key={key}
              style={styles.refreshBtn}
              className={`refresh-btn refresh-btn-${key}`}
              onClick={onClick}
              disabled={loading}
              aria-label={label}
              title={label}
            >
              <RefreshCw size={15} color={color} strokeWidth={2.2} className={loading ? 'spin-icon' : ''} />
              <span>{loading ? 'Checking…' : 'Refresh'}</span>
              {icon}
            </button>
          ))}
        </div>
      </div>

      {cfMsg && <div style={{ ...styles.refreshMsg, color: 'var(--cf-color, #7DD3FC)' }}>{cfMsg}</div>}
      {lcMsg && <div style={{ ...styles.refreshMsg, color: 'var(--lc-color, #FCD34D)' }}>{lcMsg}</div>}
      {ccMsg && <div style={{ ...styles.refreshMsg, color: '#D48843' }}>{ccMsg}</div>}
      {acMsg && <div style={{ ...styles.refreshMsg, color: 'var(--text, #E5E7EB)' }}>{acMsg}</div>}
      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.queue} className="leaderboard-queue">
        <div style={styles.queueHeader} className="leaderboard-queue-header">
          <span style={{ ...styles.col, width: '48px' }} className="queue-col-rank">RANK</span>
          <span style={{ ...styles.col, flex: 1 }}>USER</span>
          <span style={{ ...styles.col, width: '70px', textAlign: 'right' }} className="queue-col-cf">CF</span>
          <span style={{ ...styles.col, width: '70px', textAlign: 'right' }} className="queue-col-lc">LC</span>
          <span style={{ ...styles.col, width: '70px', textAlign: 'right' }} className="queue-col-cc">CC</span>
          <span style={{ ...styles.col, width: '70px', textAlign: 'right' }} className="queue-col-ac">AC</span>
          <span style={{ ...styles.col, width: '85px', textAlign: 'right', color: 'var(--text, #FFFFFF)' }} className="queue-col-points">TOTAL</span>
        </div>

        {loadingBoard ? (
          <div style={styles.empty}>Loading standings…</div>
        ) : data?.leaderboard?.length ? (
          data.leaderboard.map((row, idx) => (
            <div
              key={row.userId}
              className="row-hover leaderboard-queue-row"
              style={{
                ...styles.queueRow,
                ...(row.userId === user.id ? styles.queueRowSelf : {}),
                ...(idx === data.leaderboard.length - 1 ? { borderBottom: 'none' } : {})
              }}
              onClick={() => navigate(`/profile/${row.userId}`)}
            >
              <span style={{ ...styles.col, width: '48px' }} className="queue-col-rank">
                <RankBadge rank={row.rank} />
              </span>

              <span style={{ ...styles.col, flex: 1, display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                {row.cfHandle && (

                  <a href={`https://codeforces.com/profile/${row.cfHandle}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={styles.cfIconLink}
                    className="platform-icon-link"
                    title={`Open ${row.cfHandle} on Codeforces`}
                  >
                    <CfIcon />
                  </a>
                )}
                {row.lcUsername && (

                  <a href={`https://leetcode.com/${row.lcUsername}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={styles.cfIconLink}
                    className="platform-icon-link"
                    title={`Open ${row.lcUsername} on LeetCode`}
                  >
                    <LeetCodeIcon />
                  </a>
                )}
                {row.ccHandle && (

                  <a href={`https://www.codechef.com/users/${row.ccHandle}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={styles.cfIconLink}
                    className="platform-icon-link"
                    title={`Open ${row.ccHandle} on CodeChef`}
                  >
                    <CodeChefIcon />
                  </a>
                )}
                {row.atcoderHandle && (

                  <a href={`https://atcoder.jp/users/${row.atcoderHandle}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={styles.cfIconLink}
                    className="platform-icon-link"
                    title={`Open ${row.atcoderHandle} on AtCoder`}
                  >
                    <AtCoderIcon />
                  </a>
                )}
                <span
                  style={styles.nameLink}
                  className="user-name-link"
                  onClick={(e) => { e.stopPropagation(); navigate(`/profile/${row.userId}`); }}
                >
                  {row.cfHandle || row.lcUsername || row.ccHandle || row.atcoderHandle || row.name}
                </span>
              </span>

              <span style={{ ...styles.col, width: '70px', textAlign: 'right', color: 'var(--cf-color, #7DD3FC)', fontWeight: 600, fontSize: '15px' }} className="queue-col-cf">
                {row.codeforcesPoints}
              </span>

              <span style={{ ...styles.col, width: '70px', textAlign: 'right', color: 'var(--lc-color, #FB923C)', fontWeight: 600, fontSize: '15px' }} className="queue-col-lc">
                {row.leetcodePoints}
              </span>

              <span style={{ ...styles.col, width: '70px', textAlign: 'right', color: 'var(--cc-color, #A05A2C)', fontWeight: 600, fontSize: '15px' }} className="queue-col-cc">
                {row.codechefPoints || 0}
              </span>

              <span style={{ ...styles.col, width: '70px', textAlign: 'right', color: 'var(--ac-color, #4ADE80)', fontWeight: 600, fontSize: '15px' }} className="queue-col-ac">
                {row.atcoderPoints || 0}
              </span>

              <span style={{ ...styles.col, width: '85px', textAlign: 'right', fontWeight: 700, color: 'var(--text, #FFFFFF)', fontSize: '16px' }} className="queue-col-points">
                {row.totalPoints}
              </span>
            </div>
          ))
        ) : (
          <div style={styles.empty}>No solves recorded in the last 7 days. Be the first.</div>
        )}
      </div>

      <div style={styles.footer}>
        <div>made with love 💖</div>
        <div>by PTVRJ</div>
      </div>

      {showInfo && createPortal(<InfoModal onClose={() => setShowInfo(false)} />, document.body)}
    </SidebarLayout>
  );
}

const MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };

function RankBadge({ rank }) {
  if (MEDALS[rank]) {
    return <span>{MEDALS[rank]} <span style={{ color: 'var(--text, #FFFFFF)', fontSize: '13px', fontWeight: 600, fontFamily: "'Space Grotesk', sans-serif" }}>#{rank}</span></span>;
  }
  return <span style={{ color: 'var(--text, #FFFFFF)', fontWeight: 600, fontSize: '14px', fontFamily: "'Space Grotesk', sans-serif" }}>#{rank}</span>;
}

function CfIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="0.5" y="6" width="4" height="9" rx="1.2" fill="#FF7F00" />
      <rect x="6" y="3" width="4" height="12" rx="1.2" fill="#3776AB" />
      <rect x="11.5" y="0.5" width="4" height="14.5" rx="1.2" fill="#1FA83B" />
    </svg>
  );
}

function LeetCodeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M16.5 18.5L21 14l-4.5-4.5" stroke="#FFA116" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 14H9" stroke="#FFA116" strokeWidth="2" strokeLinecap="round" />
      <path d="M10 5L3 12l7 7" stroke="#B3B3B3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CodeChefIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#5B3219" />
      <path d="M10.7 10.05A2.75 2.75 0 1 0 10.7 13.95" stroke="#FFFFFF" strokeWidth="2.35" strokeLinecap="round" />
      <path d="M17.5 10.05A2.75 2.75 0 1 0 17.5 13.95" stroke="#FFFFFF" strokeWidth="2.35" strokeLinecap="round" />
    </svg>
  );
}

function AtCoderIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M7.5 5.2L9.2 3L12 4.6L14.8 3L16.5 5.2H7.5Z" fill="#D1D5DB" />
      <path
        d="M5.5 6.5H18.5V12.5C18.5 16.8 12 20.8 12 20.8C12 20.8 5.5 16.8 5.5 12.5V6.5Z"
        fill="#1F242D"
        stroke="#D1D5DB"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10.8" r="2.7" stroke="#9CA3AF" strokeWidth="1" />
      <ellipse cx="12" cy="10.8" rx="1.2" ry="2.7" stroke="#9CA3AF" strokeWidth="0.9" />
      <line x1="9.3" y1="10.8" x2="14.7" y2="10.8" stroke="#9CA3AF" strokeWidth="0.9" />
      <path d="M9.4 17.1L10.6 14.7L11.8 17.1" stroke="#F3F4F6" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.7 15.1A1.2 1.2 0 1 0 14.7 16.9" stroke="#F3F4F6" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}

const RATING_MAP = [
  [800, 200], [900, 300], [1000, 600], [1100, 700], [1200, 1000],
  [1300, 1100], [1400, 1400], [1500, 1500], [1600, 1800], [1700, 1900],
  [1800, 2200], [1900, 2300], [2000, 2600], [2100, 2700], [2200, 3000],
  [2300, 3100], [2400, 3400], [2500, 3500], [2600, 3800], [2700, 3900],
  [2800, 4200], [2900, 4300], [3000, 4600], [3100, 4700], [3200, 5000],
  [3300, 5100], [3400, 5400], [3500, 5500]
];
const UNRATED_POINTS = 100;

const LEETCODE_POINTS = [
  { difficulty: 'Easy', color: '#4CAF50', range: '200–400' },
  { difficulty: 'Medium', color: '#FFC107', range: '700–1200' },
  { difficulty: 'Hard', color: '#F44336', range: '1500–2500' }
];

const CODECHEF_MAP = [
  ['< 500 / Unrated', 100],
  ['500–599', 100],
  ['600–699', 150],
  ['700–799', 200],
  ['800–899', 250],
  ['900–999', 300],
  ['1000–1099', 400],
  ['1100–1199', 500],
  ['1200–1299', 600],
  ['1300–1399', 700],
  ['1400–1499', 900],
  ['1500–1599', 1100],
  ['1600–1699', 1300],
  ['1700–1799', 1500],
  ['1800–1899', 1800],
  ['1900–1999', 2000],
  ['2000–2099', 2300],
  ['2100–2199', 2600],
  ['2200–2299', 2900],
  ['2300–2399', 3200],
  ['2400–2499', 3500],
  ['2500–2599', 3800],
  ['2600–2699', 4100],
  ['2700–2799', 4400],
  ['2800–2899', 4700],
  ['2900–2999', 5000],
  ['3000+', 5500]
];

const ATCODER_MAP = [
  ['< 100 pt / Unrated', 100],
  ['100 pt', 200],
  ['200 pt', 400],
  ['300 pt', 500],
  ['400 pt', 800],
  ['500 pt', 1400],
  ['600 pt', 2000],
  ['700 pt', 2600],
  ['800 pt', 3200],
  ['900 pt', 3800],
  ['1000 pt', 4400],
  ['1100 pt', 5000],
  ['1200+ pt', 5500]
];

function InfoModal({ onClose }) {
  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()} className="scale-in">
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>How this works</h2>
          <button style={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div style={styles.modalBody}>
          <section style={styles.section}>
            <div style={styles.sectionTitle}>Supported platforms</div>
            <ul style={styles.list}>
              <li>Codeforces Accepted submissions are scored.</li>
              <li>LeetCode Accepted submissions are scored.</li>
              <li>CodeChef Accepted submissions are scored.</li>
              <li>AtCoder Accepted submissions are scored.</li>
              <li>All platforms contribute toward your <strong>Total Points</strong>.</li>
            </ul>
          </section>

          <section style={styles.section}>
            <div style={styles.sectionTitle}>Codeforces scoring</div>
            <ul style={styles.list}>
              <li>Connect your handle on your Profile page — accepted submissions within the trailing 7-day window are counted.</li>
              <li>Only <strong>Accepted (AC)</strong> submissions count.</li>
              <li>Each problem counts once — resubmitting doesn't add points again.</li>
              <li>Points scale according to problem difficulty rating mapped to standard rating brackets.</li>
              <li>Unrated problems award {UNRATED_POINTS} points.</li>
            </ul>
          </section>

          <section style={styles.section}>
            <div style={styles.sectionTitle}>CodeChef scoring</div>
            <ul style={styles.list}>
              <li>Connect your CodeChef handle on your Profile page by submitting non-compiling code to problem TEST.</li>
              <li>Only <strong>Accepted (100 pts)</strong> solutions count.</li>
              <li>Each problem awards points once within the 7-day rolling window.</li>
              <li>Points scale based on problem difficulty rating intervals (see table below).</li>
            </ul>
          </section>

          <section style={styles.section}>
            <div style={styles.sectionTitle}>AtCoder scoring</div>
            <ul style={styles.list}>
              <li>Connect your AtCoder handle on your Profile page by setting your Affiliation in profile settings.</li>
              <li>Only <strong>Accepted (AC)</strong> solutions count.</li>
              <li>Each problem awards points once within the 7-day rolling window.</li>
              <li>Points scale based on problem task points: 100 pt → 200, 200 pt → 400, 300 pt → 500, 400 pt → 800, 500 pt → 1400, etc. (see table below).</li>
            </ul>
          </section>

          <section style={styles.section}>
            <div style={styles.sectionTitle}>LeetCode scoring</div>
            <ul style={styles.list}>
              <li>Only <strong>Accepted</strong> submissions are scored.</li>
              <li>Each problem awards points only once.</li>
              <li>Points depend on difficulty, acceptance rate, and popularity.</li>
              <li>Final scores are rounded to the nearest <strong>100</strong>.</li>
            </ul>
          </section>

          <section style={styles.section}>
            <div style={styles.sectionTitle}>The 7-day window</div>
            <ul style={styles.list}>
              <li>The board always shows points from solves accepted in the <strong>trailing 7 days</strong>, recalculated live — no fixed weekly reset.</li>
              <li>A solve ages out after 7 days, but it's never un-scored — it just stops counting toward the current total.</li>
              <li>Only people with at least one solve in the current 7-day window appear in the ranking.</li>
            </ul>
          </section>

          <section style={styles.section}>
            <div style={styles.sectionTitle}>Codeforces rating → points</div>
            <div style={styles.ratingGrid}>
              <div style={styles.ratingCell}>
                <span className="mono" style={styles.ratingNum}>unrated</span>
                <span className="mono" style={styles.ratingPts}>{UNRATED_POINTS}</span>
              </div>
              {RATING_MAP.map(([rating, points]) => (
                <div key={rating} style={styles.ratingCell}>
                  <span className="mono" style={styles.ratingNum}>{rating}</span>
                  <span className="mono" style={styles.ratingPts}>{points}</span>
                </div>
              ))}
            </div>
          </section>

          <section style={styles.section}>
            <div style={styles.sectionTitle}>CodeChef rating → points</div>
            <div style={styles.ratingGrid}>
              {CODECHEF_MAP.map(([range, points]) => (
                <div key={range} style={styles.ratingCell}>
                  <span className="mono" style={{ ...styles.ratingNum, fontSize: '9px' }}>{range}</span>
                  <span className="mono" style={{ ...styles.ratingPts, color: 'var(--cc-color, #A05A2C)' }}>{points}</span>
                </div>
              ))}
            </div>
          </section>

          <section style={styles.section}>
            <div style={styles.sectionTitle}>AtCoder points → leaderboard points</div>
            <div style={styles.ratingGrid}>
              {ATCODER_MAP.map(([range, points]) => (
                <div key={range} style={styles.ratingCell}>
                  <span className="mono" style={{ ...styles.ratingNum, fontSize: '9px' }}>{range}</span>
                  <span className="mono" style={{ ...styles.ratingPts, color: 'var(--ac-color, #9CA3AF)' }}>{points}</span>
                </div>
              ))}
            </div>
          </section>

          <section style={styles.section}>
            <div style={styles.sectionTitle}>LeetCode difficulty → possible points</div>
            <div style={styles.lcGrid}>
              {LEETCODE_POINTS.map(item => (
                <div key={item.difficulty} style={styles.ratingCell}>
                  <span className="mono" style={styles.ratingNum}>{item.difficulty}</span>
                  <span className="mono" style={{ ...styles.ratingPts, color: item.color }}>{item.range}</span>
                </div>
              ))}
            </div>
          </section>

          <section style={styles.section}>
            <div style={styles.sectionTitle}>Scoring formula</div>
            <div className="mono" style={styles.formulaBox}>
              Final Score = Base Score × Acceptance Factor × Submission Factor
              <br /><br />
              Acceptance Factor = 1 + (50 − Acceptance Rate) / 100
              <br />
              Submission Factor = 1 + log₁₀(50,000,000 / Total Submissions) × 0.08
              <br /><br />
              Final Score = Round to nearest 100
              <br />
              Clamp to the range shown above.
            </div>
            <div style={styles.formulaNote}>
              Points depend on the problem's <strong>difficulty</strong>, <strong>acceptance rate</strong>, and <strong>popularity</strong>.
              <br />
              Scores are rounded to the nearest <strong>100</strong>.
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh' },
  footer: {
    textAlign: 'center',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '14px',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.45))',
    padding: '40px 0 24px',
    lineHeight: 1.8
  },
  headerRight: { display: 'flex', gap: 'var(--space-2)' },
  main: { maxWidth: '860px', margin: '0 auto', padding: 'var(--space-5) var(--space-4)' },
  titleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 'var(--space-4)',
    marginTop: 0,
    gap: '16px',
    flexWrap: 'wrap'
  },
  eyebrow: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '12px',
    color: 'var(--text, #FFFFFF)',
    letterSpacing: '3.5px',
    fontWeight: 600,
    textTransform: 'uppercase',
    marginBottom: 'var(--space-1)'
  },
  title: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '34px',
    margin: 0,
    letterSpacing: '0.5px',
    fontWeight: 700,
    color: 'var(--text, #FFFFFF)'
  },
  titleWithInfo: { display: 'flex', alignItems: 'center', gap: '12px' },
  snowControl: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '8px'
  },
  snowLabel: {
    fontSize: '12px',
    fontWeight: 500,
    color: 'var(--text-dim, #9CA3AF)',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  snowSlider: {
    width: '96px',
    accentColor: '#9CA3AF',
    cursor: 'pointer'
  },
  snowValue: {
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--text, #E5E7EB)',
    fontFamily: "'Space Grotesk', sans-serif",
    minWidth: '30px'
  },
  infoBtn: {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    border: '1px solid var(--border-hover, rgba(255, 255, 255, 0.18))',
    background: 'var(--card-bg, rgba(255, 255, 255, 0.05))',
    color: 'var(--text, #FFFFFF)',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '13px',
    fontWeight: 600,
    fontStyle: 'italic',
    lineHeight: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
  },
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'var(--modal-overlay, rgba(0,0,0,0.7))',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 'var(--space-4)',
    zIndex: 100
  },
  modal: {
    background: 'var(--modal-bg, rgba(10, 12, 17, 0.95))',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.1))',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderRadius: '14px',
    maxWidth: '620px',
    width: '100%',
    maxHeight: '85vh',
    overflowY: 'auto',
    boxShadow: 'var(--card-shadow, 0 24px 60px rgba(0, 0, 0, 0.8))',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 'var(--space-4)',
    borderBottom: '1px solid var(--border, rgba(255, 255, 255, 0.08))',
    position: 'sticky',
    top: 0,
    background: 'var(--modal-header-bg, rgba(11, 14, 20, 0.98))',
    backdropFilter: 'blur(12px)',
    zIndex: 10
  },
  modalTitle: { margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text, #FFFFFF)', fontFamily: "'Space Grotesk', sans-serif" },
  closeBtn: { background: 'transparent', border: 'none', color: 'var(--text-dim, rgba(255, 255, 255, 0.6))', fontSize: '16px', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif" },
  modalBody: { padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' },
  section: {},
  sectionTitle: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: '13px',
    letterSpacing: '1px',
    fontWeight: 600,
    color: 'var(--accent-gold, #FBBF24)',
    marginBottom: 'var(--space-2)'
  },
  list: {
    margin: 0,
    paddingLeft: '18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    fontSize: '13px',
    color: 'var(--text-secondary, rgba(255, 255, 255, 0.85))',
    lineHeight: 1.6,
    fontFamily: "'Space Grotesk', sans-serif"
  },
  ratingGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(70px, 1fr))',
    gap: '6px'
  },
  lcGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))',
    gap: '10px'
  },
  ratingCell: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '2px',
    padding: '6px 4px',
    background: 'var(--surface-raised, rgba(255, 255, 255, 0.04))',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.08))',
    borderRadius: 'var(--radius-sm)'
  },
  ratingNum: { fontSize: '11px', color: 'var(--text-dim, rgba(255, 255, 255, 0.5))', fontFamily: "'Space Grotesk', sans-serif" },
  ratingPts: { fontSize: '13px', color: 'var(--cf-color, #7DD3FC)', fontWeight: 600, fontFamily: "'Space Grotesk', sans-serif" },
  formulaBox: {
    marginTop: '10px',
    padding: '12px',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.1))',
    borderRadius: 'var(--radius-sm)',
    background: 'var(--surface-raised, rgba(255, 255, 255, 0.03))',
    overflowX: 'auto',
    fontSize: '13px',
    lineHeight: 1.8,
    color: 'var(--text-secondary, rgba(255, 255, 255, 0.75))',
    fontFamily: "'Space Grotesk', monospace"
  },
  formulaNote: {
    marginTop: '14px',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.65))',
    lineHeight: 1.7,
    fontSize: '13px',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  refreshBtnGroup: {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap',
    flex: 1
  },
  refreshBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    flex: 1,
    background: '#26292E',
    border: '1px solid #4B5563',
    color: '#E5E7EB',
    borderRadius: '10px',
    padding: '10px 18px',
    fontSize: '14px',
    fontWeight: 600,
    letterSpacing: '0.2px',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    cursor: 'pointer'
  },
  refreshMsg: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: '14px',
    fontWeight: 500,
    color: 'var(--accent-gold, #FCD34D)',
    marginBottom: 'var(--space-3)'
  },
  error: { color: 'var(--accent-red, #F87171)', marginBottom: 'var(--space-3)', fontFamily: "'Space Grotesk', sans-serif", fontSize: '13px' },
  queue: {
    marginTop: 0,
    background: 'var(--card-bg, rgba(10, 12, 17, 0.72))',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
    borderRadius: '14px',
    overflow: 'hidden',
    boxShadow: 'var(--card-shadow, 0 24px 60px rgba(0, 0, 0, 0.75))'
  },
  queueHeader: {
    display: 'flex',
    gap: '10px',
    padding: '14px 22px',
    background: 'var(--surface-raised, rgba(255, 255, 255, 0.025))',
    borderBottom: '1px solid var(--border, rgba(255, 255, 255, 0.06))'
  },
  col: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '13px',
    color: 'var(--text, #FFFFFF)',
    fontWeight: 600,
    letterSpacing: '1px'
  },
  queueRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '16px 22px',
    background: 'transparent',
    borderBottom: '1px solid var(--border, rgba(255, 255, 255, 0.05))',
    cursor: 'pointer'
  },
  queueRowSelf: {
    background: 'rgba(251, 191, 36, 0.08)',
    borderLeft: '2px solid rgba(251, 191, 36, 0.85)'
  },
  cfIconLink: { display: 'flex', alignItems: 'center', flexShrink: 0 },
  nameLink: {
    color: 'var(--text, #FFFFFF)',
    fontWeight: 600,
    fontSize: '15px',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    cursor: 'pointer',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  empty: { padding: 'var(--space-5)', textAlign: 'center', color: 'var(--text-dim, rgba(255, 255, 255, 0.55))', fontFamily: "'Space Grotesk', sans-serif", fontSize: '14px' }
};

