import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import Badge from '../components/Badge';
import { SEVERITIES, STATUSES, fmtDate } from '../utils';

// Bug tracker: every bug in the workspace
export default function Issues() {
  const [bugs, setBugs] = useState([]);
  const [filters, setFilters] = useState({ severity: '', status: '', q: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams({ type: 'bug' });
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
    api('/tasks?' + params).then((d) => setBugs(d.tasks)).catch((e) => setError(e.message));
  }, [filters]);

  return (
    <>
      <div className="page-head"><div><h1>Issue tracker</h1><p className="muted">Report new bugs from a project page with "New task or bug".</p></div></div>
      {error && <p className="error">{error}</p>}
      <div className="toolbar">
        <input placeholder="Search bugs" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
        <select value={filters.severity} onChange={(e) => setFilters({ ...filters, severity: e.target.value })}>
          <option value="">All severities</option>{SEVERITIES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
      {bugs.length === 0 ? <div className="card empty">No bugs match these filters.</div> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Key</th><th>Title</th><th>Project</th><th>Severity</th><th>Status</th><th>Assignee</th><th>Reported</th></tr></thead>
            <tbody>
              {bugs.map((b) => (
                <tr key={b._id}>
                  <td><Link to={`/tasks/${b._id}`}>{b.key}</Link></td>
                  <td>{b.title}</td>
                  <td>{b.project?.name}</td>
                  <td><Badge value={b.severity} /></td>
                  <td><Badge value={b.status} /></td>
                  <td>{b.assignee?.name || '-'}</td>
                  <td>{fmtDate(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
