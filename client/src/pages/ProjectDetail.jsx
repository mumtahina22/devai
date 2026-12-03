import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [error, setError] = useState('');
  const canManage = ['admin', 'manager'].includes(user.role);

  useEffect(() => { api('/projects/' + id).then(setProject).catch((e) => setError(e.message)); }, [id]);

  async function setStatus(status) {
    setProject(await api('/projects/' + id, { method: 'PATCH', body: { status } }));
  }
  async function remove() {
    if (!confirm('Delete this project?')) return;
    await api('/projects/' + id, { method: 'DELETE' });
    navigate('/projects');
  }

  if (error) return <p className="error">{error}</p>;
  if (!project) return <p className="empty">Loading...</p>;

  return (
    <>
      <div className="page-head">
        <div><h1>{project.name}</h1><p className="muted">Key: {project.key}</p></div>
        <div className="row">
          {canManage && (
            <select value={project.status} onChange={(e) => setStatus(e.target.value)}>
              <option value="active">Active</option><option value="completed">Completed</option><option value="archived">Archived</option>
            </select>
          )}
          {user.role === 'admin' && <button className="btn danger" onClick={remove}>Delete</button>}
        </div>
      </div>
      <div className="card">
        <h2>About</h2>
        <p>{project.description || 'No description yet.'}</p>
      </div>
    </>
  );
}
