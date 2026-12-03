import { useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from './Badge';
import { STATUSES, fmtDate, isOverdue } from '../utils';
import './kanban.css';

// Drag and drop uses the browser's built-in HTML5 events. No library needed.
export default function Kanban({ tasks, onMove }) {
  const [overColumn, setOverColumn] = useState(null);

  function drop(e, status) {
    e.preventDefault();
    setOverColumn(null);
    const task = tasks.find((t) => t._id === e.dataTransfer.getData('text/plain'));
    if (task && task.status !== status) onMove(task, status);
  }

  return (
    <div className="board">
      {STATUSES.map((col) => {
        const items = tasks.filter((t) => t.status === col.value);
        return (
          <div
            key={col.value}
            className={'column' + (overColumn === col.value ? ' over' : '')}
            onDragOver={(e) => { e.preventDefault(); setOverColumn(col.value); }}
            onDragLeave={() => setOverColumn(null)}
            onDrop={(e) => drop(e, col.value)}
          >
            <h3>{col.label} <span className="muted">{items.length}</span></h3>
            {items.map((t) => (
              <div key={t._id} className="kcard" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', t._id)}>
                <div className="row between"><Link to={`/tasks/${t._id}`}>{t.key}</Link><Badge value={t.priority} /></div>
                <div>{t.title}</div>
                <div className="muted small">
                  {t.assignee?.name || 'Unassigned'}
                  {t.dueDate && <span className={isOverdue(t) ? 'error' : ''}> - due {fmtDate(t.dueDate)}</span>}
                </div>
              </div>
            ))}
            {items.length === 0 && <p className="muted small">Drop tasks here</p>}
          </div>
        );
      })}
    </div>
  );
}
