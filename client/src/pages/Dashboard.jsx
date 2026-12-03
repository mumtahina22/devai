import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

// A horizontal bar made with plain CSS
function Bars({ data, total }) {
  return Object.entries(data).map(([name, value]) => (
    <div className="bar-row" key={name}>
      <span>{name.replace('_', ' ')}</span>
      <div className="bar"><i style={{ width: total ? `${(value / total) * 100}%` : 0 }} /></div>
      <b>{value}</b>
    </div>
  ));
}

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/dashboard').then(setD).catch((e) => setError(e.message)); }, []);

  if (!d) return <p className="empty">{error || 'Loading...'}</p>;
  const t = d.totals;
  const maxDay = Math.max(1, ...d.week.flatMap((w) => [w.created, w.completed]));
  const maxLoad = Math.max(1, ...d.workload.map((w) => w.open));

  return (
    <>
      <div className="page-head">
        <div><h1>Welcome, {user.name}</h1><p className="muted">{user.workspace?.name} overview</p></div>
      </div>

      <div className="stats">
        <div className="stat"><b>{t.projects}</b><span>Active projects</span></div>
        <div className="stat"><b>{t.open}</b><span>Open tasks</span></div>
        <div className="stat"><b>{t.completionRate}%</b><span>Completion rate</span></div>
        <div className="stat"><b className={t.overdue ? 'error' : ''}>{t.overdue}</b><span>Overdue</span></div>
        <div className="stat"><b>{t.openBugs}</b><span>Open bugs</span></div>
      </div>

      <div className="two-col">
        <div className="card">
          <h2>Tasks by status</h2>
          <Bars data={d.byStatus} total={t.tasks} />
        </div>
        <div className="card">
          <h2>Open tasks by priority</h2>
          <Bars data={d.byPriority} total={t.open} />
        </div>
        <div className="card">
          <h2>Developer workload</h2>
          {d.workload.length === 0 && <p className="muted">No open tasks are assigned yet.</p>}
          {d.workload.map((w) => (
            <div className="bar-row" key={w.name}>
              <span>{w.name}</span><div className="bar"><i style={{ width: `${(w.open / maxLoad) * 100}%` }} /></div><b>{w.open}</b>
            </div>
          ))}
        </div>
        <div className="card">
          <h2>Last 7 days</h2>
          <p className="muted small">Teal = tasks completed, grey = tasks created</p>
          <div className="week">
            {d.week.map((w) => (
              <div key={w.date}>
                <div className="cols">
                  <i style={{ height: `${(w.completed / maxDay) * 100}%` }} title={`${w.completed} completed`} />
                  <i className="c" style={{ height: `${(w.created / maxDay) * 100}%` }} title={`${w.created} created`} />
                </div>
                {w.date.slice(5)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
