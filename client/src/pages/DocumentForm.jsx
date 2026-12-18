import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../services/api';

const MAX = 5 * 1024 * 1024;

export default function DocumentForm() {
  const { id } = useParams(); // present when editing a draft
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', approverId: '' });
  const [file, setFile] = useState(null);
  const [managers, setManagers] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/users/managers').then((r) => setManagers(r.data.managers)).catch((e) => setError(errorMessage(e)));
    if (id) {
      api.get(`/documents/${id}`).then(({ data }) => {
        const d = data.document;
        if (d.status !== 'draft') return navigate(`/documents/${id}`);
        setForm({ title: d.title, description: d.description, approverId: d.currentApprover._id });
      }).catch((e) => setError(errorMessage(e)));
    }
  }, [id, navigate]);

  const pickFile = (e) => {
    const f = e.target.files[0];
    if (!f) return setFile(null);
    if (f.type !== 'application/pdf') { e.target.value = ''; return setError('Only PDF files are allowed'); }
    if (f.size > MAX) { e.target.value = ''; return setError('File is larger than 5 MB'); }
    setError('');
    setFile(f);
  };

  const save = async (submit) => {
    if (!form.title.trim()) return setError('Title is required');
    if (!form.approverId) return setError('Choose an approver');
    if (!id && !file) return setError('Attach a PDF file');

    const data = new FormData();
    data.append('title', form.title);
    data.append('description', form.description);
    data.append('approverId', form.approverId);
    if (file) data.append('file', file);

    setBusy(true);
    try {
      let docId = id;
      if (id) {
        await api.put(`/documents/${id}`, data);
        if (submit) await api.patch(`/documents/${id}/submit`);
      } else {
        data.append('submit', String(submit));
        docId = (await api.post('/documents', data)).data.document._id;
      }
      navigate(`/documents/${docId}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="card narrow wide">
      <h1>{id ? 'Edit draft' : 'New document'}</h1>
      {error && <p className="alert">{error}</p>}
      <label>Title<input value={form.title} onChange={set('title')} maxLength={120} /></label>
      <label>Description<textarea rows={4} value={form.description} onChange={set('description')} maxLength={1000} /></label>
      <label>Approver
        <select value={form.approverId} onChange={set('approverId')}>
          <option value="">Choose a manager</option>
          {managers.map((m) => <option key={m._id} value={m._id}>{m.name} ({m.email})</option>)}
        </select>
      </label>
      {managers.length === 0 && <p className="muted">No managers yet. Register a manager account first.</p>}
      <label>PDF file (max 5 MB){id && ' – leave empty to keep the current file'}
        <input type="file" accept="application/pdf" onChange={pickFile} />
      </label>
      <div className="row">
        <button className="btn ghost" disabled={busy} onClick={() => save(false)}>Save as draft</button>
        <button className="btn" disabled={busy} onClick={() => save(true)}>Submit for approval</button>
      </div>
    </div>
  );
}
