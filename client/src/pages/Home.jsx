import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../utils/api';
import styles from './Home.module.css';

export default function Home() {
  const [stats, setStats] = useState({ polls: 0, responses: 0, users: 0 });
  const [counted, setCounted] = useState(false);

  useEffect(() => {
    api.get('/polls/stats')
      .then(r => { setStats(r.data); setTimeout(() => setCounted(true), 100); })
      .catch(() => { setStats({ polls: 120, responses: 4800, users: 340 }); setTimeout(() => setCounted(true), 100); });
  }, []);

  return (
    <div className={styles.page}>
      <div className={styles.blob1} />
      <div className={styles.blob2} />
      <div className={styles.blob3} />
      <div className={styles.grid} />

      {/* Hero */}
      <div className={styles.hero}>
        <div className={styles.badge}>
          <span className={styles.badgeDot} />
          Real-time • Secure • Beautiful
        </div>
        <h1 className={styles.title}>
          Polls that<br />
          <span className={styles.gradientText}>actually matter</span>
        </h1>
        <p className={styles.sub}>
          Create polls, collect responses, and watch analytics update live.
          Share with anyone via a unique link. Publish results when you're ready.
        </p>
        <div className={styles.actions}>
          <Link to="/register" className={styles.cta}>
            <span>Start for free</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>
          <Link to="/login" className={styles.ghost}>Sign in</Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className={styles.statsSection}>
        <p className={styles.statsLabel}>Trusted by creators worldwide</p>
        <div className={styles.statsGrid}>
          {[
            { icon: '📊', target: stats.polls,     label: 'Polls Created', cls: styles.statCard1 },
            { icon: '🗳️', target: stats.responses, label: 'Votes Cast',    cls: styles.statCard2 },
            { icon: '👥', target: stats.users,     label: 'Active Users',  cls: styles.statCard3 },
            { icon: '⚡', target: 99, suffix: '%', label: 'Uptime',        cls: styles.statCard4 },
          ].map(s => (
            <div key={s.label} className={`${styles.statCard} ${s.cls}`}>
              <div className={styles.statIcon}>{s.icon}</div>
              <div className={styles.statNumber}>
                <CountUp target={s.target} counted={counted} suffix={s.suffix || '+'} />
              </div>
              <div className={styles.statLabel}>{s.label}</div>
              <div className={styles.statGlow} />
            </div>
          ))}
        </div>
      </div>

      {/* Feature Cards */}
      <div className={styles.features}>
        {[
          { icon: '⚡', title: 'Real-time Results', desc: 'Watch responses roll in live with WebSocket-powered analytics.', color: '#f5c542' },
          { icon: '🔐', title: 'Anonymous or Auth', desc: 'Choose who can respond. Keep it open or require sign-in.', color: '#2dd4a0' },
          { icon: '⏱', title: 'Expiry Control',    desc: 'Set a deadline. Polls auto-close when time runs out.',        color: '#f45c7f' },
          { icon: '📊', title: 'Rich Analytics',   desc: 'Question-wise breakdowns, participation rates, and timelines.', color: '#7c5cfc' },
          { icon: '🔗', title: 'Shareable Links',  desc: 'Every poll gets a unique short link to share anywhere.',       color: '#38bdf8' },
          { icon: '🚀', title: 'Publish Results',  desc: 'Make results public so anyone can see the final outcome.',     color: '#fb923c' },
        ].map((f, i) => (
          <div key={f.title} className={styles.card} style={{ animationDelay: `${i * 0.08}s` }}>
            <div className={styles.cardIconWrap} style={{ background: `${f.color}18`, border: `1px solid ${f.color}30` }}>
              <span className={styles.icon}>{f.icon}</span>
            </div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
            <div className={styles.cardAccent} style={{ background: f.color }} />
          </div>
        ))}
      </div>

      {/* Bottom CTA */}
      <div className={styles.ctaBanner}>
        <div className={styles.ctaBannerInner}>
          <h2>Ready to create your first poll?</h2>
          <p>Join thousands of creators who use Pollify to gather opinions that matter.</p>
          <Link to="/register" className={styles.ctaBannerBtn}>Get started — it's free</Link>
        </div>
      </div>
    </div>
  );
}

function CountUp({ target, counted, suffix = '' }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!counted) { setValue(0); return; }
    if (target === 0) return;
    const steps = 50;
    const step = target / steps;
    let current = 0;
    const interval = setInterval(() => {
      current += step;
      if (current >= target) { setValue(target); clearInterval(interval); }
      else setValue(Math.floor(current));
    }, 1200 / steps);
    return () => clearInterval(interval);
  }, [counted, target]);
  return <>{value.toLocaleString()}{suffix}</>;
}
