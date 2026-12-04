const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const request = require('supertest');
const h = require('./helpers');

let api, admin, project;
before(async () => {
  await h.start();
  api = request(h.app());
  admin = await h.register(api, { name: 'Admin', email: 'admin@test.com', password: 'secret123', workspaceName: 'Hooks Inc' });
  project = (await api.post('/api/projects').set(h.auth(admin)).send({ name: 'Booking', key: 'BOOK' })).body;
  await api.patch(`/api/projects/${project._id}`).set(h.auth(admin)).send({ githubRepo: 'Acme/Booking' });
  await api.post('/api/tasks').set(h.auth(admin)).send({ projectId: project._id, title: 'Login API' }); // BOOK-1
});
after(h.stop);

const payload = JSON.stringify({
  ref: 'refs/heads/feature/BOOK-001-login',
  repository: { full_name: 'acme/booking' },
  commits: [{ id: 'abc123', message: 'feat: login endpoint [BOOK-001]', url: 'https://github.com/acme/booking/commit/abc123', author: { name: 'Ali' }, timestamp: new Date().toISOString() }],
});
const sign = (body) => 'sha256=' + crypto.createHmac('sha256', process.env.GITHUB_WEBHOOK_SECRET).update(body).digest('hex');
const send = (body, signature) =>
  api.post('/api/github/webhook').set('Content-Type', 'application/json').set('X-GitHub-Event', 'push').set('X-Hub-Signature-256', signature).send(body);

test('a request with a bad signature is rejected', async () => {
  assert.equal((await send(payload, 'sha256=' + '0'.repeat(64))).status, 401);
});

test('a valid push links the commit to the task BOOK-1', async () => {
  assert.equal((await send(payload, sign(payload))).status, 200);
  const res = await api.get(`/api/github/activity?projectId=${project._id}&taskKey=BOOK-1`).set(h.auth(admin));
  assert.equal(res.body.items.length, 1);
  assert.equal(res.body.items[0].title, 'feat: login endpoint [BOOK-001]');
});

test('delivering the same event twice does not create a duplicate', async () => {
  await send(payload, sign(payload));
  const res = await api.get(`/api/github/activity?projectId=${project._id}`).set(h.auth(admin));
  assert.equal(res.body.items.length, 1);
});
