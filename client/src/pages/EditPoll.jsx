import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import styles from './PollForm.module.css';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

export default function EditPoll() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading]   = useState(false);
  const [fetching, setFetching] = useState(true);
  const [form, setForm] = useState(null);

  useEffect(() => {
    api.get(`/polls/${id}`)
      .then(r => {
        const p = r.data;
        setForm({
          title: p.title,
          description: p.description || '',
          isAnonymous: p.isAnonymous,
          expiresAt: p.expiresAt ? new Date(p.expiresAt) : null,
          questions: p.questions.map(q => ({
            id: q._id,
            text: q.text,
            isMandatory: q.isMandatory,
            options: q.options.map(o => ({ id: o._id, text: o.text })),
          })),
        });
      })
      .catch(() => { toast.error('Poll not found'); navigate('/dashboard'); })
      .finally(() => setFetching(false));
  }, [id]);

  if (fetching) return <div style={{display:'flex',justifyContent:'center',padding:80}}><div className="spinner" /></div>;
  if (!form)    return null;

  const updateQuestion = (qIdx, key, val) =>
    setForm(f => ({ ...f, questions: f.questions.map((q,i) => i===qIdx ? {...q,[key]:val} : q) }));
  const addQuestion = () =>
    setForm(f => ({ ...f, questions: [...f.questions, { id: crypto.randomUUID(), text:'', isMandatory:true, options:[{id:crypto.randomUUID(),text:''},{id:crypto.randomUUID(),text:''}] }] }));
  const removeQuestion = qIdx =>
    setForm(f => ({ ...f, questions: f.questions.filter((_,i) => i!==qIdx) }));
  const updateOption = (qIdx, oIdx, val) =>
    setForm(f => ({ ...f, questions: f.questions.map((q,i) => i!==qIdx ? q : { ...q, options: q.options.map((o,j) => j===oIdx ? {...o,text:val} : o) }) }));
  const addOption = qIdx =>
    setForm(f => ({ ...f, questions: f.questions.map((q,i) => i!==qIdx ? q : { ...q, options: [...q.options, {id:crypto.randomUUID(),text:''}] }) }));
  const removeOption = (qIdx, oIdx) =>
    setForm(f => ({ ...f, questions: f.questions.map((q,i) => i!==qIdx ? q : { ...q, options: q.options.filter((_,j) => j!==oIdx) }) }));

  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Poll title is required');
    if (!form.expiresAt)    return toast.error('Expiry date is required');
    for (const [qi, q] of form.questions.entries()) {
      if (!q.text.trim()) return toast.error(`Question ${qi+1} text is required`);
      if (q.options.length < 2) return toast.error(`Question ${qi+1} needs at least 2 options`);
      for (const o of q.options) if (!o.text.trim()) return toast.error(`All options must have text`);
    }
    setLoading(true);
    try {
      await api.put(`/polls/${id}`, {
        title: form.title, description: form.description,
        isAnonymous: form.isAnonymous, expiresAt: form.expiresAt.toISOString(),
        questions: form.questions.map((q,i) => ({ text:q.text, isMandatory:q.isMandatory, order:i, options: q.options.map(o=>({text:o.text})) })),
      });
      toast.success('Poll updated!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.pageHeader}>
          <h1>Edit Poll</h1>
          <p>Update your poll settings and questions</p>
        </div>
        <form onSubmit={handleSubmit} className={styles.form}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>📋 Poll Details</h2>
            <div className={styles.field}>
              <label>Poll Title *</label>
              <input type="text" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} required />
            </div>
            <div className={styles.field}>
              <label>Description</label>
              <textarea rows={3} value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} />
            </div>
            <div className={styles.row}>
              <div className={styles.field}>
                <label>Expires At *</label>
                <DatePicker
                  selected={form.expiresAt}
                  onChange={date => setForm(f => ({ ...f, expiresAt: date }))}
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
                  <button type="button" className={`${styles.toggleBtn} ${!form.isAnonymous?styles.toggleActive:''}`} onClick={()=>setForm(f=>({...f,isAnonymous:false}))}>🔐 Authenticated</button>
                  <button type="button" className={`${styles.toggleBtn} ${form.isAnonymous?styles.toggleActive:''}`} onClick={()=>setForm(f=>({...f,isAnonymous:true}))}>👤 Anonymous</button>
                </div>
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>❓ Questions</h2>
              <span className={styles.qCount}>{form.questions.length} questions</span>
            </div>
            {form.questions.map((q, qi) => (
              <div key={q.id} className={styles.questionCard}>
                <div className={styles.qHeader}>
                  <span className={styles.qNum}>Q{qi+1}</span>
                  <div className={styles.qActions}>
                    <label className={styles.checkLabel}>
                      <input type="checkbox" checked={q.isMandatory} onChange={e=>updateQuestion(qi,'isMandatory',e.target.checked)} />
                      <span>Mandatory</span>
                    </label>
                    {form.questions.length > 1 && <button type="button" className={styles.removeBtn} onClick={()=>removeQuestion(qi)}>✕</button>}
                  </div>
                </div>
                <div className={styles.field}>
                  <input type="text" placeholder={`Question ${qi+1}`} value={q.text} onChange={e=>updateQuestion(qi,'text',e.target.value)} required />
                </div>
                <div className={styles.optionsList}>
                  {q.options.map((o, oi) => (
                    <div key={o.id} className={styles.optionRow}>
                      <span className={styles.optionBullet}>○</span>
                      <input type="text" placeholder={`Option ${oi+1}`} value={o.text} onChange={e=>updateOption(qi,oi,e.target.value)} required />
                      {q.options.length > 2 && <button type="button" className={styles.removeOpt} onClick={()=>removeOption(qi,oi)}>✕</button>}
                    </div>
                  ))}
                  <button type="button" className={styles.addOptBtn} onClick={()=>addOption(qi)}>+ Add Option</button>
                </div>
              </div>
            ))}
            <button type="button" className={styles.addQBtn} onClick={addQuestion}>+ Add Question</button>
          </section>

          <div className={styles.formFooter}>
            <button type="button" className={styles.cancelBtn} onClick={()=>navigate('/dashboard')}>Cancel</button>
            <button type="submit" className={styles.submitBtn} disabled={loading}>
              {loading ? <><span className="spinner"/>Saving...</> : '💾 Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
