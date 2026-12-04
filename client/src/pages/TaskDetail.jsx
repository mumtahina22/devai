import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import Badge from '../components/Badge';
import GitTimeline from '../components/GitTimeline';
import { PRIORITIES, STATUSES, fmtDate, timeAgo } from '../utils';

export default function TaskDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isManager = ['admin', 'manager'].includes(user.role);

  const [task, setTask] = useState(null);
  const [members, setMembers] = useState([]);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const loadSide = () => {
    api(`/tasks/${id}/comments`).then(setComments);
    api(`/tasks/${id}/activity`).then(setActivity);
  };
  useEffect(() => {
    api('/tasks/' + id).then(setTask).catch((e) => setError(e.message));
    api('/team').then((d) => setMembers(d.members));
    loadSide();
  }, [id]);

  async function update(fields) {
    setError('');
    try {
      setTask(await api('/tasks/' + id, { method: 'PATCH', body: fields }));
      loadSide();
    } catch (err) { setError(err.message); }
  }
  async function addComment(e) {
    e.preventDefault();
    try {
      await api(`/tasks/${id}/comments`, { method: 'POST', body: { text } });
      setText('');
      loadSide();
    } catch (err) { setError(err.message); }
  }
  async function remove() {
    if (!confirm('Delete this task?')) return;
    await api('/tasks/' + id, { method: 'DELETE' });
    navigate(`/projects/${task.project._id}`);
  }

  if (!task) return <p className="empty">{error || 'Loading...'}</p>;
  const canChangeStatus = isManager || task.assignee?._id === user.id;

  return (
    <>
      <p className="small"><Link to={`/projects/${task.project._id}`}>{task.project.name}</Link> / {task.key}</p>
      <div className="page-head">
        <h1>{task.title}</h1>
        {isManager && <button className="btn danger" onClick={remove}>Delete</button>}
      </div>
      {error && <p className="error">{error}</p>}

      <div className="two-col">
        <div>
          <div className="card">
            <div className="row"><Badge value={task.type} /><Badge value={task.priority} />{task.type === 'bug' && <Badge value={task.severity} />}</div>
            <h3 style={{ marginTop: '1rem' }}>Description</h3>
            <p style={{ whiteSpace: 'pre-wrap' }}>{task.description || 'No description.'}</p>
            {task.acceptanceCriteria?.length > 0 && (
              <>
                <h3>Acceptance criteria</h3>
                <ul>{task.acceptanceCriteria.map((c, i) => <li key={i}>{c}</li>)}</ul>
              </>
            )}
          </div>

          <GitTimeline projectId={task.project._id} taskKey={task.key} />

          <div className="card">
            <h2>Comments</h2>
            {comments.length === 0 && <p className="muted">No comments yet.</p>}
            <ul className="list">
              {comments.map((c) => (
                <li key={c._id}><b>{c.author?.name}</b> <span className="muted small">{timeAgo(c.createdAt)}</span><br />{c.text}</li>
              ))}
            </ul>
            <form onSubmit={addComment}>
              <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment" required />
              <p><button className="btn primary" type="submit">Add comment</button></p>
            </form>
          </div>
        </div>

        <div>
          <div className="card">
            <h2>Details</h2>
            <label>Status</label>
            <select value={task.status} disabled={!canChangeStatus} onChange={(e) => update({ status: e.target.value })}>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <label>Assignee</label>
            <select value={task.assignee?._id || ''} disabled={!isManager} onChange={(e) => update({ assignee: e.target.value })}>
              <option value="">Unassigned</option>{members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
            </select>
            <label>Priority</label>
            <select value={task.priority} disabled={!isManager} onChange={(e) => update({ priority: e.target.value })}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
            <label>Due date</label>
            <input type="date" value={task.dueDate ? task.dueDate.slice(0, 10) : ''} disabled={!isManager} onChange={(e) => update({ dueDate: e.target.value })} />
            <p className="muted small">Created by {task.createdBy?.name} on {fmtDate(task.createdAt)}</p>
          </div>
          <div className="card">
            <h2>Activity</h2>
            <ul className="list small">
              {activity.map((a) => <li key={a._id}><b>{a.actor?.name}</b> {a.text}<br /><span className="muted">{timeAgo(a.createdAt)}</span></li>)}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
