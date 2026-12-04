import { useEffect, useState } from 'react';
import { api } from '../api';
import { timeAgo } from '../utils';

// Commits and pull requests that mention this task's key (e.g. DEV-24)
export default function GitTimeline({ projectId, taskKey }) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    api(`/github/activity?projectId=${projectId}&taskKey=${taskKey}`).then((d) => setItems(d.items)).catch(() => {});
  }, [projectId, taskKey]);

  return (
    <div className="card">
      <h2>Code activity</h2>
      {items.length === 0 ? (
        <p className="muted">No commits or pull requests mention {taskKey} yet. Put the key in a commit message or branch name, for example <code>feat: add login [{taskKey}]</code>.</p>
      ) : (
        <ul className="list">
          {items.map((i) => (
            <li key={i._id}>
              <span className={`badge ${i.state || ''}`}>{i.type === 'commit' ? 'commit' : `PR ${i.state}`}</span>{' '}
              <a href={i.url} target="_blank" rel="noreferrer">{i.title}</a>
              <div className="muted small">{i.author} - {timeAgo(i.occurredAt)}{i.branch && ` - ${i.branch}`}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
