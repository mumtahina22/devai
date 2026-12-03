import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import Badge from '../components/Badge';
import { STATUSES, fmtDate, isOverdue } from '../utils';

export default function MyTasks() {
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');

  const load = () => api('/tasks?assignee=me').then((d) => setTasks(d.tasks)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function setStatus(id, status) {
    try { await api('/tasks/' + id, { method: 'PATCH', body: { status } }); load(); }
    catch (err) { setError(err.message); }
  }

  // unfinished work first
  const sorted = [...tasks].sort((a, b) => (a.status === 'done') - (b.status === 'done'));

  return (
    <>
      <div className="page-head"><h1>My tasks</h1></div>
      {error && <p className="error">{error}</p>}
      {sorted.length === 0 ? <div className="card empty">Nothing is assigned to you right now.</div> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Key</th><th>Title</th><th>Project</th><th>Priority</th><th>Due</th><th>Status</th></tr></thead>
            <tbody>
              {sorted.map((t) => (
                <tr key={t._id}>
                  <td><Link to={`/tasks/${t._id}`}>{t.key}</Link></td>
                  <td>{t.title}</td>
                  <td>{t.project?.name}</td>
                  <td><Badge value={t.priority} /></td>
                  <td className={isOverdue(t) ? 'error' : ''}>{fmtDate(t.dueDate)}</td>
                  <td>
                    <select value={t.status} onChange={(e) => setStatus(t._id, e.target.value)}>
                      {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
