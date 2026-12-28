import { Link } from 'react-router-dom';

export default function PrivacyPage() {
  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Privacy Policy — CodeClub Leaderboard</h1>
        <p style={styles.text}>
          CodeClub Leaderboard is built for members of CodeClub, KLE Tech&apos;s competitive programming club.
        </p>
        <h2 style={styles.heading}>Information We Collect</h2>
        <p style={styles.text}>
          When you sign in with Google or register directly, we store your name, email address, University Seat Number (USN), and any competitive programming handles (Codeforces, LeetCode, CodeChef, AtCoder) you choose to connect.
        </p>
        <h2 style={styles.heading}>How We Use It</h2>
        <p style={styles.text}>
          Your information is used solely to authenticate your account, verify your linked coding profiles, and display club rankings, activity heatmaps, and problem-sheet progress. We do not sell or share your personal data with third parties.
        </p>
        <h2 style={styles.heading}>Contact</h2>
        <p style={styles.text}>
          For questions or account deletion requests, contact <a href="mailto:ptvrj25@gmail.com" style={styles.link}>ptvrj25@gmail.com</a>.
        </p>
        <Link to="/" style={styles.backLink}>← Back to CodeClub</Link>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    background: 'var(--bg-page, #050608)',
    color: 'var(--text, #FFFFFF)',
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif"
  },
  card: {
    maxWidth: '640px',
    width: '100%',
    background: 'var(--card-bg, rgba(16, 19, 27, 0.9))',
    border: '1px solid var(--card-border, rgba(255, 255, 255, 0.1))',
    borderRadius: '14px',
    padding: '28px 32px'
  },
  title: { margin: '0 0 12px', fontSize: '22px', fontWeight: 700 },
  heading: { margin: '18px 0 6px', fontSize: '15px', fontWeight: 600 },
  text: { margin: '0 0 10px', fontSize: '14px', lineHeight: 1.6, color: 'var(--text-secondary, rgba(255,255,255,0.78))' },
  link: { color: '#38BDF8', textDecoration: 'underline' },
  backLink: { display: 'inline-block', marginTop: '16px', fontSize: '13px', color: 'var(--text-dim, #9CA3AF)', textDecoration: 'underline' }
};
