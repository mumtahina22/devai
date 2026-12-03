import { useAuth } from '../AuthContext';

export default function Home() {
  const { user } = useAuth();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Welcome, {user.name}</h1>
          <p className="muted">{user.workspace ? `${user.workspace.name} workspace` : 'Your account is ready.'}</p>
        </div>
      </div>
      <div className="card">
        <h2>Your account</h2>
        <p>Email: {user.email}</p>
        <p>Role: <span className="badge">{user.role}</span></p>
      </div>
    </>
  );
}
