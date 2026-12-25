import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, CalendarDays, Search, Clock, Sparkles, RefreshCw, Trophy, Flame } from 'lucide-react';
import { api, getSessionUser } from '../api';
import SidebarLayout from '../components/SidebarLayout';

const CF_DIVISION_ORDER = ['Div. 1', 'Div. 2', 'Div. 3', 'Div. 4', 'Div. 1 + 2', 'Educational', 'Global', 'Other'];
const LC_CATEGORY_ORDER = ['Upcoming & Live', 'Weekly Contest', 'Biweekly Contest', 'Past Contests'];
const CC_CATEGORY_ORDER = ['Upcoming & Live', 'Starters', 'Cook-Off', 'Lunchtime', 'DSA Challenges', 'Other Contests'];
const AC_CATEGORY_ORDER = ['Upcoming & Live', 'ABC', 'ARC', 'AGC', 'AHC', 'Other Contests'];

function CodeChefIcon({ size = 18, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style} xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#5B3219" />
      <path d="M10.7 10.05A2.75 2.75 0 1 0 10.7 13.95" stroke="#FFFFFF" strokeWidth="2.35" strokeLinecap="round" />
      <path d="M17.5 10.05A2.75 2.75 0 1 0 17.5 13.95" stroke="#FFFFFF" strokeWidth="2.35" strokeLinecap="round" />
    </svg>
  );
}

