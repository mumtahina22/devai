import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { timeAgo } from '../utils';

export default function Reports() {
  const { user } = useAuth();
  const canManage = ['admin', 'manager'].includes(user.role);
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState('');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/projects?limit=50').then((d) => {
      setProjects(d.projects);
      if (d.projects[0]) setProjectId(d.projects[0]._id);
    });
  }, []);

  const load = () => api('/reports?projectId=' + projectId).then(setReports).catch((e) => setError(e.message));
  useEffect(() => { if (projectId) load(); }, [projectId]);

  async function generate() {
    setError(''); setLoading(true);
    try { await api('/reports', { method: 'POST', body: { projectId } }); await load(); }
    catch (err) { setError(err.message); }
    setLoading(false);
  }

  return (
    <>
      <div className="page-head"><div><h1>Progress reports</h1><p className="muted">A weekly summary written from your real tasks and GitHub activity.</p></div></div>
      <div className="toolbar">
        <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          {projects.map((p) => <option key={p._id} value={p._id}>{p.key} - {p.name}</option>)}
        </select>
        {canManage && <button className="btn primary" onClick={generate} disabled={loading || !projectId}>{loading ? 'Writing report...' : 'Generate report'}</button>}
      </div>
      {error && <p className="error">{error}</p>}
      {reports.length === 0 && <div className="card empty">No reports for this project yet.{canManage && ' Click "Generate report".'}</div>}
      {reports.map((r) => (
        <div className="card" key={r._id}>
          <div className="row between">
            <b>{timeAgo(r.createdAt)} by {r.createdBy?.name}</b>
            <span className="badge">{r.source === 'ai' ? 'Written by AI' : 'Demo mode'}</span>
          </div>
          <p style={{ whiteSpace: 'pre-wrap' }}>{r.content}</p>
        </div>
      ))}
    </>
  );
}
