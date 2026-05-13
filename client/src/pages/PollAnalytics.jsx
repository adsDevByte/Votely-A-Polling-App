import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import api from '../utils/api';
import socket, { joinPoll, leavePoll } from '../utils/socket';
import toast from 'react-hot-toast';
import styles from './PollAnalytics.module.css';

export default function PollAnalytics() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [poll, setPoll]           = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading]     = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [liveCount, setLiveCount] = useState(0);

  const load = useCallback(async () => {
    try {
      const [pollRes, analyticsRes] = await Promise.all([
        api.get(`/polls/${id}`),
        api.get(`/polls/${id}/analytics`),
      ]);
      setPoll(pollRes.data);
      setAnalytics(analyticsRes.data);
      setLiveCount(analyticsRes.data.totalResponses);
    } catch {
      toast.error('Poll not found');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    joinPoll(id);

    socket.on('response:new', (data) => {
      if (data.pollId === id || data.pollId.toString() === id) {
        setLiveCount(data.totalResponses);
        setAnalytics(data.analytics);
      }
    });

    return () => {
      leavePoll(id);
      socket.off('response:new');
    };
  }, [id, load]);

  const handlePublish = async () => {
    if (!confirm('Publish results? This will make them visible to anyone with the link.')) return;
    setPublishing(true);
    try {
      await api.post(`/polls/${id}/publish`);
      toast.success('Results published! 🎉');
      setPoll(p => ({ ...p, isPublished: true }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Publish failed');
    } finally {
      setPublishing(false);
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/p/${poll.shareToken}`);
    toast.success('Link copied!');
  };

  if (loading) return <div className={styles.center}><div className="spinner" /></div>;
  if (!poll || !analytics) return null;

  const expired = new Date() > new Date(poll.expiresAt);

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div>
            <button className={styles.back} onClick={() => navigate('/dashboard')}>← Dashboard</button>
            <h1>{poll.title}</h1>
            <div className={styles.badges}>
              <span className={`${styles.badge} ${poll.isPublished ? styles.published : expired ? styles.expired : styles.active}`}>
                {poll.isPublished ? '🌐 Published' : expired ? '⏰ Expired' : '🟢 Active'}
              </span>
              {poll.isAnonymous && <span className={styles.badge}>👤 Anonymous</span>}
              <span className={styles.badge}>📅 Expires {new Date(poll.expiresAt).toLocaleDateString()}</span>
            </div>
          </div>
          <div className={styles.headerActions}>
            <button className={styles.copyBtn} onClick={copyLink}>🔗 Copy Link</button>
            {!poll.isPublished && (
              <button className={styles.publishBtn} onClick={handlePublish} disabled={publishing}>
                {publishing ? <span className="spinner"/> : '🚀 Publish Results'}
              </button>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className={styles.summaryGrid}>
          <div className={styles.summCard}>
            <div className={styles.summIcon}>📊</div>
            <div className={styles.summNum}>{liveCount}</div>
            <div className={styles.summLabel}>Total Responses</div>
            {!expired && !poll.isPublished && <div className={styles.liveDot}><span />Live</div>}
          </div>
          <div className={styles.summCard}>
            <div className={styles.summIcon}>❓</div>
            <div className={styles.summNum}>{poll.questions?.length}</div>
            <div className={styles.summLabel}>Questions</div>
          </div>
          <div className={styles.summCard}>
            <div className={styles.summIcon}>✅</div>
            <div className={styles.summNum}>{analytics.completionRate}%</div>
            <div className={styles.summLabel}>Full Completion Rate</div>
          </div>
          <div className={styles.summCard}>
            <div className={styles.summIcon}>📅</div>
            <div className={styles.summNum}>{analytics.submissionTimeline.length}</div>
            <div className={styles.summLabel}>Active Days</div>
          </div>
        </div>

        {liveCount === 0 ? (
          <div className={styles.noData}>
            <span>📭</span>
            <h3>No responses yet</h3>
            <p>Share your poll link to start collecting responses</p>
            <button className={styles.copyBtn} onClick={copyLink}>Copy Share Link</button>
          </div>
        ) : (
          <>
            {/* Timeline */}
            {analytics.submissionTimeline.length > 0 && (
              <div className={styles.chartCard}>
                <h2>📈 Submission Timeline</h2>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={analytics.submissionTimeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="date" tick={{ fill: 'var(--text2)', fontSize: 12 }} />
                    <YAxis tick={{ fill: 'var(--text2)', fontSize: 12 }} />
                    <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }} />
                    <Line type="monotone" dataKey="count" stroke="var(--accent)" strokeWidth={2} dot={{ fill: 'var(--accent)', r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Per-question stats */}
            {analytics.questionStats.map((q, qi) => (
              <div key={q.questionId} className={styles.qCard}>
                <div className={styles.qCardHead}>
                  <span className={styles.qNum}>Q{qi+1}</span>
                  <h3>{q.text}</h3>
                  <div className={styles.qMeta}>
                    <span>{q.answered} answered</span>
                    {q.skipped > 0 && <span className={styles.skipped}>{q.skipped} skipped</span>}
                    {q.isMandatory && <span className={styles.mandatory}>Required</span>}
                  </div>
                </div>

                {/* Bar chart */}
                <ResponsiveContainer width="100%" height={Math.max(120, q.options.length * 44)}>
                  <BarChart data={q.options} layout="vertical" margin={{ left: 0, right: 32 }}>
                    <XAxis type="number" domain={[0, 'dataMax']} tick={{ fill:'var(--text2)', fontSize:12 }} />
                    <YAxis type="category" dataKey="text" width={160} tick={{ fill:'var(--text)', fontSize:13 }} />
                    <Tooltip contentStyle={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius:8, color:'var(--text)' }} formatter={(v,n,p) => [`${v} votes (${p.payload.percentage}%)`, 'Responses']} />
                    <Bar dataKey="count" fill="var(--accent)" radius={[0,6,6,0]} />
                  </BarChart>
                </ResponsiveContainer>

                {/* Option detail rows */}
                <div className={styles.optionBars}>
                  {q.options.sort((a,b)=>b.count-a.count).map(o => (
                    <div key={o.optionId} className={styles.optRow}>
                      <span className={styles.optText}>{o.text}</span>
                      <div className={styles.barWrap}>
                        <div className={styles.barFill} style={{ width: `${o.percentage}%` }} />
                      </div>
                      <span className={styles.optPct}>{o.percentage}%</span>
                      <span className={styles.optCount}>{o.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