function AtCoderIcon({ size = 18, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style} xmlns="http://www.w3.org/2000/svg">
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

function limitGroupedContests(grouped = {}, maxFinishedPerGroup = 3) {
  const filteredGrouped = {};
  let count = 0;

  for (const [key, list] of Object.entries(grouped)) {
    if (!Array.isArray(list)) continue;

    const active = list.filter(c => c.phase === 'BEFORE' || c.phase === 'CODING');
    const finished = list
      .filter(c => c.phase !== 'BEFORE' && c.phase !== 'CODING')
      .sort((a, b) => (b.startTimeSeconds || 0) - (a.startTimeSeconds || 0))
      .slice(0, maxFinishedPerGroup);

    const kept = [...active, ...finished];
    if (kept.length > 0) {
      filteredGrouped[key] = kept;
      count += kept.length;
    }
  }
  return { grouped: filteredGrouped, count };
}

export default function ContestsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [platform, setPlatform] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const user = getSessionUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }
    fetchContests();
  }, []);

  function fetchContests() {
    setLoading(true);
    setError('');
    api.contests()
      .then(res => setData(res))
      .catch(err => setError(err.message || 'Failed to load contests.'))
      .finally(() => setLoading(false));
  }

  if (!user) return null;

  const cfLimited = limitGroupedContests(data?.codeforces?.grouped);
  const lcLimited = limitGroupedContests(data?.leetcode?.grouped);
  const ccLimited = limitGroupedContests(data?.codechef?.grouped);
  const acLimited = limitGroupedContests(data?.atcoder?.grouped);

  const cfGrouped = cfLimited.grouped;
  const lcGrouped = lcLimited.grouped;
  const ccGrouped = ccLimited.grouped;
  const acGrouped = acLimited.grouped;
  const stats = {
    ...(data?.stats || { upcomingCount: 0, liveCount: 0 }),
    cfCount: cfLimited.count,
    lcCount: lcLimited.count,
    ccCount: ccLimited.count,
    acCount: acLimited.count,
    totalCount: cfLimited.count + lcLimited.count + ccLimited.count + acLimited.count
  };

  const cfDivisions = CF_DIVISION_ORDER.filter(d => cfGrouped[d]?.length);
  const lcCategories = LC_CATEGORY_ORDER.filter(c => lcGrouped[c]?.length);
  const ccCategories = CC_CATEGORY_ORDER.filter(c => ccGrouped[c]?.length);
  const acCategories = AC_CATEGORY_ORDER.filter(c => acGrouped[c]?.length);

  function filterContest(c) {
    if (statusFilter === 'upcoming' && c.phase !== 'BEFORE') return false;
    if (statusFilter === 'live' && c.phase !== 'CODING') return false;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const name = String(c.name || '').toLowerCase();
      const division = String(c.division || '').toLowerCase();
      return name.includes(q) || division.includes(q);
    }
    return true;
  }

  function formatDuration(sec) {
    if (!sec) return '1h 30m';
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    return hrs > 0 ? `${hrs}h ${mins > 0 ? `${mins}m` : ''}` : `${mins}m`;
  }

  return (
    <SidebarLayout active="contests">
      <div style={styles.container}>
        <div style={styles.headerRow} className="contests-header-row">
          <div>
            <h1 style={styles.title}>Contests &amp; Competitions</h1>
          </div>

          <div style={styles.headerControls}>
            <button
              style={styles.refreshBtn}
              onClick={fetchContests}
              disabled={loading}
              title="Refresh Contests"
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
              {loading ? 'Fetching...' : 'Refresh'}
            </button>

            <div style={styles.platformPickerWrap}>
              <span style={styles.platformPickerLabel}>PLATFORM</span>
              <select
                value={platform}
                onChange={e => setPlatform(e.target.value)}
                style={styles.platformSelect}
                aria-label="Select contest platform"
              >
                <option value="all" style={styles.selectOption}>
                  All Platforms ({loading ? '-' : stats.totalCount})
                </option>
                <option value="codeforces" style={styles.selectOption}>
                  Codeforces ({loading ? '-' : stats.cfCount})
                </option>
                <option value="leetcode" style={styles.selectOption}>
                  LeetCode ({loading ? '-' : stats.lcCount})
                </option>
                <option value="codechef" style={styles.selectOption}>
                  CodeChef ({loading ? '-' : stats.ccCount || 0})
                </option>
                <option value="atcoder" style={styles.selectOption}>
                  AtCoder ({loading ? '-' : stats.acCount || 0})
                </option>
              </select>
            </div>
          </div>
        </div>

        <div style={styles.controlsBar} className="mobile-stack">

          <div style={styles.searchAndFilters} className="mobile-stack">
            <div style={styles.searchWrapper} className="mobile-full-width">
              <Search size={16} style={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search contests..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={styles.searchInput}
              />
            </div>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={styles.selectFilter}
              className="mobile-full-width"
            >
              <option value="all">All Phases</option>
              <option value="upcoming">Upcoming Only</option>
              <option value="live">Live Only</option>
            </select>
          </div>
        </div>

        {error && <div style={styles.error}>{error}</div>}
        {loading && <div style={styles.empty}>Loading contests...</div>}

        {!loading && (platform === 'all' || platform === 'codeforces') && (
          <div style={{ marginBottom: '40px' }}>
            <div style={styles.platformHeader}>
              <Trophy size={18} color="#7DD3FC" style={{ marginRight: '8px' }} />
              <span style={{ color: '#7DD3FC' }}>Codeforces Contests</span>
            </div>

            {cfDivisions.map(div => {
              const list = cfGrouped[div].filter(filterContest);
              if (list.length === 0) return null;

              return (
                <section key={div} style={styles.section}>
                  <div style={styles.sectionTitle}>{div}</div>
                  <div style={styles.grid} className="contests-grid-responsive">
                    {list.map(c => (
                      <a
                        key={c.id}
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        style={styles.card}
                        className="contest-card contest-card-cf"
                      >
                        <div style={styles.cardTop}>
                          <div style={styles.badgeRow}>
                            <span style={{ ...styles.phaseBadge, ...phaseStyle(c.phase) }}>
                              {phaseLabel(c.phase)}
                            </span>
                          </div>
                          <ExternalLink size={14} color="var(--text-dim, rgba(255, 255, 255, 0.4))" />
                        </div>

                        <div style={styles.cardName}>{c.name}</div>

                        <div style={styles.cardMetaRow}>
                          <div style={styles.cardMeta}>
                            {c.startTimeSeconds
                              ? new Date(c.startTimeSeconds * 1000).toLocaleString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                              : 'TBA'}
                          </div>
                          <div style={styles.durationPill}>
                            {formatDuration(c.durationSeconds)}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {!loading && (platform === 'all' || platform === 'leetcode') && (
          <div style={{ marginBottom: '40px' }}>
            <div style={styles.platformHeader}>
              <Flame size={18} color="var(--lc-color, #FCD34D)" style={{ marginRight: '8px' }} />
              <span style={{ color: 'var(--lc-color, #FCD34D)' }}>LeetCode Contests</span>
            </div>

            {lcCategories.map(cat => {
              const list = lcGrouped[cat].filter(filterContest);
              if (list.length === 0) return null;

              return (
                <section key={cat} style={styles.section}>
                  <div style={styles.sectionTitle}>{cat}</div>
                  <div style={styles.grid} className="contests-grid-responsive">
                    {list.map(c => (
                      <a
                        key={c.id}
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        style={styles.card}
                        className="contest-card contest-card-lc"
                      >
                        <div style={styles.cardTop}>
                          <div style={styles.badgeRow}>
                            <span style={{ ...styles.phaseBadge, ...phaseStyle(c.phase) }}>
                              {phaseLabel(c.phase)}
                            </span>
                          </div>
                          <ExternalLink size={14} color="var(--text-dim, rgba(255, 255, 255, 0.4))" />
                        </div>

                        <div style={styles.cardName}>{c.name}</div>

                        <div style={styles.cardMetaRow}>
                          <div style={styles.cardMeta}>
                            {c.startTimeSeconds
                              ? new Date(c.startTimeSeconds * 1000).toLocaleString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                              : 'TBA'}
                          </div>
                          <div style={styles.durationPill}>
                            {formatDuration(c.durationSeconds)}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {!loading && (platform === 'all' || platform === 'codechef') && (
          <div style={{ marginBottom: '40px' }}>
            <div style={styles.platformHeader}>
              <CodeChefIcon size={18} color="#D48843" style={{ marginRight: '8px' }} />
              <span style={{ color: '#D48843' }}>CodeChef Contests</span>
            </div>

            {ccCategories.map(cat => {
              const list = ccGrouped[cat].filter(filterContest);
              if (list.length === 0) return null;

              return (
                <section key={cat} style={styles.section}>
                  <div style={styles.sectionTitle}>{cat}</div>
                  <div style={styles.grid}>
                    {list.map(c => (
                      <a
                        key={c.id}
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ ...styles.card, borderColor: 'rgba(212, 136, 67, 0.25)' }}
                        className="row-hover"
                      >
                        <div style={styles.cardTop}>
                          <div style={styles.badgeRow}>
                            <span style={{ ...styles.phaseBadge, ...phaseStyle(c.phase) }}>
                              {phaseLabel(c.phase)}
                            </span>
                          </div>
                          <ExternalLink size={13} color="var(--text-dim)" />
                        </div>

                        <div style={styles.cardName}>{c.name}</div>

                        <div style={styles.cardMetaRow}>
                          <div style={styles.cardMeta} className="mono">
                            {c.startTimeSeconds
                              ? new Date(c.startTimeSeconds * 1000).toLocaleString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              : 'TBA'}
                          </div>
                          <div style={styles.durationPill}>
                            {formatDuration(c.durationSeconds)}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {!loading && (platform === 'all' || platform === 'atcoder') && (
          <div style={{ marginBottom: '40px' }}>
            <div style={styles.platformHeader}>
              <AtCoderIcon size={18} style={{ marginRight: '8px' }} />
              <span style={{ color: 'var(--ac-color, #9CA3AF)' }}>AtCoder Contests</span>
            </div>

            {acCategories.map(cat => {
              const list = acGrouped[cat].filter(filterContest);
              if (list.length === 0) return null;

              return (
                <section key={cat} style={styles.section}>
                  <div style={styles.sectionTitle}>{cat}</div>
                  <div style={styles.grid}>
                    {list.map(c => (
                      <a
                        key={c.id}
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ ...styles.card, borderColor: 'rgba(74, 222, 128, 0.25)' }}
                        className="row-hover"
                      >
                        <div style={styles.cardTop}>
                          <div style={styles.badgeRow}>
                            <span style={{ ...styles.phaseBadge, ...phaseStyle(c.phase) }}>
                              {phaseLabel(c.phase)}
                            </span>
                          </div>
                          <ExternalLink size={13} color="var(--text-dim)" />
                        </div>

                        <div style={styles.cardName}>{c.name}</div>

                        <div style={styles.cardMetaRow}>
                          <div style={styles.cardMeta} className="mono">
                            {c.startTimeSeconds
                              ? new Date(c.startTimeSeconds * 1000).toLocaleString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              : 'TBA'}
                          </div>
                          <div style={styles.durationPill}>
                            {formatDuration(c.durationSeconds)}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {!loading && stats.totalCount === 0 && !error && (
          <div style={styles.empty}>No contests found right now.</div>
        )}
      </div>
    </SidebarLayout>
  );
}

function phaseLabel(phase) {
  if (phase === 'BEFORE') return 'UPCOMING';
  if (phase === 'CODING') return 'LIVE';
  return 'FINISHED';
}

function phaseStyle(phase) {
  if (phase === 'BEFORE') return { background: 'var(--accent-gold-dim, rgba(252, 211, 77, 0.12))', color: 'var(--accent-gold, #FCD34D)', border: '1px solid var(--accent-gold-dim, rgba(252, 211, 77, 0.25))' };
  if (phase === 'CODING') return { background: 'var(--accent-green-dim, rgba(94, 234, 212, 0.12))', color: 'var(--accent-green, #5EEAD4)', border: '1px solid var(--accent-green-dim, rgba(94, 234, 212, 0.3))' };
  return { background: 'var(--surface-raised, rgba(255, 255, 255, 0.05))', color: 'var(--text-dim, rgba(255, 255, 255, 0.45))', border: '1px solid var(--border, rgba(255, 255, 255, 0.08))' };
}

const styles = {
  container: {
    maxWidth: '1240px',
    margin: '0 auto',
    paddingBottom: '40px'
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: '22px',
    gap: '16px',
    flexWrap: 'wrap'
  },
  headerControls: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '10px',
    flexWrap: 'nowrap',
    flexShrink: 0
  },
  platformPickerWrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: '215px'
  },
  platformPickerLabel: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '11px',
    fontWeight: 600,
    letterSpacing: '1.6px',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.55))'
  },
  platformSelect: {
    background: 'var(--input-bg, rgba(10, 13, 19, 0.85))',
    color: 'var(--input-text, #FFFFFF)',
    border: '1px solid var(--input-border, rgba(255, 255, 255, 0.14))',
    borderRadius: '10px',
    padding: '9px 14px',
    fontSize: '13.5px',
    fontWeight: 600,
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    outline: 'none',
    cursor: 'pointer'
  },
  selectOption: {
    background: 'var(--dropdown-bg, #0C1017)',
    color: 'var(--text, #FFFFFF)'
  },
  eyebrow: {
    display: 'flex',
    alignItems: 'center',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '12px',
    fontWeight: 600,
    letterSpacing: '2.5px',
    color: 'var(--text, #FFFFFF)',
    marginBottom: '8px',
    textTransform: 'uppercase'
  },
  title: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: 'clamp(24px, 4vw, 32px)',
    fontWeight: 700,
    margin: 0,
    letterSpacing: '-0.3px',
    color: 'var(--text, #FFFFFF)'
  },
  subtitle: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    color: 'var(--text-secondary, rgba(255, 255, 255, 0.65))',
    fontSize: '14px',
    lineHeight: '1.5',
    margin: '8px 0 0 0',
    maxWidth: '650px'
  },
  refreshBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    background: 'var(--surface-raised, rgba(255, 255, 255, 0.04))',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.14))',
    borderRadius: '10px',
    color: 'var(--text, #FFFFFF)',
    padding: '9px 18px',
    fontSize: '13px',
    fontWeight: 600,
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    letterSpacing: '0.3px',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
    cursor: 'pointer',
    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
  },
  statsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
    gap: '14px',
    marginBottom: '26px'
  },
  statCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    background: 'var(--card-bg, rgba(10, 13, 19, 0.72))',
    border: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
    borderRadius: '14px',
    padding: '16px 18px',
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
    boxShadow: 'var(--card-shadow, 0 12px 30px rgba(0, 0, 0, 0.55))',
    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
  },
  statIconWrapper: {
    width: '40px',
    height: '40px',
    borderRadius: '11px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  statValue: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '18px',
    fontWeight: 700,
    color: 'var(--text, #FFFFFF)',
    letterSpacing: '0.2px'
  },
  statLabel: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '12px',
    fontWeight: 500,
    color: 'var(--text-dim, rgba(255, 255, 255, 0.55))',
    marginTop: '3px'
  },
  controlsBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '28px',
    flexWrap: 'wrap'
  },
  tabsContainer: {
    display: 'flex',
    background: 'var(--card-bg, rgba(10, 13, 19, 0.72))',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.08))',
    borderRadius: '12px',
    padding: '5px',
    gap: '4px',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    boxShadow: 'var(--card-shadow, 0 8px 24px rgba(0, 0, 0, 0.4))'
  },
  tab: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    whiteSpace: 'nowrap',
    background: 'transparent',
    border: '1px solid transparent',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.65))',
    padding: '8px 16px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: 500,
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    cursor: 'pointer',
    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
  },
  tabActive: {
    background: 'rgba(67, 0, 255, 0.1)',
    border: '1px solid rgba(67, 0, 255, 0.3)',
    color: 'var(--text, #FFFFFF)',
    fontWeight: 600,
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
  },
  tabActiveCF: {
    background: 'var(--cf-dim, rgba(99, 223, 255, 0.1))',
    border: '1px solid var(--cf-border, rgba(99, 223, 255, 0.3))',
    color: 'var(--cf-color, #7DD3FC)',
    fontWeight: 600,
    boxShadow: '0 2px 10px rgba(99, 223, 255, 0.15)'
  },
  tabActiveLC: {
    background: 'var(--lc-dim, rgba(252, 211, 77, 0.1))',
    border: '1px solid var(--lc-border, rgba(252, 211, 77, 0.3))',
    color: 'var(--lc-color, #FCD34D)',
    fontWeight: 600,
    boxShadow: '0 2px 10px rgba(252, 211, 77, 0.15)'
  },
  tabActiveCC: {
    background: 'rgba(212, 136, 67, 0.3)',
    color: '#D48843',
    fontWeight: 600
  },
  tabActiveAC: {
    background: 'rgba(74, 222, 128, 0.2)',
    border: '1px solid rgba(74, 222, 128, 0.4)',
    color: 'var(--ac-color, #9CA3AF)',
    fontWeight: 600
  },
  searchAndFilters: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
    flex: 1,
    justifyContent: 'space-between'
  },
  searchWrapper: {
    position: 'relative',
    minWidth: '240px',
    flex: 1
  },
  searchIcon: {
    position: 'absolute',
    left: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.45))'
  },
  searchInput: {
    width: '100%',
    background: 'var(--input-bg, rgba(10, 13, 19, 0.72))',
    border: '1px solid var(--input-border, rgba(255, 255, 255, 0.09))',
    borderRadius: '10px',
    padding: '9px 14px 9px 38px',
    color: 'var(--input-text, #FFFFFF)',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '13px',
    outline: 'none',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    transition: 'all 0.2s ease'
  },
  selectFilter: {
    background: 'var(--input-bg, rgba(10, 13, 19, 0.72))',
    border: '1px solid var(--input-border, rgba(255, 255, 255, 0.09))',
    borderRadius: '10px',
    padding: '9px 14px',
    color: 'var(--input-text, #FFFFFF)',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '13px',
    outline: 'none',
    cursor: 'pointer',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    transition: 'all 0.2s ease'
  },
  platformHeader: {
    display: 'flex',
    alignItems: 'center',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '18px',
    fontWeight: 700,
    letterSpacing: '0.4px',
    marginBottom: '18px',
    paddingBottom: '10px',
    borderBottom: '1px solid var(--border, rgba(255, 255, 255, 0.08))'
  },
  section: { marginBottom: '26px' },
  sectionTitle: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '12px',
    fontWeight: 600,
    letterSpacing: '1.8px',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.55))',
    textTransform: 'uppercase',
    marginBottom: '14px',
    userSelect: 'none'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
    gap: '16px'
  },
  card: {
    display: 'block',
    background: 'var(--card-bg, rgba(10, 13, 19, 0.72))',
    border: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
    borderRadius: '14px',
    padding: '18px',
    textDecoration: 'none',
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
    boxShadow: 'var(--card-shadow, 0 12px 30px rgba(0, 0, 0, 0.55))',
    transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
  },
  cardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px'
  },
  badgeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  platformBadge: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '0.8px',
    padding: '3px 9px',
    borderRadius: '999px',
    textTransform: 'uppercase'
  },
  phaseBadge: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '0.8px',
    padding: '3px 9px',
    borderRadius: '999px',
    userSelect: 'none'
  },
  cardName: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '15px',
    fontWeight: 600,
    color: 'var(--text, #FFFFFF)',
    marginBottom: '12px',
    lineHeight: '1.4'
  },
  cardMetaRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px'
  },
  cardMeta: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '12px',
    fontWeight: 500,
    color: 'var(--text-dim, rgba(255, 255, 255, 0.55))'
  },
  durationPill: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '11px',
    fontWeight: 500,
    color: 'var(--text-secondary, rgba(255, 255, 255, 0.65))',
    background: 'var(--surface-raised, rgba(255, 255, 255, 0.05))',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.1))',
    borderRadius: '6px',
    padding: '3px 8px'
  },
  error: {
    color: 'var(--accent-red)',
    background: 'var(--accent-red-dim)',
    padding: '14px',
    borderRadius: 'var(--radius)',
    marginBottom: '20px',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  empty: {
    color: 'var(--text-dim, rgba(255, 255, 255, 0.55))',
    padding: '36px 0',
    textAlign: 'center',
    fontFamily: "'Space Grotesk', sans-serif"
  }
};