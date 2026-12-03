import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function Team() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () => api('/team').then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function changeRole(id, role) {
    setError('');
    try { await api(`/team/${id}/role`, { method: 'PATCH', body: { role } }); load(); }
    catch (err) { setError(err.message); }
  }

  if (!data) return <p className="empty">{error || 'Loading...'}</p>;
  return (
    <>
      <div className="page-head"><h1>Team</h1></div>
      {data.workspace.inviteCode && (
        <div className="card">
          <h2>Invite teammates</h2>
          <p>Share this code. They enter it on the register page to join <b>{data.workspace.name}</b>.</p>
          <p><span className="badge" style={{ fontSize: '1rem' }}>{data.workspace.inviteCode}</span></p>
        </div>
      )}
      {error && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
          <tbody>
            {data.members.map((m) => (
              <tr key={m._id}>
                <td>{m.name}</td>
                <td>{m.email}</td>
                <td>
                  {user.role === 'admin' && m._id !== user.id ? (
                    <select value={m.role} onChange={(e) => changeRole(m._id, e.target.value)}>
                      <option value="admin">admin</option><option value="manager">manager</option><option value="developer">developer</option>
                    </select>
                  ) : <span className="badge">{m.role}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
