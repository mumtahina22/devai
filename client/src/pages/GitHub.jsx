import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { timeAgo } from '../utils';

export default function GitHub() {
  const { user } = useAuth();
  const canManage = ['admin', 'manager'].includes(user.role);
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState('');
  const [repo, setRepo] = useState('');
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const project = projects.find((p) => p._id === projectId);
  const webhookUrl = (import.meta.env.VITE_API_URL || window.location.origin) + '/api/github/webhook';

  useEffect(() => {
    api('/projects?limit=50').then((d) => {
      setProjects(d.projects);
      if (d.projects[0]) setProjectId(d.projects[0]._id);
    });
  }, []);

  const loadActivity = () => api('/github/activity?projectId=' + projectId).then((d) => setItems(d.items)).catch((e) => setError(e.message));
  useEffect(() => {
    if (!projectId) return;
    setRepo(project?.githubRepo || '');
    setMessage(''); setError('');
    loadActivity();
  }, [projectId]);

  async function saveRepo() {
    setError(''); setMessage('');
    try {
      const updated = await api('/projects/' + projectId, { method: 'PATCH', body: { githubRepo: repo.trim() } });
      setProjects(projects.map((p) => (p._id === projectId ? { ...p, githubRepo: updated.githubRepo } : p)));
      setMessage('Repository saved.');
    } catch (err) { setError(err.message); }
  }
  async function sync() {
    setError(''); setMessage('Syncing...');
    try {
      const r = await api('/github/sync/' + projectId, { method: 'POST' });
      setMessage(`Read ${r.commits} commits and ${r.pullRequests} pull requests from GitHub.`);
      loadActivity();
    } catch (err) { setMessage(''); setError(err.message); }
  }

  return (
    <>
      <div className="page-head"><div><h1>GitHub activity</h1><p className="muted">Commits and pull requests linked to tasks by their key (DEV-24).</p></div></div>
      <div className="toolbar">
        <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          {projects.map((p) => <option key={p._id} value={p._id}>{p.key} - {p.name}</option>)}
        </select>
      </div>

      {canManage && (
        <div className="card">
          <h2>Connect a repository</h2>
          <div className="form-row">
            <div><label>Repository (owner/name)</label><input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="octocat/hello-world" /></div>
          </div>
          <p className="row">
            <button className="btn primary" onClick={saveRepo}>Save repository</button>
            <button className="btn" onClick={sync} disabled={!project?.githubRepo}>Sync recent activity</button>
          </p>
          <p className="muted small">For live updates add a webhook on GitHub (Settings, Webhooks): payload URL <code>{webhookUrl}</code>, content type <code>application/json</code>, the same secret as <code>GITHUB_WEBHOOK_SECRET</code>, events: Pushes and Pull requests.</p>
        </div>
      )}
      {message && <p className="muted">{message}</p>}
      {error && <p className="error">{error}</p>}

      {items.length === 0 ? <div className="card empty">No activity yet. Connect a repository, then sync or push a commit.</div> : (
        <div className="card">
          <ul className="list">
            {items.map((i) => (
              <li key={i._id}>
                <span className={`badge ${i.state || ''}`}>{i.type === 'commit' ? 'commit' : `PR ${i.state}`}</span>{' '}
                <a href={i.url} target="_blank" rel="noreferrer">{i.title}</a>{' '}
                {i.taskKey && <span className="badge">{i.taskKey}</span>}
                <div className="muted small">{i.author} - {timeAgo(i.occurredAt)}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
