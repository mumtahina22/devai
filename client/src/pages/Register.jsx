import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('create'); // create a workspace, or join one
  const [form, setForm] = useState({ name: '', email: '', password: '', workspaceName: '', inviteCode: '' });
  const [error, setError] = useState('');

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    const { name, email, password, workspaceName, inviteCode } = form;
    const body = mode === 'create' ? { name, email, password, workspaceName } : { name, email, password, inviteCode };
    try {
      await register(body);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth">
      <form className="card narrow" onSubmit={submit}>
        <h1>Create your account</h1>
        <label>Name</label>
        <input name="name" value={form.name} onChange={change} required />
        <label>Email</label>
        <input name="email" type="email" value={form.email} onChange={change} required />
        <label>Password</label>
        <input name="password" type="password" minLength={6} value={form.password} onChange={change} required />

        <label>I want to</label>
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="create">Create a new workspace</option>
          <option value="join">Join a workspace with an invite code</option>
        </select>
        {mode === 'create' ? (
          <>
            <label>Workspace name</label>
            <input name="workspaceName" value={form.workspaceName} onChange={change} required />
          </>
        ) : (
          <>
            <label>Invite code</label>
            <input name="inviteCode" value={form.inviteCode} onChange={change} required />
          </>
        )}

        {error && <p className="error">{error}</p>}
        <p><button className="btn primary" type="submit">Create account</button></p>
        <p className="muted small">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
