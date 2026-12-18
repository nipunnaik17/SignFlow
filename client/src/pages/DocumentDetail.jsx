import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function DocumentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [history, setHistory] = useState([]);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [d, h] = await Promise.all([api.get(`/documents/${id}`), api.get(`/documents/${id}/history`)]);
      setDoc(d.data.document);
      setHistory(h.data.history);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try { await fn(); await load(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  const openFile = () => run(async () => {
    const res = await api.get(`/documents/${id}/file`, { responseType: 'blob' });
    window.open(URL.createObjectURL(res.data), '_blank');
  });

  const decide = (action) => {
    if (action === 'reject' && !comment.trim()) return setError('Add a comment explaining the rejection');
    run(async () => { await api.patch(`/documents/${id}/${action}`, { comment }); setComment(''); });
  };

  const remove = async () => {
    if (!window.confirm('Delete this draft? This cannot be undone.')) return;
    setBusy(true);
    try { await api.delete(`/documents/${id}`); navigate('/'); } catch (e) { setError(errorMessage(e)); setBusy(false); }
  };

  if (!doc) return error ? <p className="alert">{error}</p> : <p className="muted">Loading…</p>;

  const isOwner = doc.uploadedBy._id === user.id;
  const canReview = user.role === 'manager' && doc.status === 'pending' && doc.currentApprover._id === user.id && !isOwner;

  return (
    <>
      <p><Link to="/">← All documents</Link></p>
      <div className="card">
        <div className="row between">
          <h1>{doc.title}</h1>
          <StatusBadge status={doc.status} />
        </div>
        <p>{doc.description || <span className="muted">No description</span>}</p>
        <dl>
          <dt>Submitted by</dt><dd>{doc.uploadedBy.name}</dd>
          <dt>Approver</dt><dd>{doc.currentApprover.name}</dd>
          <dt>Created</dt><dd>{new Date(doc.createdAt).toLocaleString()}</dd>
          <dt>File</dt><dd>{doc.originalName}</dd>
        </dl>
        {error && <p className="alert">{error}</p>}
        <div className="row">
          <button className="btn ghost" onClick={openFile} disabled={busy}>View PDF</button>
          {isOwner && doc.status === 'draft' && (
            <>
              <Link className="btn ghost" to={`/documents/${id}/edit`}>Edit draft</Link>
              <button className="btn" disabled={busy} onClick={() => run(() => api.patch(`/documents/${id}/submit`))}>Submit for approval</button>
              <button className="btn danger" disabled={busy} onClick={remove}>Delete draft</button>
            </>
          )}
        </div>
      </div>

      {canReview && (
        <div className="card">
          <h2>Your review</h2>
          <label>Comment (required to reject)
            <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} />
          </label>
          <div className="row">
            <button className="btn" disabled={busy} onClick={() => decide('approve')}>Approve</button>
            <button className="btn danger" disabled={busy} onClick={() => decide('reject')}>Reject</button>
          </div>
        </div>
      )}

      <div className="card">
        <h2>Activity</h2>
        <ul className="history">
          {history.map((h) => (
            <li key={h._id}>
              <b>{h.actionBy?.name}</b> {h.action} this document
              <time>{new Date(h.timestamp).toLocaleString()}</time>
              {h.comment && <blockquote>{h.comment}</blockquote>}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
