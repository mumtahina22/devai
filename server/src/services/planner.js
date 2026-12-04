// Turns client requirements into a list of development tasks.
const { askAI, parseJson } = require('./ai');
const httpError = require('../utils/httpError');

const PRIORITIES = ['low', 'medium', 'high'];

// Never trust AI output. Check every field and keep only what we expect.
function validateTasks(raw) {
  if (!Array.isArray(raw)) throw httpError(502, 'The AI returned an unexpected answer. Try again.');
  const tasks = raw
    .filter((t) => t && typeof t.title === 'string' && t.title.trim())
    .slice(0, 15)
    .map((t) => ({
      title: t.title.trim().slice(0, 120),
      description: typeof t.description === 'string' ? t.description.slice(0, 1000) : '',
      acceptanceCriteria: Array.isArray(t.acceptanceCriteria)
        ? t.acceptanceCriteria.filter((c) => typeof c === 'string').slice(0, 6).map((c) => c.slice(0, 200))
        : [],
      priority: PRIORITIES.includes(t.priority) ? t.priority : 'medium',
      type: 'task',
    }));
  if (tasks.length === 0) throw httpError(502, 'The AI did not return any usable tasks. Try again.');
  return tasks;
}

const item = (title, description, acceptanceCriteria, priority = 'medium') => ({ title, description, acceptanceCriteria, priority, type: 'task' });

// Demo answer used when there is no API key, so the feature still works in a demo.
function demoPlan(requirements) {
  const text = requirements.toLowerCase();
  const tasks = [item('Design database schemas', 'Model the main entities and relationships in MongoDB.', ['Schemas have validation', 'Indexes exist for common queries'], 'high')];
  if (/login|register|account|user|auth/.test(text)) tasks.push(item('Implement authentication', 'Registration, login and protected routes with JWT.', ['Passwords are hashed', 'Unauthorised requests return 401'], 'high'));
  if (/book|appointment|schedule|calendar|reserv/.test(text)) tasks.push(item('Build booking REST APIs', 'Create, list, reschedule and cancel bookings.', ['No double booking for one slot', 'Validation on dates and times'], 'high'));
  if (/pay|checkout|billing|subscription|invoice/.test(text)) tasks.push(item('Integrate payment gateway', 'Take payments and record transactions.', ['Failed payments are handled', 'Receipts are stored'], 'medium'));
  if (/email|notification|confirm|remind/.test(text)) tasks.push(item('Send email notifications', 'Confirmation and reminder emails.', ['Emails are sent after key events', 'Failures are logged'], 'medium'));
  if (/admin|dashboard|report|analytics/.test(text)) tasks.push(item('Build admin dashboard', 'Overview with key numbers and tables.', ['Only admins can open it', 'Numbers match the database'], 'medium'));
  tasks.push(item('Develop the React interface', 'Pages, forms, loading and error states.', ['Works on phones and desktops', 'Forms show clear errors'], 'high'));
  tasks.push(item('Write integration tests', 'Cover the critical API flows.', ['Tests run in CI', 'Key happy and failure paths covered'], 'high'));
  return tasks;
}

async function planFromRequirements(requirements) {
  const prompt = `You are a senior software project manager.
Convert the client requirements below into 5 to 10 development tasks.
Reply with ONLY a JSON array. Each item must be:
{"title": string, "description": string, "acceptanceCriteria": [string, string], "priority": "low" | "medium" | "high", "type": "task"}

Client requirements:
"""${requirements}"""`;

  const answer = await askAI(prompt, { json: true });
  if (answer === null) return { tasks: validateTasks(demoPlan(requirements)), source: 'demo' };
  return { tasks: validateTasks(parseJson(answer)), source: 'ai' };
}

module.exports = { planFromRequirements, validateTasks };
