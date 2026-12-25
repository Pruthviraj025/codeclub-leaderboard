import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  Link2,
  RefreshCw,
  Search,
  Upload,
  X
} from 'lucide-react';
import { api, getSessionUser } from '../api';
import SidebarLayout from '../components/SidebarLayout';
import { SHEETS } from '../data/sheetsData';

export default function SheetsPage() {
  const user = getSessionUser();
  const navigate = useNavigate();

  const [activeSheetId, setActiveSheetId] = useState('assiut');
  const [selectedTopic, setSelectedTopic] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [hideSolved, setHideSolved] = useState(false);

  const [accounts, setAccounts] = useState({
    cfConnected: false,
    cfHandle: null,
    lcConnected: false,
    lcUsername: null,
    tufUsername: null,
    tufTotalSolved: null
  });
  const [tufInput, setTufInput] = useState('');
  const [savingTuf, setSavingTuf] = useState(false);
  const [editingTuf, setEditingTuf] = useState(false);
  const [progress, setProgress] = useState({
    assiut: [],
    cp31: [],
    striver: [],
    neetcode: []
  });
  const [scoredSolved, setScoredSolved] = useState({
    codeforces: [],
    codeforcesNames: [],
    leetcode: []
  });

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importing, setImporting] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }
    loadAndAutoSync();
  }, []);

  async function loadAndAutoSync() {
    setLoading(true);
    setError('');
    try {
      const initial = await api.sheetsProgress();
      setAccounts(initial.accounts || {});
      setProgress(initial.progress || { assiut: [], cp31: [], striver: [], neetcode: [] });
      setScoredSolved(initial.scoredSolved || { codeforces: [], leetcode: [] });

      // Automatically sync from connected CF / LC accounts
      if (initial.accounts?.cfConnected || initial.accounts?.lcConnected || initial.accounts?.tufUsername) {
        setSyncing(true);
        try {
          const synced = await api.sheetsSync();
          setAccounts(synced.accounts || initial.accounts);
          setProgress(synced.progress || initial.progress);
          setScoredSolved(synced.scoredSolved || initial.scoredSolved);
        } catch {
          // Keep cached DB progress if live sync times out
        } finally {
          setSyncing(false);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleManualSync() {
    setSyncing(true);
    setError('');
    setStatusMsg('');
    try {
      const res = await api.sheetsSync();
      setAccounts(res.accounts || accounts);
      setProgress(res.progress || progress);
      setScoredSolved(res.scoredSolved || scoredSolved);
      if (res.warnings?.length) {
        setStatusMsg(res.warnings[0]);
      } else {
        setStatusMsg('Synced solved problems from your connected accounts.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSyncing(false);
    }
  }

  async function handleToggleProblem(problemId, currentlySolved) {
    setTogglingId(problemId);
    setError('');
    try {
      const res = await api.sheetsToggle(activeSheetId, problemId, !currentlySolved);
      setProgress((prev) => ({
        ...prev,
        [activeSheetId]: res.solvedIds
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setTogglingId(null);
    }
  }

  function handleSelectSheet(sheetId) {
    setActiveSheetId(sheetId);
    setSelectedTopic('ALL');
    setSearchQuery('');
    setStatusMsg('');
  }

  const LC_EXPORT_SNIPPET =
    "fetch('/api/problems/all/').then(r=>r.json()).then(d=>{const s=JSON.stringify(d.stat_status_pairs.filter(p=>p.status==='ac').map(p=>p.stat.question__title_slug));copy(s);console.log('Copied',JSON.parse(s).length,'solved slugs!');})";

  async function handleCopyScript() {
    try {
      await navigator.clipboard.writeText(LC_EXPORT_SNIPPET);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      // Fallback if clipboard blocked
    }
  }

  async function handleSaveTuf(e) {
    e.preventDefault();
    if (!tufInput.trim()) return;
    setSavingTuf(true);
    setError('');
    setStatusMsg('');
    try {
      const res = await api.sheetsConnectTuf(tufInput.trim());
      setAccounts(res.accounts || accounts);
      setEditingTuf(false);
      setTufInput('');
      setStatusMsg(`Connected takeUforward (@${res.accounts.tufUsername}): ${res.accounts.tufTotalSolved} DSA solved.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingTuf(false);
    }
  }

  async function handleImportLc(e) {
    e.preventDefault();
    setImporting(true);
    setError('');
    setStatusMsg('');
    try {
      let slugs = [];
      const trimmed = importText.trim();
      if (trimmed.startsWith('[')) {
        slugs = JSON.parse(trimmed);
      } else {
        slugs = trimmed.split(/[\s,]+/).filter(Boolean);
      }
      const res = await api.sheetsImportLc(slugs);
      setProgress(res.progress || progress);
      setShowImportModal(false);
      setImportText('');
      setStatusMsg(`Imported ${res.importedCount} solved LeetCode problems into Striver & NeetCode!`);
    } catch (err) {
      setError(err.message || 'Invalid format. Paste the JSON array copied from LeetCode.');
    } finally {
      setImporting(false);
    }
  }

  const activeSheet = useMemo(
    () => SHEETS.find((s) => s.id === activeSheetId) || SHEETS[0],
    [activeSheetId]
  );

  const solvedSet = useMemo(
    () => buildSolvedSetForSheet(activeSheet, progress, scoredSolved),
    [activeSheet, progress, scoredSolved]
  );

  const topics = useMemo(() => {
    const seen = [];
    for (const p of activeSheet.problems) {
      if (!seen.includes(p.topic)) seen.push(p.topic);
    }
    return seen;
  }, [activeSheet]);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeSheet.problems.filter((p) => {
      if (selectedTopic !== 'ALL' && p.topic !== selectedTopic) return false;
      if (hideSolved && solvedSet.has(p.id)) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.topic.toLowerCase().includes(q) && !p.id.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [activeSheet, selectedTopic, hideSolved, searchQuery, solvedSet]);

  const totalCount = activeSheet.problems.length;
  const solvedCount = useMemo(
    () => activeSheet.problems.filter((p) => solvedSet.has(p.id)).length,
    [activeSheet, solvedSet]
  );
  const progressPct = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;

  const isCfSheet = activeSheet.platform === 'codeforces';
  const isAccountConnected = isCfSheet ? accounts.cfConnected : accounts.lcConnected;
  const connectedHandle = isCfSheet ? accounts.cfHandle : accounts.lcUsername;

  if (!user) return null;

  return (
    <SidebarLayout active="sheets">
      <div style={styles.container}>
        {/* Header + Sheet Selector Dropdown */}
        <div style={styles.headerRow}>
          <div>
            <h1 style={styles.title}>DSA &amp; CP Sheets</h1>
          </div>

          <div style={styles.headerControls}>
            <button
              style={styles.syncBtn}
              className="refresh-btn"
              onClick={isAccountConnected ? handleManualSync : () => navigate(`/profile/${user.id}`)}
              disabled={syncing || loading}
              title={
                isAccountConnected
                  ? `Refresh from ${activeSheet.platformLabel} (${connectedHandle})`
                  : `Connect ${activeSheet.platformLabel} account`
              }
            >
              <RefreshCw
                size={15}
                color={isCfSheet ? '#0EA5E9' : '#FFA116'}
                strokeWidth={2.2}
                className={syncing ? 'spin-icon' : ''}
              />
              {syncing ? 'Refreshing…' : isAccountConnected ? 'Refresh' : `Connect ${activeSheet.platformLabel}`}
            </button>

            <div style={styles.sheetPickerWrap}>
              <span style={styles.sheetPickerLabel}>ACTIVE SHEET</span>
              <div style={styles.sheetPickerRow}>
                <span style={isCfSheet ? styles.badgeCf : styles.badgeLc}>
                  {isCfSheet ? 'CF' : 'LC'}
                </span>
                <select
                  value={activeSheet.id}
                  onChange={(e) => handleSelectSheet(e.target.value)}
                  style={styles.sheetSelect}
                  aria-label="Select practice sheet"
                >
                  {SHEETS.map((sheet) => {
                    const sheetSolvedSet = buildSolvedSetForSheet(sheet, progress, scoredSolved);
                    const countSolved = sheet.problems.filter((p) => sheetSolvedSet.has(p.id)).length;
                    return (
                      <option
                        key={sheet.id}
                        value={sheet.id}
                        style={{
                          background: 'var(--dropdown-bg, #0C1017)',
                          color: 'var(--text, #FFFFFF)'
                        }}
                      >
                        {sheet.name} ({sheet.platform === 'codeforces' ? 'CF' : 'LC'}) — {countSolved}/{sheet.problems.length}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          </div>
        </div>

        {error && <div style={styles.errorBanner}>{error}</div>}
        {statusMsg && <div style={styles.statusBanner}>{statusMsg}</div>}

        {/* Progress + Filters */}
        <div style={styles.toolbarCard}>
          <div style={styles.progressSection}>
            <div style={styles.progressHeader}>
              <span style={styles.progressLabel}>
                {activeSheet.name} Progress
              </span>
              <span style={styles.progressCount}>
                {solvedCount} / {totalCount} ({progressPct}%)
              </span>
            </div>
            <div style={styles.progressTrack}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${progressPct}%`,
                  background: isCfSheet
                    ? 'var(--cf-accent, #7DD3FC)'
                    : 'var(--lc-accent, #FB923C)'
                }}
              />
            </div>
          </div>

          <div style={styles.filtersRow}>
            <div style={styles.searchWrap}>
              <Search size={14} style={styles.searchIcon} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search problem or topic…"
                style={styles.searchInput}
              />
            </div>

            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              style={styles.select}
            >
              <option value="ALL">All Topics ({totalCount})</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <label style={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={hideSolved}
                onChange={(e) => setHideSolved(e.target.checked)}
                style={{ accentColor: 'var(--accent-green, #5EEAD4)' }}
              />
              Hide solved
            </label>
          </div>
        </div>

        {/* Problems List */}
        <div style={styles.tableCard}>
          <div style={styles.tableHeader}>
            <span style={{ ...styles.colHead, width: '44px' }}>DONE</span>
            <span style={{ ...styles.colHead, flex: 2 }}>PROBLEM</span>
            <span style={{ ...styles.colHead, flex: 1.2 }}>TOPIC</span>
            <span style={{ ...styles.colHead, width: '95px' }}>LEVEL</span>
            <span style={{ ...styles.colHead, width: '80px', textAlign: 'right' }}>LINK</span>
          </div>

          {loading ? (
            <div style={styles.emptyState}>Loading sheet progress…</div>
          ) : filteredProblems.length === 0 ? (
            <div style={styles.emptyState}>No matching problems found.</div>
          ) : (
            filteredProblems.map((p) => {
              const isSolved = solvedSet.has(p.id);
              const isBusy = togglingId === p.id;
              return (
                <div
                  key={p.id}
                  style={{
                    ...styles.tableRow,
                    background: isSolved ? 'var(--accent-green-dim, rgba(94, 234, 212, 0.05))' : 'transparent'
                  }}
                >
                  <div style={{ width: '44px', display: 'flex', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => handleToggleProblem(p.id, isSolved)}
                      disabled={isBusy}
                      style={styles.checkBtn}
                      title={isSolved ? 'Mark as unsolved' : 'Mark as solved'}
                      aria-label={`Toggle ${p.title}`}
                    >
                      {isSolved ? (
                        <CheckCircle2 size={19} style={{ color: 'var(--accent-green, #5EEAD4)' }} />
                      ) : (
                        <Circle size={19} style={{ color: 'var(--text-dim, rgba(255, 255, 255, 0.35))' }} />
                      )}
                    </button>
                  </div>

                  <div style={{ flex: 2, minWidth: 0 }}>
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        ...styles.problemTitle,
                        textDecoration: isSolved ? 'line-through' : 'none',
                        opacity: isSolved ? 0.78 : 1
                      }}
                    >
                      {p.title}
                    </a>
                    <div style={styles.problemId}>{p.id}</div>
                  </div>

                  <div style={{ flex: 1.2, minWidth: 0 }}>
                    <span style={styles.topicText}>{p.topic}</span>
                  </div>

                  <div style={{ width: '95px' }}>
                    <span style={getDifficultyStyle(p.difficulty)}>{p.difficulty}</span>
                  </div>

                  <div style={{ width: '80px', display: 'flex', justifyContent: 'flex-end' }}>
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      style={styles.solveLink}
                    >
                      Solve <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {showImportModal && (
          <div style={styles.modalOverlay} onClick={() => setShowImportModal(false)}>
            <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
              <div style={styles.modalHeader}>
                <h3 style={styles.modalTitle}>One-Time LeetCode Full Import</h3>
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  style={styles.modalCloseBtn}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>
              <p style={styles.modalText}>
                LeetCode only exposes your 20 most recent ACs publicly. To sync all your past solved problems once (and automatically check latest submissions on refresh):
              </p>
              <ol style={styles.modalSteps}>
                <li>Open <strong>leetcode.com</strong> (while logged in) and press <code>F12</code> → Console.</li>
                <li>
                  Copy &amp; run this one-liner:
                  <div style={styles.codeBox}>
                    <code style={styles.codeText}>{LC_EXPORT_SNIPPET}</code>
                    <button type="button" onClick={handleCopyScript} style={styles.copyBtn}>
                      <Copy size={13} />
                      {copiedScript ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </li>
                <li>Paste the copied JSON list below and click <strong>Import</strong> (won&apos;t affect your heatmap).</li>
              </ol>

              <form onSubmit={handleImportLc}>
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder='["two-sum","set-matrix-zeroes",...]'
                  rows={4}
                  style={styles.textarea}
                  required
                />
                <div style={styles.modalFooter}>
                  <button
                    type="button"
                    onClick={() => setShowImportModal(false)}
                    style={styles.externalBtn}
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={importing} style={styles.syncBtn}>
                    {importing ? 'Importing…' : 'Import to Sheet'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}

function buildSolvedSetForSheet(sheet, progress, scoredSolved) {
  const manualOrSynced = progress[sheet.id] || [];
  const platformScored =
    sheet.platform === 'codeforces'
      ? scoredSolved.codeforces || []
      : scoredSolved.leetcode || [];
  const set = new Set([...manualOrSynced, ...platformScored]);
  if (sheet.platform === 'codeforces' && scoredSolved.codeforcesNames?.length) {
    const nameSet = new Set(scoredSolved.codeforcesNames);
    for (const p of sheet.problems) {
      const norm = p.title
        .toLowerCase()
        .replace(/^[a-z]\d?\.\s*/i, '')
        .replace(/['’`]/g, '')
        .replace(/[^a-z0-9]+/g, '');
      if (nameSet.has(norm)) set.add(p.id);
    }
  }
  return set;
}

function getDifficultyStyle(diff) {
  if (diff === 'Easy' || Number(diff) <= 900) {
    return styles.diffEasy;
  }
  if (diff === 'Medium' || (Number(diff) >= 1000 && Number(diff) <= 1200)) {
    return styles.diffMed;
  }
  return styles.diffHard;
}

const styles = {
  container: {
    maxWidth: '1240px',
    margin: '0 auto',
    paddingBottom: '48px'
  },
  headerRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: '16px',
    marginBottom: '20px'
  },
  headerControls: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '10px',
    flexWrap: 'nowrap',
    flexShrink: 0
  },
  sheetPickerWrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: '250px'
  },
  sheetPickerLabel: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: '11px',
    fontWeight: 600,
    letterSpacing: '1.6px',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.55))'
  },
  sheetPickerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    background: 'var(--card-bg, rgba(10, 13, 19, 0.72))',
    border: '1px solid var(--card-border, rgba(255, 255, 255, 0.12))',
    borderRadius: '11px',
    padding: '6px 12px'
  },
  sheetSelect: {
    flex: 1,
    background: 'transparent',
    color: 'var(--text, #FFFFFF)',
    border: 'none',
    fontSize: '14.5px',
    fontWeight: 600,
    fontFamily: "'Space Grotesk', sans-serif",
    outline: 'none',
    cursor: 'pointer',
    padding: '4px 0'
  },
  eyebrow: {
    display: 'flex',
    alignItems: 'center',
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: '12px',
    fontWeight: 600,
    letterSpacing: '2.5px',
    color: 'var(--accent-green, #5EEAD4)',
    marginBottom: '8px',
    textTransform: 'uppercase'
  },
  title: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: 'clamp(24px, 4vw, 32px)',
    fontWeight: 700,
    margin: 0,
    color: 'var(--text, #FFFFFF)'
  },
  subtitle: {
    fontFamily: "'Space Grotesk', sans-serif",
    color: 'var(--text-secondary, rgba(255, 255, 255, 0.65))',
    fontSize: '14px',
    lineHeight: '1.5',
    margin: '8px 0 0 0',
    maxWidth: '720px'
  },
  tabsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
    gap: '12px',
    marginBottom: '18px'
  },
  sheetTab: {
    background: 'var(--card-bg, rgba(10, 13, 19, 0.72))',
    border: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
    borderRadius: '12px',
    padding: '14px 16px',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    color: 'var(--text, #FFFFFF)',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  sheetTabActive: {
    border: '1px solid var(--accent-green, rgba(94, 234, 212, 0.45))',
    background: 'var(--surface-raised, rgba(16, 19, 27, 0.9))',
    boxShadow: '0 6px 20px rgba(0, 0, 0, 0.2)'
  },
  sheetTabTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    marginBottom: '6px'
  },
  sheetTabName: {
    fontSize: '15px',
    fontWeight: 700
  },
  sheetTabMeta: {
    fontSize: '12.5px',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.55))'
  },
  badgeCf: {
    fontSize: '11px',
    fontWeight: 700,
    padding: '2px 8px',
    borderRadius: '6px',
    color: 'var(--cf-accent, #7DD3FC)',
    background: 'var(--cf-dim, rgba(125, 211, 252, 0.14))',
    border: '1px solid var(--cf-border, rgba(125, 211, 252, 0.35))'
  },
  badgeLc: {
    fontSize: '11px',
    fontWeight: 700,
    padding: '2px 8px',
    borderRadius: '6px',
    color: 'var(--lc-accent, #FB923C)',
    background: 'var(--lc-dim, rgba(252, 211, 77, 0.14))',
    border: '1px solid var(--lc-border, rgba(252, 211, 77, 0.35))'
  },
  connectionCard: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    background: 'var(--card-bg, rgba(10, 13, 19, 0.72))',
    border: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
    borderRadius: '14px',
    padding: '16px 20px',
    marginBottom: '18px'
  },
  connectionLeft: {
    flex: '1 1 340px',
    minWidth: 0
  },
  connectionTitleRow: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px',
    marginBottom: '6px'
  },
  connectedText: {
    fontSize: '13.5px',
    color: 'var(--accent-green, #5EEAD4)',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  disconnectedText: {
    fontSize: '13.5px',
    color: 'var(--accent-gold, #FCD34D)',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  connectionDesc: {
    fontSize: '13px',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.6))',
    lineHeight: '1.45',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  connectionActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap'
  },
  syncBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    background: '#26292E',
    border: '1px solid #4B5563',
    color: '#E5E7EB',
    borderRadius: '10px',
    padding: '10px 18px',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  connectBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    background: 'var(--accent-gold-dim, rgba(252, 211, 77, 0.14))',
    border: '1px solid var(--accent-gold, rgba(252, 211, 77, 0.4))',
    color: 'var(--accent-gold, #FCD34D)',
    borderRadius: '9px',
    padding: '9px 14px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  externalBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    background: 'var(--surface-raised, rgba(255, 255, 255, 0.04))',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.12))',
    color: 'var(--text, #FFFFFF)',
    borderRadius: '9px',
    padding: '9px 14px',
    fontSize: '13px',
    fontWeight: 500,
    textDecoration: 'none',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  errorBanner: {
    background: 'var(--accent-red-dim, rgba(248, 113, 113, 0.15))',
    color: 'var(--accent-red, #F87171)',
    border: '1px solid rgba(248, 113, 113, 0.35)',
    borderRadius: '10px',
    padding: '12px 16px',
    marginBottom: '16px',
    fontSize: '13.5px'
  },
  statusBanner: {
    background: 'var(--accent-green-dim, rgba(94, 234, 212, 0.12))',
    color: 'var(--accent-green, #5EEAD4)',
    border: '1px solid rgba(94, 234, 212, 0.35)',
    borderRadius: '10px',
    padding: '12px 16px',
    marginBottom: '16px',
    fontSize: '13.5px'
  },
  toolbarCard: {
    background: 'var(--card-bg, rgba(10, 13, 19, 0.72))',
    border: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
    borderRadius: '14px',
    padding: '16px 20px',
    marginBottom: '18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  progressSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  progressHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  progressLabel: {
    fontSize: '13.5px',
    fontWeight: 600,
    color: 'var(--text, #FFFFFF)'
  },
  progressCount: {
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--text-secondary, rgba(255, 255, 255, 0.75))'
  },
  progressTrack: {
    width: '100%',
    height: '8px',
    borderRadius: '999px',
    background: 'var(--surface-hover, rgba(255, 255, 255, 0.08))',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    borderRadius: '999px',
    transition: 'width 0.35s ease'
  },
  filtersRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    alignItems: 'center'
  },
  searchWrap: {
    position: 'relative',
    flex: '1 1 240px',
    minWidth: '180px'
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
    background: 'var(--input-bg, rgba(10, 13, 19, 0.85))',
    color: 'var(--input-text, #FFFFFF)',
    border: '1px solid var(--input-border, rgba(255, 255, 255, 0.14))',
    borderRadius: '9px',
    padding: '9px 12px 9px 34px',
    fontSize: '13.5px',
    fontFamily: "'Space Grotesk', sans-serif",
    outline: 'none'
  },
  select: {
    background: 'var(--input-bg, rgba(10, 13, 19, 0.85))',
    color: 'var(--input-text, #FFFFFF)',
    border: '1px solid var(--input-border, rgba(255, 255, 255, 0.14))',
    borderRadius: '9px',
    padding: '9px 12px',
    fontSize: '13.5px',
    fontFamily: "'Space Grotesk', sans-serif",
    outline: 'none',
    cursor: 'pointer'
  },
  checkboxLabel: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    fontSize: '13.5px',
    color: 'var(--text-secondary, rgba(255, 255, 255, 0.78))',
    cursor: 'pointer',
    userSelect: 'none',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  tableCard: {
    background: 'var(--card-bg, rgba(10, 13, 19, 0.72))',
    border: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
    borderRadius: '14px',
    overflowX: 'auto'
  },
  tableHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '13px 18px',
    background: 'var(--surface-raised, rgba(255, 255, 255, 0.03))',
    borderBottom: '1px solid var(--border, rgba(255, 255, 255, 0.07))',
    minWidth: '640px'
  },
  colHead: {
    fontSize: '11.5px',
    fontWeight: 600,
    letterSpacing: '1.1px',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.5))',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  tableRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '13px 18px',
    borderBottom: '1px solid var(--border, rgba(255, 255, 255, 0.05))',
    minWidth: '640px',
    transition: 'background 0.15s ease'
  },
  checkBtn: {
    background: 'transparent',
    border: 'none',
    padding: 0,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center'
  },
  problemTitle: {
    fontSize: '14.5px',
    fontWeight: 600,
    color: 'var(--text, #FFFFFF)',
    fontFamily: "'Space Grotesk', sans-serif",
    display: 'block'
  },
  problemId: {
    fontSize: '11.5px',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.45))',
    marginTop: '2px',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  topicText: {
    fontSize: '13px',
    color: 'var(--text-secondary, rgba(255, 255, 255, 0.72))',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  diffEasy: {
    fontSize: '12px',
    fontWeight: 600,
    padding: '3px 9px',
    borderRadius: '6px',
    color: 'var(--ac-accent, #4ADE80)',
    background: 'var(--ac-dim, rgba(74, 222, 128, 0.14))'
  },
  diffMed: {
    fontSize: '12px',
    fontWeight: 600,
    padding: '3px 9px',
    borderRadius: '6px',
    color: 'var(--accent-gold, #FCD34D)',
    background: 'var(--accent-gold-dim, rgba(252, 211, 77, 0.14))'
  },
  diffHard: {
    fontSize: '12px',
    fontWeight: 600,
    padding: '3px 9px',
    borderRadius: '6px',
    color: 'var(--accent-red, #F87171)',
    background: 'var(--accent-red-dim, rgba(248, 113, 113, 0.14))'
  },
  solveLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--accent-aqua, #63DFFF)',
    textDecoration: 'none',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  emptyState: {
    textAlign: 'center',
    padding: '42px 16px',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.55))',
    fontSize: '14px',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  importBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    background: 'var(--lc-dim, rgba(252, 211, 77, 0.14))',
    border: '1px solid var(--lc-border, rgba(252, 211, 77, 0.35))',
    color: 'var(--lc-accent, #FB923C)',
    borderRadius: '9px',
    padding: '9px 14px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'var(--modal-overlay, rgba(0, 0, 0, 0.72))',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    zIndex: 1000
  },
  modalCard: {
    width: '100%',
    maxWidth: '560px',
    background: 'var(--modal-bg, #0C1017)',
    border: '1px solid var(--card-border, rgba(255, 255, 255, 0.12))',
    borderRadius: '14px',
    padding: '22px',
    color: 'var(--text, #FFFFFF)',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '10px'
  },
  modalTitle: {
    margin: 0,
    fontSize: '17px',
    fontWeight: 700
  },
  modalCloseBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.6))',
    cursor: 'pointer',
    padding: '4px'
  },
  modalText: {
    fontSize: '13.5px',
    color: 'var(--text-secondary, rgba(255, 255, 255, 0.75))',
    lineHeight: '1.5',
    margin: '0 0 12px 0'
  },
  modalSteps: {
    margin: '0 0 14px 0',
    paddingLeft: '18px',
    fontSize: '13px',
    color: 'var(--text-secondary, rgba(255, 255, 255, 0.8))',
    lineHeight: '1.6'
  },
  codeBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: 'var(--surface, #090B0F)',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.1))',
    borderRadius: '8px',
    padding: '8px 10px',
    margin: '6px 0'
  },
  codeText: {
    flex: 1,
    fontSize: '11.5px',
    overflowX: 'auto',
    whiteSpace: 'nowrap',
    color: 'var(--accent-aqua, #63DFFF)'
  },
  copyBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    background: 'var(--surface-raised, rgba(255, 255, 255, 0.08))',
    border: '1px solid var(--border, rgba(255, 255, 255, 0.14))',
    color: 'var(--text, #FFFFFF)',
    borderRadius: '6px',
    padding: '4px 9px',
    fontSize: '12px',
    cursor: 'pointer',
    flexShrink: 0
  },
  textarea: {
    width: '100%',
    background: 'var(--input-bg, rgba(10, 13, 19, 0.85))',
    color: 'var(--input-text, #FFFFFF)',
    border: '1px solid var(--input-border, rgba(255, 255, 255, 0.14))',
    borderRadius: '9px',
    padding: '10px 12px',
    fontSize: '12.5px',
    fontFamily: 'monospace',
    resize: 'vertical',
    outline: 'none',
    marginBottom: '14px'
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px'
  },
  tufRow: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    marginTop: '10px'
  },
  tufBadge: {
    fontSize: '12.5px',
    color: 'var(--accent-gold, #FCD34D)',
    background: 'var(--accent-gold-dim, rgba(252, 211, 77, 0.12))',
    border: '1px solid rgba(252, 211, 77, 0.3)',
    borderRadius: '7px',
    padding: '4px 10px',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  tufForm: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px'
  },
  tufInput: {
    background: 'var(--input-bg, rgba(10, 13, 19, 0.85))',
    color: 'var(--input-text, #FFFFFF)',
    border: '1px solid var(--input-border, rgba(255, 255, 255, 0.14))',
    borderRadius: '7px',
    padding: '5px 10px',
    fontSize: '12.5px',
    width: '230px',
    outline: 'none',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  tufSaveBtn: {
    background: 'var(--accent-gold-dim, rgba(252, 211, 77, 0.14))',
    border: '1px solid rgba(252, 211, 77, 0.38)',
    color: 'var(--accent-gold, #FCD34D)',
    borderRadius: '7px',
    padding: '5px 11px',
    fontSize: '12.5px',
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: "'Space Grotesk', sans-serif"
  },
  tufEditBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-dim, rgba(255, 255, 255, 0.55))',
    fontSize: '12px',
    cursor: 'pointer',
    textDecoration: 'underline',
    fontFamily: "'Space Grotesk', sans-serif"
  }
};
