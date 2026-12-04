const { test, before, after } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const h = require('./helpers');

let api, a, b, project, task;
before(async () => {
  await h.start();
  api = request(h.app());
  a = await h.register(api, { name: 'A', email: 'a@test.com', password: 'secret123', workspaceName: 'Company A' });
  b = await h.register(api, { name: 'B', email: 'b@test.com', password: 'secret123', workspaceName: 'Company B' });
  project = (await api.post('/api/projects').set(h.auth(a)).send({ name: 'Secret project', key: 'SEC' })).body;
  task = (await api.post('/api/tasks').set(h.auth(a)).send({ projectId: project._id, title: 'Secret task' })).body;
});
after(h.stop);

test('company B cannot read company A project', async () => {
  assert.equal((await api.get(`/api/projects/${project._id}`).set(h.auth(b))).status, 404);
  const list = await api.get('/api/projects').set(h.auth(b));
  assert.equal(list.body.total, 0);
});

test('company B cannot read, change or comment on company A tasks', async () => {
  assert.equal((await api.get(`/api/tasks/${task._id}`).set(h.auth(b))).status, 404);
  assert.equal((await api.patch(`/api/tasks/${task._id}`).set(h.auth(b)).send({ status: 'done' })).status, 404);
  assert.equal((await api.post(`/api/tasks/${task._id}/comments`).set(h.auth(b)).send({ text: 'hi' })).status, 404);
  const list = await api.get('/api/tasks').set(h.auth(b));
  assert.equal(list.body.tasks.length, 0);
});

test('company B cannot create tasks inside company A project', async () => {
  const res = await api.post('/api/tasks').set(h.auth(b)).send({ projectId: project._id, title: 'Intruder' });
  assert.equal(res.status, 404);
});
