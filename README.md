# DevAI

**From client requirements to production-ready software.**
DevAI is a full-stack MERN workspace for small software teams: plan projects, track tasks and bugs on a Kanban board, link every commit and pull request to the task it belongs to, and let AI turn client requirements into tasks and write the weekly report.

- Live demo: _add your link here_
- API documentation: `/api/docs` (Swagger UI)
- Demo video: _add your link here_

> Screenshots: add 3 images to `docs/` (dashboard, Kanban board, task with code activity) and show them here.

## What it does

| Area | Features |
|---|---|
| Accounts | Register, login, JWT, roles (admin, manager, developer), workspaces with invite codes |
| Projects | CRUD, search, filter, pagination, strict workspace isolation |
| Tasks and bugs | Numbered keys (BOOK-12), priority, severity, assignee, due date, comments, activity log |
| Kanban | Drag and drop between To do, In progress and Done |
| Dashboard | Completion rate, overdue, open bugs, developer workload, 7-day chart (MongoDB aggregation) |
| AI planner | Requirements in, tasks and acceptance criteria out. A manager reviews before anything is saved |
| GitHub | REST sync and signed webhooks. `BOOK-12` in a commit, branch or PR links it to the task |
| AI report | Weekly progress report written from real task and GitHub data |

## How the pieces fit

```mermaid
flowchart LR
  B[React app] -->|REST + JWT| A[Express API]
  A --> M[(MongoDB Atlas)]
  A -->|prompt| AI[Gemini API]
  G[GitHub] -->|signed webhook| A
  A -->|REST sync| G
```

## Tech stack

React 18 + Vite, React Router, Express 5, Node 20, MongoDB + Mongoose, JWT + bcrypt, Helmet, express-rate-limit,
Swagger UI, node:test + Supertest, GitHub Actions.

## Run it locally

You need Node.js 20+ and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
# 1. API
cd server
cp .env.example .env     # fill in MONGO_URI and JWT_SECRET
npm install
npm run seed             # optional: realistic demo data
npm run dev              # http://localhost:5000/api/health

# 2. React app (new terminal)
cd client
npm install
npm run dev              # http://localhost:5173
```

Demo accounts after `npm run seed` (password `password123`):
`admin@demo.com`, `manager@demo.com`, `dev1@demo.com`, `dev2@demo.com`.

### Environment variables (server)

| Name | Required | Purpose |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Long random string used to sign tokens |
| `CLIENT_URL` | in production | Your deployed React URL (CORS) |
| `GEMINI_API_KEY` | no | Real AI. Without it the AI features run in demo mode |
| `GITHUB_WEBHOOK_SECRET` | for webhooks | Must match the secret set on GitHub |
| `GITHUB_TOKEN` | no | Lets Sync read private repos and raises rate limits |

## GitHub integration

1. Open a project's **GitHub activity** page, enter `owner/repo`, press **Save repository**, then **Sync** to pull recent history.
2. For live updates, create a webhook on GitHub: payload URL `https://<your-api>/api/github/webhook`, content type `application/json`, the same secret as `GITHUB_WEBHOOK_SECRET`, events **Pushes** and **Pull requests**.
3. Name branches and commits with the task key: `feature/BOOK-12-login`, `feat: add login [BOOK-12]`.

GitHub cannot reach `localhost`. For local testing use a tunnel such as ngrok.

## Tests

```bash
cd server && npm test
```

Covers authentication, role rules, workspace isolation, task numbering and permissions, and webhook signature checks and de-duplication. Tests use an in-memory MongoDB. The first run downloads a MongoDB binary. CI runs the tests and the client build on every push (`.github/workflows/ci.yml`).

## Deploy

1. **Database**: MongoDB Atlas free cluster. Allow access from anywhere (0.0.0.0/0) for the demo.
2. **API on Render**: New Web Service, root directory `server`, build `npm install`, start `npm start`. Add the environment variables above.
3. **React on Vercel**: root directory `client`, framework Vite, set `VITE_API_URL` to your Render URL. Then set `CLIENT_URL` on Render to your Vercel URL.
4. Run `npm run seed` once with the production `MONGO_URI` to load demo data.

## Engineering decisions

- **Workspace isolation**: every query includes `workspace: req.user.workspace`. Another company's ids return 404, not 403, so ids cannot be probed. Tests prove it.
- **Authorization on the server**: `allow('admin', 'manager')` middleware and field-level rules (developers may only change the status of their own tasks). The UI hides buttons, but the API is the real gate.
- **Task numbers**: atomic `$inc` on the project counter, so concurrent requests never share a key.
- **Webhooks**: HMAC-SHA256 over the raw body, timing-safe comparison, idempotent upserts with a unique index.
- **AI is never trusted**: output is parsed, validated field by field, size-limited, shown to a human, and validated again on approve. All AI code is in one file so the provider is replaceable.
- **Errors**: one central handler returns consistent JSON. No stack traces in production.

## Project structure

```
server/src/   app.js  server.js  seed.js
              routes/ (auto-loaded)  models/  middleware/  services/  utils/  docs/openapi.js
server/tests/ auth, isolation, tasks, webhook
client/src/   api.js  AuthContext.jsx  nav.js  pages/  components/
docs/         DEMO_AND_SUBMISSION.md  INTERVIEW_QA.md
```

## Version history

See [CHANGELOG.md](CHANGELOG.md). Built in versions v0.1 to v2.0, each one working and deployable.
