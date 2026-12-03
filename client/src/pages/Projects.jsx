import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function Projects() {
  const { user } = useAuth();
  const canManage = ['admin', 'manager'].includes(user.role);
  const [data, setData] = useState({ projects: [], total: 0, page: 1, pages: 1 });
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', key: '', description: '' });
  const [error, setError] = useState('');

  function load() {
    const params = new URLSearchParams({ page, limit: 6 });
    if (q) params.set('q', q);
    if (status) params.set('status', status);
    api('/projects?' + params).then(setData).catch((e) => setError(e.message));
  }
  useEffect(load, [q, status, page]);

  async function create(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/projects', { method: 'POST', body: form });
      setForm({ name: '', key: '', description: '' });
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Projects</h1>
        {canManage && <button className="btn primary" onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'New project'}</button>}
      </div>

      {showForm && (
        <form className="card" onSubmit={create}>
          <div className="form-row">
            <div><label>Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div><label>Key (2-6 letters, e.g. DEV)</label><input value={form.key} maxLength={6} onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })} required /></div>
          </div>
          <label>Description</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <p><button className="btn primary" type="submit">Create project</button></p>
        </form>
      )}
      {error && <p className="error">{error}</p>}

      <div className="toolbar">
        <input placeholder="Search projects" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {data.projects.length === 0 ? (
        <div className="card empty">No projects yet. {canManage ? 'Create the first one with "New project".' : 'Ask a manager to create one.'}</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Key</th><th>Name</th><th>Status</th><th>Members</th></tr></thead>
            <tbody>
              {data.projects.map((p) => (
                <tr key={p._id}>
                  <td>{p.key}</td>
                  <td><Link to={`/projects/${p._id}`}>{p.name}</Link></td>
                  <td><span className={`badge ${p.status === 'completed' ? 'done' : ''}`}>{p.status}</span></td>
                  <td>{p.members.map((m) => m.name).join(', ') || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="pager">
        <button className="btn small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span className="muted small">Page {data.page} of {data.pages}</span>
        <button className="btn small" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>
  );
}
