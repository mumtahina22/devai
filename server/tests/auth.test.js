const { test, before, after } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const h = require('./helpers');

let api;
before(async () => { await h.start(); api = request(h.app()); });
after(h.stop);

const sara = { name: 'Sara', email: 'sara@test.com', password: 'secret123', workspaceName: 'Acme' };

test('register creates a workspace and an admin', async () => {
  const res = await api.post('/api/auth/register').send(sara);
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.role, 'admin');
  assert.equal(res.body.user.workspace.name, 'Acme');
});

test('registering the same email twice is rejected', async () => {
  const res = await api.post('/api/auth/register').send(sara);
  assert.equal(res.status, 409);
});

test('register validates its input', async () => {
  const res = await api.post('/api/auth/register').send({ email: 'x@test.com' });
  assert.equal(res.status, 400);
});

test('login works, and a wrong password gives 401', async () => {
  const ok = await api.post('/api/auth/login').send({ email: sara.email, password: sara.password });
  assert.equal(ok.status, 200);
  const bad = await api.post('/api/auth/login').send({ email: sara.email, password: 'wrong-password' });
  assert.equal(bad.status, 401);
});

test('protected routes need a valid token', async () => {
  assert.equal((await api.get('/api/auth/me')).status, 401);
  assert.equal((await api.get('/api/auth/me').set('Authorization', 'Bearer nonsense')).status, 401);
});

test('an invite code makes a developer, and roles are enforced', async () => {
  const admin = await h.register(api, { name: 'Boss', email: 'boss@test.com', password: 'secret123', workspaceName: 'Roles Inc' });
  const team = await api.get('/api/team').set(h.auth(admin));
  const dev = await h.register(api, { name: 'Dev', email: 'dev@test.com', password: 'secret123', inviteCode: team.body.workspace.inviteCode });
  assert.equal(dev.user.role, 'developer');

  const create = await api.post('/api/projects').set(h.auth(dev)).send({ name: 'Nope', key: 'NOPE' });
  assert.equal(create.status, 403);
  assert.equal((await api.get('/api/admin/ping').set(h.auth(dev))).status, 403);
  assert.equal((await api.get('/api/admin/ping').set(h.auth(admin))).status, 200);
});
