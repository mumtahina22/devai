import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import Badge from '../components/Badge';
import Kanban from '../components/Kanban';
import { PRIORITIES, SEVERITIES, STATUSES, fmtDate, isOverdue } from '../utils';

const emptyTask = { title: '', description: '', type: 'task', priority: 'medium', severity: 'medium', assignee: '', dueDate: '' };

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const canManage = ['admin', 'manager'].includes(user.role);

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [filters, setFilters] = useState({ q: '', status: '', type: '' });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyTask);
  const [error, setError] = useState('');
  const [view, setView] = useState('board'); // 'board' or 'list'

  function loadTasks() {
    const params = new URLSearchParams({ projectId: id });
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
    api('/tasks?' + params).then((d) => setTasks(d.tasks)).catch((e) => setError(e.message));
  }

  useEffect(() => {
    api('/projects/' + id).then(setProject).catch((e) => setError(e.message));
    api('/team').then((d) => setMembers(d.members));
  }, [id]);
  useEffect(loadTasks, [id, filters]);

  async function createTask(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/tasks', { method: 'POST', body: { ...form, projectId: id } });
      setForm(emptyTask);
      setShowForm(false);
      loadTasks();
    } catch (err) { setError(err.message); }
  }
  // Called when a card is dropped in another column
  async function moveTask(task, status) {
    setTasks((all) => all.map((t) => (t._id === task._id ? { ...t, status } : t))); // update the screen first
    try { await api('/tasks/' + task._id, { method: 'PATCH', body: { status } }); }
    catch (err) { setError(err.message); loadTasks(); } // undo if the server said no
  }
  async function setStatus(status) { setProject(await api('/projects/' + id, { method: 'PATCH', body: { status } })); }
  async function remove() {
    if (!confirm('Delete this project and all its tasks?')) return;
    await api('/projects/' + id, { method: 'DELETE' });
    navigate('/projects');
  }
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  if (!project) return <p className="empty">{error || 'Loading...'}</p>;

  return (
    <>
      <div className="page-head">
        <div><h1>{project.name}</h1><p className="muted">{project.key} - {project.description || 'No description'}</p></div>
        <div className="row">
          {canManage && (
            <select value={project.status} onChange={(e) => setStatus(e.target.value)}>
              <option value="active">Active</option><option value="completed">Completed</option><option value="archived">Archived</option>
            </select>
          )}
          {user.role === 'admin' && <button className="btn danger" onClick={remove}>Delete</button>}
          <button className="btn primary" onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'New task or bug'}</button>
        </div>
      </div>

      {showForm && (
        <form className="card" onSubmit={createTask}>
          <label>Title</label>
          <input value={form.title} onChange={set('title')} required />
          <div className="form-row">
            <div><label>Type</label><select value={form.type} onChange={set('type')}><option value="task">Task</option><option value="bug">Bug</option></select></div>
            <div><label>Priority</label><select value={form.priority} onChange={set('priority')}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></div>
            {form.type === 'bug' && <div><label>Severity</label><select value={form.severity} onChange={set('severity')}>{SEVERITIES.map((s) => <option key={s}>{s}</option>)}</select></div>}
            <div><label>Assignee</label>
              <select value={form.assignee} onChange={set('assignee')}><option value="">Unassigned</option>{members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}</select>
            </div>
            <div><label>Due date</label><input type="date" value={form.dueDate} onChange={set('dueDate')} /></div>
          </div>
          <label>Description</label>
          <textarea value={form.description} onChange={set('description')} />
          <p><button className="btn primary" type="submit">Create</button></p>
        </form>
      )}
      {error && <p className="error">{error}</p>}

      <div className="toolbar">
        <input placeholder="Search tasks" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
          <option value="">Tasks and bugs</option><option value="task">Tasks</option><option value="bug">Bugs</option>
        </select>
        <button className="btn" onClick={() => setView(view === 'board' ? 'list' : 'board')}>{view === 'board' ? 'Show list' : 'Show board'}</button>
      </div>

      {view === 'board' ? <Kanban tasks={tasks} onMove={moveTask} /> : tasks.length === 0 ? <div className="card empty">No tasks match. Create one with "New task or bug".</div> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Key</th><th>Title</th><th>Type</th><th>Priority</th><th>Status</th><th>Assignee</th><th>Due</th></tr></thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t._id}>
                  <td><Link to={`/tasks/${t._id}`}>{t.key}</Link></td>
                  <td>{t.title}</td>
                  <td><Badge value={t.type} /></td>
                  <td><Badge value={t.priority} /></td>
                  <td><Badge value={t.status} /></td>
                  <td>{t.assignee?.name || '-'}</td>
                  <td className={isOverdue(t) ? 'error' : ''}>{fmtDate(t.dueDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
