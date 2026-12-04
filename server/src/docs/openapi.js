// API documentation shown at /api/docs. One line per endpoint:
// [method, path, tag, summary, needsLogin, exampleBody]
const endpoints = [
  ['get', '/health', 'System', 'API and database status', false],
  ['post', '/auth/register', 'Auth', 'Create an account (new workspace, or join with inviteCode)', false, { name: 'Sara', email: 'sara@example.com', password: 'secret123', workspaceName: 'Studio' }],
  ['post', '/auth/login', 'Auth', 'Log in and receive a JWT', false, { email: 'admin@demo.com', password: 'password123' }],
  ['get', '/auth/me', 'Auth', 'Current user', true],
  ['get', '/team', 'Team', 'Workspace members and invite code', true],
  ['patch', '/team/{id}/role', 'Team', 'Change a member role (admin)', true, { role: 'manager' }],
  ['get', '/projects', 'Projects', 'List projects. Query: q, status, page, limit', true],
  ['post', '/projects', 'Projects', 'Create a project (admin, manager)', true, { name: 'Booking Platform', key: 'BOOK', description: 'Client project' }],
  ['get', '/projects/{id}', 'Projects', 'Get one project', true],
  ['patch', '/projects/{id}', 'Projects', 'Update a project (admin, manager)', true, { status: 'completed', githubRepo: 'owner/repo' }],
  ['delete', '/projects/{id}', 'Projects', 'Delete a project and its tasks (admin)', true],
  ['get', '/tasks', 'Tasks', 'List tasks. Query: projectId, assignee=me, type, status, priority, severity, q', true],
  ['post', '/tasks', 'Tasks', 'Create a task or bug', true, { projectId: '<project id>', title: 'Implement login API', type: 'task', priority: 'high' }],
  ['get', '/tasks/{id}', 'Tasks', 'Get one task', true],
  ['patch', '/tasks/{id}', 'Tasks', 'Update a task (developers: status of own tasks only)', true, { status: 'in_progress' }],
  ['delete', '/tasks/{id}', 'Tasks', 'Delete a task (admin, manager)', true],
  ['get', '/tasks/{id}/comments', 'Tasks', 'List comments', true],
  ['post', '/tasks/{id}/comments', 'Tasks', 'Add a comment', true, { text: 'Started working on this' }],
  ['get', '/tasks/{id}/activity', 'Tasks', 'Activity log of a task', true],
  ['get', '/dashboard', 'Dashboard', 'Workspace statistics (aggregations)', true],
  ['post', '/ai/plan', 'AI', 'Generate tasks from requirements (admin, manager)', true, { projectId: '<project id>', requirements: 'Online appointment booking with payments and emails' }],
  ['post', '/ai/plan/approve', 'AI', 'Save the approved tasks (admin, manager)', true, { projectId: '<project id>', tasks: [{ title: 'Design schemas', priority: 'high' }] }],
  ['post', '/github/webhook', 'GitHub', 'Receive GitHub events. Needs X-Hub-Signature-256', false],
  ['get', '/github/activity', 'GitHub', 'Commits and pull requests. Query: projectId, taskKey', true],
  ['post', '/github/sync/{projectId}', 'GitHub', 'Read recent activity from the GitHub API (admin, manager)', true],
  ['get', '/reports', 'Reports', 'List reports. Query: projectId', true],
  ['post', '/reports', 'Reports', 'Generate a weekly progress report (admin, manager)', true, { projectId: '<project id>' }],
];

const paths = {};
for (const [method, path, tag, summary, needsLogin, example] of endpoints) {
  const params = [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } }));
  paths[path] = paths[path] || {};
  paths[path][method] = {
    tags: [tag],
    summary,
    ...(params.length ? { parameters: params } : {}),
    ...(needsLogin ? { security: [{ bearerAuth: [] }] } : {}),
    ...(example ? { requestBody: { content: { 'application/json': { schema: { type: 'object', example } } } } } : {}),
    responses: { 200: { description: 'Success' }, 400: { description: 'Validation error' }, 401: { description: 'Not logged in' }, 403: { description: 'Not allowed' }, 404: { description: 'Not found' } },
  };
}

module.exports = {
  openapi: '3.0.3',
  info: { title: 'DevAI API', version: '2.0.0', description: 'Log in with POST /auth/login, then click Authorize and paste the token.' },
  servers: [{ url: '/api' }],
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths,
};
