import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import styles from './PollForm.module.css';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

const emptyOption   = () => ({ id: crypto.randomUUID(), text: '' });
const emptyQuestion = () => ({
  id: crypto.randomUUID(),
  text: '',
  isMandatory: true,
  options: [emptyOption(), emptyOption()],
});

export default function CreatePoll() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    isAnonymous: false,
    expiresAt: '',
    questions: [emptyQuestion()],
  });

  
  const updateQuestion = (qIdx, key, val) =>
    setForm(f => ({ ...f, questions: f.questions.map((q,i) => i===qIdx ? {...q,[key]:val} : q) }));

  const addQuestion = () =>
    setForm(f => ({ ...f, questions: [...f.questions, emptyQuestion()] }));

  const removeQuestion = qIdx =>
    setForm(f => ({ ...f, questions: f.questions.filter((_,i) => i!==qIdx) }));

  const updateOption = (qIdx, oIdx, val) =>
    setForm(f => ({
      ...f,
      questions: f.questions.map((q,i) =>
        i!==qIdx ? q : { ...q, options: q.options.map((o,j) => j===oIdx ? {...o,text:val} : o) }
      ),
    }));

  const addOption = qIdx =>
    setForm(f => ({
      ...f,
      questions: f.questions.map((q,i) =>
        i!==qIdx ? q : { ...q, options: [...q.options, emptyOption()] }
      ),
    }));

  const removeOption = (qIdx, oIdx) =>
    setForm(f => ({
      ...f,
      questions: f.questions.map((q,i) =>
        i!==qIdx ? q : { ...q, options: q.options.filter((_,j) => j!==oIdx) }
      ),
    }));


  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Poll title is required');
    if (!form.expiresAt)    return toast.error('Expiry date is required');
    if (new Date(form.expiresAt) <= new Date()) return toast.error('Expiry must be in the future');

    for (const [qi, q] of form.questions.entries()) {
      if (!q.text.trim()) return toast.error(`Question ${qi+1} text is required`);
      if (q.options.length < 2) return toast.error(`Question ${qi+1} needs at least 2 options`);
      for (const o of q.options) {
        if (!o.text.trim()) return toast.error(`All options in question ${qi+1} must have text`);
      }
    }

    setLoading(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        isAnonymous: form.isAnonymous,
        expiresAt: form.expiresAt,
        questions: form.questions.map((q, i) => ({
          text: q.text, isMandatory: q.isMandatory, order: i,
          options: q.options.map(o => ({ text: o.text })),
        })),
      };
      await api.post('/polls', payload);
      toast.success('Poll created!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create poll');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.pageHeader}>
          <h1>Create Poll</h1>
          <p>Build your poll and share it with the world</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Poll Settings */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>📋 Poll Details</h2>
            <div className={styles.field}>
              <label>Poll Title *</label>
              <input type="text" placeholder="What's this poll about?" value={form.title}
                onChange={e => setForm(f=>({...f,title:e.target.value}))} required />
            </div>
            <div className={styles.field}>
              <label>Description</label>
              <textarea rows={3} placeholder="Give respondents some context (optional)"
                value={form.description} onChange={e => setForm(f=>({...f,description:e.target.value}))} />
            </div>
            <div className={styles.row}>
              <div className={styles.field}>
                <label>Expires At *</label>
                <DatePicker
                  selected={form.expiresAt ? new Date(form.expiresAt) : null}
                  onChange={date => setForm(f => ({ ...f, expiresAt: date.toISOString() }))}
                  showTimeSelect
                  minDate={new Date(Date.now() + 5 * 60000)}
                  dateFormat="dd/MM/yyyy h:mm aa"
                  placeholderText="Select expiry date & time"
                  className={styles.input}
                />
              </div>
              <div className={styles.field}>
                <label>Response Mode</label>
                <div className={styles.toggle}>
                  <button type="button" className={`${styles.toggleBtn} ${!form.isAnonymous ? styles.toggleActive : ''}`}
                    onClick={() => setForm(f=>({...f,isAnonymous:false}))}>🔐 Authenticated</button>
                  <button type="button" className={`${styles.toggleBtn} ${form.isAnonymous ? styles.toggleActive : ''}`}
                    onClick={() => setForm(f=>({...f,isAnonymous:true}))}>👤 Anonymous</button>
                </div>
                <p className={styles.hint}>
                  {form.isAnonymous ? 'Anyone can respond without logging in' : 'Respondents must be logged in (prevents duplicates)'}
                </p>
              </div>
            </div>
          </section>

          {/* Questions */}
          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>❓ Questions</h2>
              <span className={styles.qCount}>{form.questions.length} question{form.questions.length !== 1 ? 's' : ''}</span>
            </div>

            {form.questions.map((q, qi) => (
              <div key={q.id} className={styles.questionCard}>
                <div className={styles.qHeader}>
                  <span className={styles.qNum}>Q{qi+1}</span>
                  <div className={styles.qActions}>
                    <label className={styles.checkLabel}>
                      <input type="checkbox" checked={q.isMandatory}
                        onChange={e => updateQuestion(qi,'isMandatory',e.target.checked)} />
                      <span>Mandatory</span>
                    </label>
                    {form.questions.length > 1 && (
                      <button type="button" className={styles.removeBtn} onClick={() => removeQuestion(qi)}>✕</button>
                    )}
                  </div>
                </div>

                <div className={styles.field}>
                  <input type="text" placeholder={`Question ${qi+1}`} value={q.text}
                    onChange={e => updateQuestion(qi,'text',e.target.value)} required />
                </div>

                <div className={styles.optionsList}>
                  {q.options.map((o, oi) => (
                    <div key={o.id} className={styles.optionRow}>
                      <span className={styles.optionBullet}>○</span>
                      <input type="text" placeholder={`Option ${oi+1}`} value={o.text}
                        onChange={e => updateOption(qi,oi,e.target.value)} required />
                      {q.options.length > 2 && (
                        <button type="button" className={styles.removeOpt} onClick={() => removeOption(qi,oi)}>✕</button>
                      )}
                    </div>
                  ))}
                  <button type="button" className={styles.addOptBtn} onClick={() => addOption(qi)}>
                    + Add Option
                  </button>
                </div>
              </div>
            ))}

            <button type="button" className={styles.addQBtn} onClick={addQuestion}>
              + Add Question
            </button>
          </section>

          <div className={styles.formFooter}>
            <button type="button" className={styles.cancelBtn} onClick={() => navigate('/dashboard')}>Cancel</button>
            <button type="submit" className={styles.submitBtn} disabled={loading}>
              {loading ? <><span className="spinner" /> Creating...</> : '🚀 Create Poll'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
