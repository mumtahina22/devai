// Weekly progress report built from REAL project data (tasks + GitHub activity).
const Task = require('../models/Task');
const GitActivity = require('../models/GitActivity');
const { askAI } = require('./ai');

async function buildStats(project) {
  const since = new Date(Date.now() - 7 * 86400000);
  const base = { project: project._id };
  const notDone = { ...base, status: { $ne: 'done' } };
  const pick = 'key title';

  const [todo, inProgress, done, completed, working, overdue, openBugs, code] = await Promise.all([
    Task.countDocuments({ ...base, status: 'todo' }),
    Task.countDocuments({ ...base, status: 'in_progress' }),
    Task.countDocuments({ ...base, status: 'done' }),
    Task.find({ ...base, status: 'done', completedAt: { $gte: since } }).select(pick).limit(15).lean(),
    Task.find({ ...base, status: 'in_progress' }).select(pick).limit(10).lean(),
    Task.find({ ...notDone, dueDate: { $lt: new Date() } }).select('key title dueDate').limit(10).lean(),
    Task.find({ ...notDone, type: 'bug' }).select('key title severity').limit(10).lean(),
    GitActivity.find({ project: project._id, occurredAt: { $gte: since } }).select('type title state taskKey').limit(30).lean(),
  ]);

  return {
    project: `${project.name} (${project.key})`,
    counts: { todo, inProgress, done },
    completedThisWeek: completed,
    inProgress: working,
    overdue,
    openBugs,
    commitsThisWeek: code.filter((c) => c.type === 'commit').length,
    pullRequestsMergedThisWeek: code.filter((c) => c.state === 'merged').length,
  };
}

const list = (items, fn) => (items.length ? items.map(fn).join('\n') : '- None');

// Used when there is no API key
function demoReport(s) {
  return `Summary
${s.project}: ${s.counts.done} done, ${s.counts.inProgress} in progress, ${s.counts.todo} to do. ${s.commitsThisWeek} commits and ${s.pullRequestsMergedThisWeek} merged pull requests this week.

Completed this week
${list(s.completedThisWeek, (t) => `- ${t.key} ${t.title}`)}

In progress
${list(s.inProgress, (t) => `- ${t.key} ${t.title}`)}

Risks
${list([...s.overdue.map((t) => ({ text: `${t.key} ${t.title} is overdue` })), ...s.openBugs.map((b) => ({ text: `${b.key} ${b.title} (${b.severity} bug)` }))], (r) => `- ${r.text}`)}`;
}

async function generateReport(project) {
  const stats = await buildStats(project);
  const prompt = `You help a software project manager. Write a short weekly progress report (under 200 words).
Use ONLY the data below. Do not invent anything.
Use these plain-text headings: Summary, Completed this week, In progress, Risks. No markdown symbols.

DATA:
${JSON.stringify(stats)}`;
  const answer = await askAI(prompt);
  return answer === null ? { content: demoReport(stats), source: 'demo' } : { content: answer.trim(), source: 'ai' };
}

module.exports = { generateReport };
