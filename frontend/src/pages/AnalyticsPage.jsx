import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { api, getSessionUser } from '../api';
import { useTheme } from '../context/ThemeContext';
import SidebarLayout from '../components/SidebarLayout';

const MODES = [
  { key: 'range', label: 'Past 7 days' },
  { key: 'day', label: 'Pick a day' }
];

const PLATFORMS = [
  { key: 'codeforces', label: 'Codeforces', color: '#38BDF8', xLabel: 'Rating' },
  { key: 'leetcode', label: 'LeetCode', color: '#FB923C', xLabel: 'Difficulty' },
  { key: 'codechef', label: 'CodeChef', color: '#A05A2C', xLabel: 'Rating' },
  { key: 'atcoder', label: 'AtCoder', color: '#9CA3AF', xLabel: 'Rating' }
];

export default function AnalyticsPage() {
  const { isDark } = useTheme();
  const [mode, setMode] = useState('range');
  const [days, setDays] = useState([]);
  const [selectedDay, setSelectedDay] = useState('');
  const [dailyBars, setDailyBars] = useState([]);
  const [drilldown, setDrilldown] = useState(null); // { title, platforms, details }
  const [selectedPlatform, setSelectedPlatform] = useState('codeforces');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expiringToday, setExpiringToday] = useState(null);
  const user = getSessionUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) { navigate('/'); return; }
    api.analyticsDays()
      .then(res => {
        setDays(res.days);
        setSelectedDay(res.days[res.days.length - 1]?.date || '');
      })
      .catch(err => setError(err.message));

    api.analyticsDeductions()
      .then(res => {
        const today = res.forecast?.[0];
        setExpiringToday(today ? today.pointsExpiring : 0);
      })
      .catch(() => setExpiringToday(null));
  }, []);

  useEffect(() => {
    if (!user) return;
    if (mode === 'day' && !selectedDay) return;
    load();
  }, [mode, selectedDay]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      if (mode === 'day') {
        const res = await api.analyticsForDay(selectedDay);
        const dayMeta = days.find(d => d.date === selectedDay);
        const fallbackTotal = Array.isArray(res.breakdown)
          ? res.breakdown.reduce((sum, b) => sum + (b.count || 0), 0)
          : 0;
        setDailyBars([{
          date: selectedDay,
          label: dayMeta?.shortLabel || selectedDay,
          fullLabel: dayMeta?.label || selectedDay,
          value: res.totalCount ?? fallbackTotal,
          platforms: res.platforms || {},
          details: res.details || {}
        }]);
      } else {
        const res = await api.analyticsRange();
        if (Array.isArray(res.daily) && res.daily.length > 0) {
          setDailyBars(res.daily.map(d => ({
            date: d.date,
            label: d.label,
            fullLabel: d.fullLabel || d.label,
            value: d.totalCount ?? 0,
            platforms: d.platforms || {},
            details: d.details || {}
          })));
        } else {
          const dayList = days.length ? days : (await api.analyticsDays()).days;
          const perDay = await Promise.all(
            dayList.map(async d => {
              const dayRes = await api.analyticsForDay(d.date);
              const fallbackTotal = Array.isArray(dayRes.breakdown)
                ? dayRes.breakdown.reduce((sum, b) => sum + (b.count || 0), 0)
                : 0;
              return {
                date: d.date,
                label: d.shortLabel || d.label,
                fullLabel: d.label,
                value: dayRes.totalCount ?? fallbackTotal,
                platforms: dayRes.platforms || {},
                details: dayRes.details || {}
              };
            })
          );
          setDailyBars(perDay);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!user) return null;

  const activePlatformMeta = PLATFORMS.find(p => p.key === selectedPlatform);
  const detailData = drilldown
    ? (drilldown.details[selectedPlatform] || []).map(d => ({ label: d.label, value: d.count }))
    : [];
  const chartData = drilldown ? detailData : dailyBars;
  const hasAnySolves = dailyBars.some(b => b.value > 0);

  function handleBarClick(entry) {
    const bar = entry?.payload || entry;
    if (!bar || !bar.value) return;
    const firstActive = PLATFORMS.find(p => (bar.platforms?.[p.key] || 0) > 0);
    setSelectedPlatform(firstActive ? firstActive.key : 'codeforces');
    setDrilldown({
      title: bar.fullLabel || bar.label,
      platforms: bar.platforms || {},
      details: bar.details || {}
    });
  }

  function renderTooltip({ active, payload, label }) {
    if (!active || !payload || !payload.length) return null;
    const cardStyle = {
      background: isDark ? 'rgba(12, 16, 23, 0.96)' : 'rgba(255, 255, 255, 0.98)',
      border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid rgba(15, 23, 42, 0.12)',
      borderRadius: 10,
      padding: '10px 14px',
      color: isDark ? '#FFFFFF' : '#0F172A',
      fontSize: 13,
      fontFamily: "'Space Grotesk', sans-serif",
      boxShadow: isDark ? '0 12px 30px rgba(0, 0, 0, 0.7)' : '0 8px 24px rgba(15, 23, 42, 0.08)',
      minWidth: 185
    };

    if (!drilldown) {
      const bar = payload[0].payload || {};
      const plats = bar.platforms || {};
      return (
        <div style={cardStyle}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>
            {bar.fullLabel || label} · Solved: {bar.value ?? 0}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {PLATFORMS.map(p => (
              <div key={p.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 14, fontSize: 12.5 }}>
                <span style={{ color: p.color, fontWeight: 600 }}>{p.label}</span>
                <span style={{ fontWeight: 600 }}>{plats[p.key] || 0}</span>
              </div>
            ))}
          </div>
          {(bar.value || 0) > 0 && (
            <div style={{ marginTop: 8, fontSize: 11, color: isDark ? 'rgba(255,255,255,0.5)' : '#64748B' }}>
              Click bar for rating / difficulty details
            </div>
          )}
        </div>
      );
    }

    return (
      <div style={cardStyle}>
        <div style={{ fontWeight: 600, marginBottom: 3 }}>{label}</div>
        <div style={{ color: isDark ? '#D1D5DB' : '#475569' }}>
          Problems solved: <strong style={{ color: isDark ? '#FFFFFF' : '#0F172A' }}>{payload[0].value}</strong>
        </div>
      </div>
    );
  }

  return (
    <SidebarLayout active="analytics">
      <div style={styles.container}>
        <div style={styles.titleRow}>
          <div>
            <h1 style={styles.title}>Analytics &amp; Insights</h1>
          </div>
        </div>

        <div style={styles.controls} className="mobile-stack">
          <div style={styles.tabRow} className="mobile-full-width analytics-tabs-row">
            {MODES.map(m => (
              <button
                key={m.key}
                onClick={() => { setMode(m.key); setDrilldown(null); }}
                style={{ ...styles.tab, ...(mode === m.key ? styles.tabActive : {}) }}
              >
                {m.label}
              </button>
            ))}
          </div>

          {mode === 'day' && (
            <select
              style={styles.select}
              className="mobile-full-width"
              value={selectedDay}
              onChange={(e) => { setSelectedDay(e.target.value); setDrilldown(null); }}
            >
              {days.map(d => (
                <option key={d.date} value={d.date}>{d.label}</option>
              ))}
            </select>
          )}

          {mode === 'range' && expiringToday !== null && (
            <div style={styles.expireBadge} className="mobile-full-width">
              <AlertCircle size={14} color="#F87171" />
              Points to expire today: <span style={styles.expireValue}>{expiringToday}</span>
            </div>
          )}
        </div>

        {error && <div style={styles.error}>{error}</div>}

        <div style={styles.chartCard} className="analytics-chart-card">
          <div style={{ ...styles.chartHeader, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={styles.chartTitle}>
                {drilldown ? `${drilldown.title} · ${activePlatformMeta?.label}` : 'Solved Problems'}
              </div>
              <div style={styles.chartSubtitle}>
                {drilldown
                  ? (selectedPlatform === 'leetcode'
                    ? 'Grouped by Easy, Medium, and Hard'
                    : `Grouped by ${activePlatformMeta?.label} rating`)
                  : 'Hover a date for per-platform counts · Click a bar for rating / difficulty breakdown'}
              </div>
            </div>

            {drilldown && (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <button
                  onClick={() => setDrilldown(null)}
                  style={{
                    ...styles.backBtn,
                    background: isDark ? '#26292E' : '#F3F4F6',
                    borderColor: isDark ? '#4B5563' : '#9CA3AF',
                    color: isDark ? '#E5E7EB' : '#334155'
                  }}
                >
                  <ArrowLeft size={14} />
                  Back
                </button>
                <div style={styles.platformTabs}>
                  {PLATFORMS.map(p => (
                    <button
                      key={p.key}
                      onClick={() => setSelectedPlatform(p.key)}
                      style={{
                        ...styles.platformPill,
                        ...(selectedPlatform === p.key ? {
                          background: isDark ? '#26292E' : '#E5E7EB',
                          borderColor: isDark ? '#6B7280' : '#9CA3AF',
                          color: isDark ? '#FFFFFF' : '#0F172A',
                          fontWeight: 600
                        } : {
                          color: isDark ? 'rgba(255,255,255,0.65)' : '#475569'
                        })
                      }}
                    >
                      {p.label} ({drilldown.platforms[p.key] || 0})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {loading ? (
            <div style={styles.empty}>Loading analytics…</div>
          ) : (!drilldown && !hasAnySolves) || (drilldown && chartData.length === 0) ? (
            <div style={styles.empty}>
              {drilldown
                ? `No ${activePlatformMeta?.label} solves on ${drilldown.title}.`
                : 'Nothing solved in this window yet.'}
            </div>
          ) : (
            <div style={{ width: '100%', minWidth: 0, overflow: 'hidden' }}>
              <ResponsiveContainer width="100%" height={340}>
                <BarChart data={chartData} margin={{ top: 20, right: 15, left: -10, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(15, 23, 42, 0.08)"} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: isDark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(51, 65, 85, 0.85)', fontSize: 12, fontFamily: "'Space Grotesk', sans-serif" }}
                    stroke={isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(15, 23, 42, 0.15)"}
                    label={{
                      value: drilldown ? activePlatformMeta?.xLabel : 'Date',
                      position: 'insideBottom',
                      offset: -14,
                      fill: isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(100, 116, 139, 0.9)',
                      fontSize: 12,
                      fontFamily: "'Space Grotesk', sans-serif"
                    }}
                  />
                  <YAxis
                    tick={{ fill: isDark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(51, 65, 85, 0.85)', fontSize: 12, fontFamily: "'Space Grotesk', sans-serif" }}
                    stroke={isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(15, 23, 42, 0.15)"}
                    label={{ value: 'Problems solved', angle: -90, position: 'insideLeft', offset: 15, fill: isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(100, 116, 139, 0.9)', fontSize: 12, fontFamily: "'Space Grotesk', sans-serif" }}
                    allowDecimals={false}
                  />

                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(15, 23, 42, 0.04)' }}
                    content={renderTooltip}
                  />
                  <Bar
                    dataKey="value"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={drilldown ? 90 : 72}
                    cursor={drilldown ? 'default' : 'pointer'}
                    onClick={!drilldown ? handleBarClick : undefined}
                  >
                    {chartData.map((_, i) => (
                      <Cell key={i} fill={isDark ? "#9CA3AF" : "#64748B"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}

const styles = {
  container: {
    maxWidth: '1240px',
    margin: '0 auto',
    paddingBottom: '40px'
  },
  titleRow: { marginBottom: '26px' },
  title: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: 'clamp(24px, 4vw, 32px)',
    fontWeight: 700,
    margin: 0,
    letterSpacing: '-0.3px',
    color: 'var(--text, #FFFFFF)'
  },
  controls: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '14px',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '24px'
  },
  tabRow: {
    display: 'flex',
    gap: '4px',
    background: 'var(--card-bg, rgba(10, 13, 19, 0.72))',
    padding: '5px',
    borderRadius: '12px',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.08))',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    boxShadow: 'var(--card-shadow, 0 8px 24px rgba(0, 0, 0, 0.4))'
  },
  tab: {
    background: 'transparent',
    border: '1px solid transparent',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.65))',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '13px',
    fontWeight: 500,
    letterSpacing: '0.2px',
    padding: '8px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
    userSelect: 'none',
    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
  },
  tabActive: {
    background: 'rgba(251, 191, 36, 0.12)',
    border: '1px solid rgba(251, 191, 36, 0.35)',
    color: 'var(--text, #FFFFFF)',
    fontWeight: 600,
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
  },
  select: {
    background: 'var(--input-bg, rgba(10, 13, 19, 0.72))',
    color: 'var(--text, #FFFFFF)',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.1))',
    borderRadius: '10px',
    padding: '9px 14px',
    fontSize: '13px',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    outline: 'none',
    cursor: 'pointer',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)'
  },
  expireBadge: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '13px',
    fontWeight: 500,
    color: 'var(--text, rgba(255, 255, 255, 0.8))',
    background: 'var(--accent-red-dim, rgba(248, 113, 113, 0.1))',
    border: '1px solid var(--accent-red, rgba(248, 113, 113, 0.3))',
    borderRadius: '10px',
    padding: '9px 16px',
    userSelect: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px'
  },
  expireValue: {
    color: 'var(--accent-red, #F87171)',
    fontWeight: 700,
    fontSize: '14px'
  },
  error: {
    color: 'var(--accent-red)',
    background: 'var(--accent-red-dim)',
    padding: '14px',
    borderRadius: 'var(--radius)',
    marginBottom: '20px',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  chartCard: {
    background: 'var(--card-bg, rgba(10, 13, 19, 0.72))',
    border: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
    borderRadius: '16px',
    padding: '24px 28px',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    boxShadow: 'var(--card-shadow, 0 24px 60px rgba(0, 0, 0, 0.75))'
  },
  chartHeader: {
    marginBottom: '20px'
  },
  chartTitle: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '16px',
    fontWeight: 700,
    color: 'var(--text, #FFFFFF)',
    letterSpacing: '0.2px',
    margin: '0 0 4px 0'
  },
  chartSubtitle: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: '13px',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.55))',
    margin: 0
  },
  backBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    border: '1px solid',
    borderRadius: '8px',
    padding: '6px 12px',
    fontSize: '12.5px',
    fontWeight: 600,
    fontFamily: "'Space Grotesk', sans-serif",
    cursor: 'pointer'
  },
  platformTabs: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px'
  },
  platformPill: {
    background: 'transparent',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.1))',
    borderRadius: '8px',
    padding: '6px 11px',
    fontSize: '12px',
    fontWeight: 500,
    fontFamily: "'Space Grotesk', sans-serif",
    cursor: 'pointer'
  },
  empty: {
    color: 'var(--text-dim, rgba(255, 255, 255, 0.55))',
    textAlign: 'center',
    padding: '60px 0',
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: '14px'
  }
};
