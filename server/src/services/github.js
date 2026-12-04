const Project = require('../models/Project');
const GitActivity = require('../models/GitActivity');
const extractKeys = require('../utils/taskKeys');
const httpError = require('../utils/httpError');

// Save one event. Safe to call many times with the same event (upsert = update or insert).
async function saveActivity(project, data) {
  const { text, ...fields } = data;
  try {
    await GitActivity.findOneAndUpdate(
      { project: project._id, externalId: data.externalId },
      { $set: { ...fields, taskKey: extractKeys(text)[0] || '' }, $setOnInsert: { workspace: project.workspace } },
      { upsert: true }
    );
  } catch (err) {
    if (err.code !== 11000) throw err; // 11000 = two identical deliveries arrived at the same moment. Ignore.
  }
}

const projectsForRepo = (fullName) => Project.find({ githubRepo: String(fullName).toLowerCase() });

// Webhook: someone pushed commits
async function handlePush(payload) {
  const repo = payload.repository?.full_name;
  if (!repo) return;
  const branch = String(payload.ref || '').replace('refs/heads/', '');
  for (const project of await projectsForRepo(repo)) {
    for (const c of payload.commits || []) {
      await saveActivity(project, {
        type: 'commit',
        externalId: `commit:${c.id}`,
        title: c.message.split('\n')[0],
        author: c.author?.name || c.author?.username || '',
        url: c.url,
        branch,
        occurredAt: c.timestamp ? new Date(c.timestamp) : new Date(),
        text: `${c.message} ${branch}`,
      });
    }
  }
}

function pullRequestData(pr, state) {
  return {
    type: 'pull_request',
    externalId: `pr:${pr.number}`,
    title: `#${pr.number} ${pr.title}`,
    author: pr.user?.login || '',
    url: pr.html_url,
    branch: pr.head?.ref || '',
    state,
    occurredAt: new Date(pr.updated_at || Date.now()),
    text: `${pr.title} ${pr.head?.ref || ''} ${pr.body || ''}`,
  };
}

// Webhook: a pull request was opened, updated, closed or merged
async function handlePullRequest(payload) {
  const pr = payload.pull_request;
  const repo = payload.repository?.full_name;
  if (!pr || !repo) return;
  const state = pr.merged ? 'merged' : pr.state;
  for (const project of await projectsForRepo(repo)) await saveActivity(project, pullRequestData(pr, state));
}

// REST API: ask GitHub for recent activity (used by the Sync button)
async function githubGet(path) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'DevAI' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch('https://api.github.com' + path, { headers });
  if (res.status === 404) throw httpError(404, 'Repository not found. Is it private?');
  if (res.status === 403 || res.status === 429) throw httpError(429, 'GitHub rate limit reached. Try again later.');
  if (!res.ok) throw httpError(502, `GitHub returned an error (${res.status}).`);
  return res.json();
}

async function syncRepo(project) {
  if (!project.githubRepo) throw httpError(400, 'Connect a repository first');
  const [commits, pulls] = await Promise.all([
    githubGet(`/repos/${project.githubRepo}/commits?per_page=30`),
    githubGet(`/repos/${project.githubRepo}/pulls?state=all&per_page=30`),
  ]);
  for (const c of commits) {
    await saveActivity(project, {
      type: 'commit',
      externalId: `commit:${c.sha}`,
      title: c.commit.message.split('\n')[0],
      author: c.commit.author?.name || '',
      url: c.html_url,
      occurredAt: new Date(c.commit.author?.date || Date.now()),
      text: c.commit.message,
    });
  }
  for (const pr of pulls) await saveActivity(project, pullRequestData(pr, pr.merged_at ? 'merged' : pr.state));
  return { commits: commits.length, pullRequests: pulls.length };
}

module.exports = { handlePush, handlePullRequest, syncRepo };
