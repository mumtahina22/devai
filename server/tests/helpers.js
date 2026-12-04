const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'test-secret';
process.env.GITHUB_WEBHOOK_SECRET = 'test-webhook-secret';

let mongod;

// Tests run against a throw-away in-memory MongoDB, never your real database.
exports.start = async () => {
  mongod = await MongoMemoryServer.create({
  instance: { launchTimeout: 60000 }
});
  await mongoose.connect(mongod.getUri());
  require('../src/app'); // loads every model, so init() below builds all indexes
  await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // build unique indexes first
};
exports.stop = async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
};

exports.app = () => require('../src/app');

// Registers a user and returns { token, user }
exports.register = async (api, body) => (await api.post('/api/auth/register').send(body)).body;
exports.auth = (res) => ({ Authorization: `Bearer ${res.token}` });
