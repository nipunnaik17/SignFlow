import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const emptyFilters = { q: '', status: '', from: '', to: '', assigned: false };

export default function Dashboard() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(emptyFilters);
  const [docs, setDocs] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/documents/stats').then((r) => setStats(r.data.stats)).catch((e) => setError(errorMessage(e)));
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '' && v !== false));
        setDocs((await api.get('/documents', { params })).data.documents);
        setError('');
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [filters]);

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <>
      <h1>Hello, {user.name.split(' ')[0]}</h1>

      {stats && (
        <section className="stats">
          {user.role === 'manager' && (
            <button className="stat highlight" onClick={() => setFilters({ ...emptyFilters, assigned: true })}>
              <b>{stats.awaitingMyApproval}</b><span>waiting for your review</span>
            </button>
          )}
          {['draft', 'pending', 'approved', 'rejected'].map((s) => (
            <button key={s} className="stat" onClick={() => setFilters({ ...emptyFilters, status: s })}>
              <b>{stats[s]}</b><span>{s}</span>
            </button>
          ))}
        </section>
      )}

      <section className="filters">
        <input placeholder="Search by title" value={filters.q} onChange={set('q')} aria-label="Search by title" />
        <select value={filters.status} onChange={set('status')} aria-label="Status">
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <input type="date" value={filters.from} onChange={set('from')} aria-label="From date" />
        <input type="date" value={filters.to} onChange={set('to')} aria-label="To date" />
        {user.role === 'manager' && (
          <label className="check"><input type="checkbox" checked={filters.assigned} onChange={set('assigned')} /> Needs my review</label>
        )}
        <button className="btn ghost" onClick={() => setFilters(emptyFilters)}>Clear</button>
      </section>

      {error && <p className="alert">{error}</p>}
      {loading ? <p className="muted">Loading…</p> : docs.length === 0 ? (
        <div className="card empty">
          <p>No documents match.</p>
          <Link className="btn" to="/documents/new">Create your first document</Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Title</th><th>Status</th><th>Submitted by</th><th>Approver</th><th>Created</th></tr></thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d._id}>
                  <td><Link to={`/documents/${d._id}`}>{d.title}</Link></td>
                  <td><StatusBadge status={d.status} /></td>
                  <td>{d.uploadedBy?.name}</td>
                  <td>{d.currentApprover?.name}</td>
                  <td>{new Date(d.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
