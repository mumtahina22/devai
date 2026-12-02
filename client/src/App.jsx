import { useEffect, useState } from 'react';
import { api } from './api';

export default function App() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/health').then(setHealth).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="auth">
      <div className="card narrow">
        <h1>DevAI</h1>
        <p className="muted">From client requirements to production-ready software.</p>
        {health && <p><span className="badge done">API {health.status}</span> <span className="badge">Database {health.database}</span></p>}
        {error && <p className="error">Cannot reach the API: {error}</p>}
        {!health && !error && <p className="muted">Checking the API...</p>}
      </div>
    </div>
  );
}
