import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../utils/api';
import socket, { joinPoll, leavePoll } from '../utils/socket';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import styles from './PublicPoll.module.css';

export default function PublicPoll() {
  const { token } = useParams();
  const { user }  = useAuth();
  const navigate  = useNavigate();

  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});     // { questionId: optionId }
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted]   = useState(false);
  const [liveCount, setLiveCount]   = useState(0);

  useEffect(() => {
    api.get(`/polls/share/${token}`)
      .then(r => {
        setData(r.data);
        setLiveCount(r.data.responseCount);
        if (r.data.poll?._id) {
          joinPoll(r.data.poll._id);
          socket.on('response:new', ev => {
            if (ev.pollId.toString() === r.data.poll._id.toString()) {
              setLiveCount(ev.totalResponses);
            }
          });
          socket.on('poll:published', ev => {
            if (ev.pollId.toString() === r.data.poll._id.toString()) {
              setData(d => ({ ...d, mode: 'results', analytics: ev.analytics, poll: { ...d.poll, isPublished: true } }));
            }
          });
        }
      })
      .catch(() => toast.error('Poll not found'))
      .finally(() => setLoading(false));

    return () => {
      socket.off('response:new');
      socket.off('poll:published');
    };
  }, [token]);

  const handleSelect = (qId, oId) => setAnswers(a => ({ ...a, [qId]: oId }));

  const handleSubmit = async () => {
    if (!data?.poll) return;
    const { poll } = data;

    // Validate mandatory
    for (const q of poll.questions) {
      if (q.isMandatory && !answers[q._id]) {
        toast.error(`"${q.text}" is required`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const ansArr = Object.entries(answers).map(([questionId, optionId]) => ({ questionId, optionId }));
      await api.post(`/responses/${token}`, { answers: ansArr });
      toast.success('Response submitted! Thank you 🎉');
      setSubmitted(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className={styles.center}>
      <div className="spinner" />
      <p>Loading poll…</p>
    </div>
  );

  if (!data) return (
    <div className={styles.center}>
      <span>😕</span>
      <h2>Poll not found</h2>
    </div>
  );

  const { poll, mode, expired, analytics, alreadyResponded } = data;

  // ── Submitted success screen ──────────────────────────
  if (submitted) return (
    <div className={styles.page}>
      <div className={styles.card} style={{ textAlign:'center', padding:60 }}>
        <span style={{ fontSize:64, display:'block', marginBottom:16 }}>🎉</span>
        <h2>Thank you!</h2>
        <p style={{ color:'var(--text2)', marginTop:8 }}>Your response has been recorded.</p>
        <div className={styles.liveCount}>
          <span className={styles.dot} /> {liveCount} total responses
        </div>
      </div>
    </div>
  );

  
  if (alreadyResponded) return (
    <div className={styles.page}>
      <div className={styles.card} style={{ textAlign:'center', padding:60 }}>
        <span style={{ fontSize:56, display:'block', marginBottom:16 }}>✅</span>
        <h2>Already responded</h2>
        <p style={{ color:'var(--text2)', marginTop:8 }}>You've already submitted your response to this poll.</p>
      </div>
    </div>
  );

  
  if (mode === 'results' && analytics) return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.pollHeader}>
          <span className={styles.resultsBadge}>🌐 Published Results</span>
          <h1>{poll.title}</h1>
          {poll.description && <p className={styles.desc}>{poll.description}</p>}
          <div className={styles.stats}>
            <span>📊 {liveCount} responses</span>
            <span>❓ {poll.questions.length} questions</span>
            <span>✅ {analytics.completionRate}% completion</span>
          </div>
        </div>

        {analytics.questionStats.map((q, qi) => (
          <div key={q.questionId} className={styles.qCard}>
            <p className={styles.qLabel}>Q{qi+1}</p>
            <h3>{q.text}</h3>
            <p className={styles.qMeta}>{q.answered} responses</p>
            <ResponsiveContainer width="100%" height={Math.max(100, q.options.length * 40)}>
              <BarChart data={q.options} layout="vertical" margin={{ left: 0, right: 40 }}>
                <XAxis type="number" domain={[0,'dataMax']} tick={{ fill:'var(--text2)', fontSize:12 }} />
                <YAxis type="category" dataKey="text" width={150} tick={{ fill:'var(--text)', fontSize:13 }} />
                <Tooltip contentStyle={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius:8 }} formatter={v=>[`${v} votes`,'Responses']} />
                <Bar dataKey="count" fill="var(--accent)" radius={[0,6,6,0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className={styles.optBars}>
              {q.options.sort((a,b)=>b.count-a.count).map(o => (
                <div key={o.optionId} className={styles.optRow}>
                  <span className={styles.optText}>{o.text}</span>
                  <div className={styles.barWrap}><div className={styles.barFill} style={{ width:`${o.percentage}%` }} /></div>
                  <span className={styles.optPct}>{o.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  
  if (mode === 'expired') return (
    <div className={styles.page}>
      <div className={styles.card} style={{ textAlign:'center', padding:60 }}>
        <span style={{ fontSize:56, display:'block', marginBottom:16 }}>⏰</span>
        <h2>{poll.title}</h2>
        <p style={{ color:'var(--text2)', marginTop:8 }}>This poll has expired and is no longer accepting responses.</p>
        <p style={{ color:'var(--text2)', fontSize:14, marginTop:4 }}>Results have not been published yet.</p>
      </div>
    </div>
  );

  
  if (!poll.isAnonymous && !user) return (
    <div className={styles.page}>
      <div className={styles.card} style={{ textAlign:'center', padding:60 }}>
        <span style={{ fontSize:56, display:'block', marginBottom:16 }}>🔐</span>
        <h2>{poll.title}</h2>
        <p style={{ color:'var(--text2)', margin:'12px 0 24px' }}>This poll requires you to be signed in to respond.</p>
        <div style={{ display:'flex', gap:12, justifyContent:'center' }}>
          <button className={styles.loginBtn} onClick={() => navigate(`/login`)}>Sign in</button>
          <button className={styles.registerBtn} onClick={() => navigate(`/register`)}>Create account</button>
        </div>
      </div>
    </div>
  );

  
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.pollHeader}>
          <div className={styles.pollMeta}>
            {poll.isAnonymous && <span className={styles.anonBadge}>👤 Anonymous poll</span>}
            <span className={styles.expBadge}>⏰ Closes {new Date(poll.expiresAt).toLocaleString()}</span>
          </div>
          <h1>{poll.title}</h1>
          {poll.description && <p className={styles.desc}>{poll.description}</p>}
          <div className={styles.liveCount}>
            <span className={styles.dot} /> {liveCount} response{liveCount !== 1 ? 's' : ''} so far
          </div>
        </div>

        {poll.questions.map((q, qi) => {
          const selected = answers[q._id];
          return (
            <div key={q._id} className={styles.qCard}>
              <div className={styles.qCardTop}>
                <p className={styles.qLabel}>Q{qi+1}</p>
                {q.isMandatory
                  ? <span className={styles.required}>Required</span>
                  : <span className={styles.optional}>Optional</span>}
              </div>
              <h3 className={styles.qText}>{q.text}</h3>
              <div className={styles.options}>
                {q.options.map(o => (
                  <label key={o._id} className={`${styles.option} ${selected===o._id ? styles.selected : ''}`}>
                    <input
                      type="radio"
                      name={`q_${q._id}`}
                      value={o._id}
                      checked={selected === o._id}
                      onChange={() => handleSelect(q._id, o._id)}
                    />
                    <span className={styles.radio}>{selected === o._id ? '●' : '○'}</span>
                    <span>{o.text}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}

        <div className={styles.submitArea}>
          <p className={styles.submitNote}>
            {poll.isAnonymous ? '👤 Your response is anonymous' : `✅ Responding as ${user?.username}`}
          </p>
          <button className={styles.submitBtn} onClick={handleSubmit} disabled={submitting}>
            {submitting ? <><span className="spinner" /> Submitting…</> : 'Submit Response →'}
          </button>
        </div>
      </div>
    </div>
  );
}
