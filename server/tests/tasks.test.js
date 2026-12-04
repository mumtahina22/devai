const { test, before, after } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const h = require('./helpers');

let api, admin, dev, other, project, mine, notMine;
before(async () => {
  await h.start();
  api = request(h.app());
  admin = await h.register(api, { name: 'Admin', email: 'admin@test.com', password: 'secret123', workspaceName: 'Tasks Inc' });
  const code = (await api.get('/api/team').set(h.auth(admin))).body.workspace.inviteCode;
  dev = await h.register(api, { name: 'Dev', email: 'dev@test.com', password: 'secret123', inviteCode: code });
  other = await h.register(api, { name: 'Other', email: 'other@test.com', password: 'secret123', inviteCode: code });
  project = (await api.post('/api/projects').set(h.auth(admin)).send({ name: 'Booking', key: 'BOOK' })).body;
  mine = (await api.post('/api/tasks').set(h.auth(admin)).send({ projectId: project._id, title: 'First', assignee: dev.user.id })).body;
  notMine = (await api.post('/api/tasks').set(h.auth(admin)).send({ projectId: project._id, title: 'Second', assignee: other.user.id })).body;
});
after(h.stop);

test('tasks get keys BOOK-1, BOOK-2 in order', () => {
  assert.equal(mine.key, 'BOOK-1');
  assert.equal(notMine.key, 'BOOK-2');
});

test('a developer can change the status of their own task, and it is logged', async () => {
  const res = await api.patch(`/api/tasks/${mine._id}`).set(h.auth(dev)).send({ status: 'done' });
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'done');
  assert.ok(res.body.completedAt);
  const log = await api.get(`/api/tasks/${mine._id}/activity`).set(h.auth(dev));
  assert.ok(log.body.some((a) => a.text.includes('status')));
});

test('a developer cannot change other fields, or someone else task', async () => {
  const priority = await api.patch(`/api/tasks/${mine._id}`).set(h.auth(dev)).send({ priority: 'high' });
  assert.equal(priority.body.priority, 'medium'); // ignored
  const forbidden = await api.patch(`/api/tasks/${notMine._id}`).set(h.auth(dev)).send({ status: 'done' });
  assert.equal(forbidden.status, 403);
});

test('an invalid status is rejected', async () => {
  const res = await api.patch(`/api/tasks/${mine._id}`).set(h.auth(admin)).send({ status: 'finished' });
  assert.equal(res.status, 400);
});

test('dashboard counts tasks from the database', async () => {
  const res = await api.get('/api/dashboard').set(h.auth(admin));
  assert.equal(res.body.totals.tasks, 2);
  assert.equal(res.body.totals.done, 1);
});
