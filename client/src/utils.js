export const STATUSES = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];
export const PRIORITIES = ['low', 'medium', 'high'];
export const SEVERITIES = ['low', 'medium', 'high', 'critical'];

export const label = (value) => STATUSES.find((s) => s.value === value)?.label || value;
export const fmtDate = (date) => (date ? new Date(date).toLocaleDateString() : '-');
export const timeAgo = (date) => new Date(date).toLocaleString();
export const isOverdue = (task) => task.dueDate && task.status !== 'done' && new Date(task.dueDate) < new Date();
