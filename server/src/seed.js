// Fills the database with realistic demo data:  npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Workspace = require('./models/Workspace');
const Project = require('./models/Project');
const Task = require('./models/Task');
const Comment = require('./models/Comment');
const Activity = require('./models/Activity');
const GitActivity = require('./models/GitActivity');
const Report = require('./models/Report');
const { createTask, logActivity } = require('./services/taskService');
const { generateReport } = require('./services/report');

const daysAgo = (n) => new Date(Date.now() - n * 86400000);
const PASSWORD = 'password123';

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  // Remove the old demo workspace so the script can be run again and again
  const old = await User.findOne({ email: 'admin@demo.com' });
  if (old?.workspace) {
    const ws = old.workspace;
    for (const Model of [Task, Comment, Activity, GitActivity, Report, Project, User]) await Model.deleteMany({ workspace: ws });
    await Workspace.deleteOne({ _id: ws });
  }

  const admin = new User({ name: 'Nadia Rahman', email: 'admin@demo.com', password: PASSWORD, role: 'admin' });
  const workspace = await Workspace.create({ name: 'Demo Studio', owner: admin._id });
  admin.workspace = workspace._id;
  await admin.save();
  const [manager, dev1, dev2] = await User.create([
    { name: 'Imran Hossain', email: 'manager@demo.com', password: PASSWORD, role: 'manager', workspace: workspace._id },
    { name: 'Ali Hassan', email: 'dev1@demo.com', password: PASSWORD, role: 'developer', workspace: workspace._id },
    { name: 'Tania Akter', email: 'dev2@demo.com', password: PASSWORD, role: 'developer', workspace: workspace._id },
  ]);

  const mk = (data) => Project.create({ workspace: workspace._id, createdBy: manager._id, members: [dev1._id, dev2._id], ...data });
  const book = await mk({ name: 'Appointment Booking Platform', key: 'BOOK', githubRepo: 'demo-studio/booking-platform',
    description: 'Client project: customers register, book appointments, pay online and receive confirmation emails.' });
  const web = await mk({ name: 'Company Website Redesign', key: 'WEB', description: 'New responsive marketing website.' });

  // [project, title, options]  (created/done = days ago, due = days from now)
  const defs = [
    [book, 'Design database schemas', { priority: 'high', status: 'done', who: dev1, created: 9, done: 6 }],
    [book, 'Implement authentication API', { priority: 'high', status: 'done', who: dev1, created: 8, done: 5, ac: ['Passwords are hashed', 'Invalid token returns 401'] }],
    [book, 'Build appointment REST APIs', { priority: 'high', status: 'done', who: dev2, created: 8, done: 3 }],
    [book, 'Develop booking interface in React', { priority: 'high', status: 'in_progress', who: dev2, created: 7, due: 3 }],
    [book, 'Integrate payment gateway', { priority: 'medium', status: 'in_progress', who: dev1, created: 6, due: -1 }],
    [book, 'Implement email notifications', { priority: 'medium', status: 'todo', who: dev2, created: 5, due: 6 }],
    [book, 'Write integration tests', { priority: 'high', status: 'todo', who: dev1, created: 4, due: 8 }],
    [book, 'Double booking possible for the same slot', { type: 'bug', severity: 'critical', priority: 'high', status: 'in_progress', who: dev2, created: 3, due: 1 }],
    [book, 'Confirmation email shows the wrong timezone', { type: 'bug', severity: 'medium', status: 'todo', who: dev1, created: 2 }],
    [book, 'Login button unresponsive on iPad', { type: 'bug', severity: 'high', priority: 'high', status: 'done', who: dev2, created: 4, done: 1 }],
    [web, 'Audit current website content', { priority: 'low', status: 'done', who: dev1, created: 7, done: 4 }],
    [web, 'Design the new homepage', { priority: 'medium', status: 'in_progress', who: dev2, created: 5, due: 2 }],
    [web, 'Build responsive navigation', { priority: 'medium', status: 'todo', who: dev1, created: 3, due: 5 }],
    [web, 'Optimise image loading', { priority: 'low', status: 'todo', created: 2 }],
    [web, 'Contact form submits twice', { type: 'bug', severity: 'high', priority: 'high', status: 'todo', who: dev2, created: 1 }],
    [web, 'Set up analytics', { priority: 'low', status: 'todo', created: 1 }],
  ];

  const tasks = [];
  for (const [project, title, o] of defs) {
    const task = await createTask(manager, project, {
      title, type: o.type, severity: o.severity, priority: o.priority, status: o.status,
      assignee: o.who?._id, dueDate: o.due !== undefined ? daysAgo(-o.due) : undefined, acceptanceCriteria: o.ac,
    });
    // set believable dates (timestamps:false stops Mongoose from overwriting them)
    await Task.updateOne({ _id: task._id }, { createdAt: daysAgo(o.created), completedAt: o.done ? daysAgo(o.done) : null }, { timestamps: false });
    if (o.status === 'done') await logActivity(task, o.who, 'changed status from "in progress" to "done"');
    tasks.push(task);
  }

  const bySummary = (key) => tasks.find((t) => t.key === key);
  await Comment.create([
    { workspace: workspace._id, task: bySummary('BOOK-8')._id, author: dev2._id, text: 'Reproduced it. Two requests in the same second both pass the availability check.' },
    { workspace: workspace._id, task: bySummary('BOOK-8')._id, author: manager._id, text: 'Please add a unique index on slot + time so the database enforces it.' },
    { workspace: workspace._id, task: bySummary('BOOK-5')._id, author: dev1._id, text: 'Waiting for sandbox keys from the client.' },
  ]);

  const repo = 'https://github.com/demo-studio/booking-platform';
  const git = (type, id, title, author, branch, state, hoursAgo) => ({
    workspace: workspace._id, project: book._id, type, externalId: id, title, author, branch, state,
    taskKey: (title + ' ' + branch).match(/BOOK-\d+/)?.[0] || '',
    url: `${repo}/${type === 'commit' ? 'commit' : 'pull'}/${id.split(':')[1]}`, occurredAt: new Date(Date.now() - hoursAgo * 3600000),
  });
  await GitActivity.create([
    git('commit', 'commit:a1b2c3d', 'feat: implement login endpoint [BOOK-2]', 'Ali Hassan', 'feature/BOOK-2-auth', undefined, 120),
    git('commit', 'commit:b2c3d4e', 'feat: appointment schema and routes [BOOK-3]', 'Tania Akter', 'feature/BOOK-3-appointments', undefined, 80),
    git('pull_request', 'pr:10', '#10 Appointment REST APIs', 'tania-akter', 'feature/BOOK-3-appointments', 'merged', 72),
    git('commit', 'commit:c3d4e5f', 'fix: reject overlapping bookings [BOOK-8]', 'Tania Akter', 'fix/BOOK-8-double-booking', undefined, 20),
    git('pull_request', 'pr:12', '#12 Add booking form components', 'tania-akter', 'feature/BOOK-4-booking-ui', 'open', 10),
    git('pull_request', 'pr:11', '#11 Payment gateway integration', 'ali-hassan', 'feature/BOOK-5-payments', 'open', 6),
  ]);

  const { content, source } = await generateReport(book);
  await Report.create({ workspace: workspace._id, project: book._id, content, source, createdBy: manager._id });

  console.log('Demo data created.\n');
  console.log('Log in with (password for all: ' + PASSWORD + '):');
  console.log('  admin@demo.com    (admin)');
  console.log('  manager@demo.com  (manager)');
  console.log('  dev1@demo.com     (developer)');
  console.log('  dev2@demo.com     (developer)');
  await mongoose.disconnect();
}

run().catch((err) => { console.error(err); process.exit(1); });
