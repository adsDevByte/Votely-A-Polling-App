import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import styles from './Dashboard.module.css';

function PollCard({ poll, onDelete }) {
  const navigate = useNavigate();
  const expired  = new Date() > new Date(poll.expiresAt);
  const statusLabel = poll.isPublished ? 'Published' : expired ? 'Expired' : 'Active';
  const statusClass = poll.isPublished ? styles.published : expired ? styles.expired : styles.active;

  const copyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/p/${poll.shareToken}`);
    toast.success('Link copied!');
  };

  const handleDelete = async () => {
    if (!confirm('Delete this poll? All responses will be lost.')) return;
    try {
      await api.delete(`/polls/${poll._id}`);
      toast.success('Poll deleted');
      onDelete(poll._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.cardTop}>
        <div className={styles.meta}>
          <span className={`${styles.status} ${statusClass}`}>{statusLabel}</span>
          {poll.isAnonymous && <span className={styles.tag}>Anonymous</span>}
        </div>
        <h3 className={styles.pollTitle}>{poll.title}</h3>
        {poll.description && <p className={styles.desc}>{poll.description}</p>}
      </div>
      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.statNum}>{poll.responseCount}</span>
          <span className={styles.statLabel}>Responses</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statNum}>{poll.questions?.length || 0}</span>
          <span className={styles.statLabel}>Questions</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statNum}>
            {expired ? 'Closed' : new Date(poll.expiresAt).toLocaleDateString()}
          </span>
          <span className={styles.statLabel}>Expiry</span>
        </div>
      </div>
      <div className={styles.actions}>
        <button onClick={copyLink} className={styles.btnGhost} title="Copy link">
          🔗 Share
        </button>
        <button onClick={() => navigate(`/polls/${poll._id}/analytics`)} className={styles.btnGhost}>
          📊 Analytics
        </button>
        {!poll.isPublished && !expired && (
          <button onClick={() => navigate(`/polls/${poll._id}/edit`)} className={styles.btnGhost}>
            ✏️ Edit
          </button>
        )}
        <button onClick={handleDelete} className={styles.btnDanger}>🗑</button>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [polls, setPolls]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/polls/my')
      .then(r => setPolls(r.data))
      .catch(() => toast.error('Failed to load polls'))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = id => setPolls(p => p.filter(x => x._id !== id));

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back, <span className={styles.name}>{user?.username}</span></p>
        </div>
        <Link to="/polls/create" className={styles.createBtn}>+ Create Poll</Link>
      </div>

      {loading ? (
        <div className={styles.grid}>
          {[1,2,3].map(i => <div key={i} className={`${styles.card} skeleton`} style={{ height: 220 }} />)}
        </div>
      ) : polls.length === 0 ? (
        <div className={styles.empty}>
          <span>📋</span>
          <h3>No polls yet</h3>
          <p>Create your first poll to start collecting responses</p>
          <Link to="/polls/create" className={styles.createBtn}>Create your first poll</Link>
        </div>
      ) : (
        <>
          <div className={styles.summary}>
            <div className={styles.summCard}><span>{polls.length}</span><label>Total Polls</label></div>
            <div className={styles.summCard}><span>{polls.reduce((a,p)=>a+p.responseCount,0)}</span><label>Total Responses</label></div>
            <div className={styles.summCard}><span>{polls.filter(p => !p.isPublished && new Date() <= new Date(p.expiresAt)).length}</span><label>Active</label></div>
            <div className={styles.summCard}><span>{polls.filter(p => p.isPublished).length}</span><label>Published</label></div>
          </div>
          <div className={styles.grid}>
            {polls.map(p => <PollCard key={p._id} poll={p} onDelete={handleDelete} />)}
          </div>
        </>
      )}
    </div>
  );
}
