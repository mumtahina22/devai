# Changelog

## v0.1 Foundation
- Express API with Helmet, CORS, JSON parsing and one central error handler
- MongoDB Atlas connection with Mongoose
- `GET /api/health` reports API and database status
- React + Vite app that calls the health endpoint
- Routes are auto-loaded from `server/src/routes`

## v0.2 Accounts
- Register and login with bcrypt-hashed passwords and JWT (7 day tokens)
- `protect` middleware (must be logged in) and `allow(...roles)` middleware (role check)
- Roles: admin, manager, developer. `GET /api/admin/ping` is admin-only (example)
- React: login and register pages, AuthContext, protected routes, sidebar layout
- Needs `JWT_SECRET` in `server/.env`

## v0.3 Workspaces and Projects
- Workspaces: register creates a workspace (you are admin) or joins one with an invite code (developer)
- Project CRUD with search, status filter and pagination
- Workspace isolation: every query filters by `req.user.workspace`
- Team page with invite code and admin-only role changes
- Only admins/managers can create or edit projects; only admins can delete

## v0.4 Tasks and Bugs
- Tasks and bugs in one model (`type`), numbered per project: DEV-1, DEV-2 (atomic `$inc` counter)
- Priority, severity, status, assignee, due date, acceptance criteria
- Permissions: managers/admins edit everything, developers only change the status of their own tasks
- Comments and an automatic activity log for every change
- Filters on the list (`/api/tasks?projectId=&status=&type=&assignee=me`)
- React: project task list + create form, task detail page, My tasks page

## v1.0 Core Release
- Drag-and-drop Kanban board (native HTML5 drag events) with optimistic updates
- Dashboard: aggregation pipelines for status, priority, developer workload and a 7-day chart
- Issue tracker page with severity and status filters
- Responsive layout (sidebar collapses on phones)
- This is the first version you could submit on its own

## v1.1 AI Planner
- Paste client requirements, get tasks with descriptions, priorities and acceptance criteria
- Nothing is saved until a manager reviews, edits and approves
- AI output is validated on the server (never trusted), twice: when generated and when approved
- Handles missing key (demo mode), rate limits (429), errors (502) and a 25 second timeout
- All AI code is in `services/ai.js`. Add `GEMINI_API_KEY` to `server/.env` to use real AI

## v1.2 GitHub Integration
- Connect a project to a repository (`owner/name`)
- REST API: "Sync" reads recent commits and pull requests from GitHub
- Webhooks: GitHub pushes events to `POST /api/github/webhook`; the HMAC-SHA256 signature is verified with a timing-safe compare
- Duplicate deliveries are harmless (unique index + upsert)
- Task-to-code traceability: `DEV-24` in a commit message, PR title or branch name links it to that task
- New "Code activity" card on every task, and a GitHub activity page

## v1.3 AI Progress Report
- One click writes a weekly report for a project from real data: task counts, completed work, overdue items, open bugs, commits and merged PRs
- The AI is told to use only the supplied data; with no API key a template report is produced
- Reports are stored and listed per project

## v2.0 Submission Release
- Automated tests (auth, roles, workspace isolation, task rules, webhook security) with `node --test` and an in-memory MongoDB
- GitHub Actions CI: server tests and client build on every push
- Swagger UI at `/api/docs`
- Rate limiting on login and register
- `npm run seed` creates a realistic demo workspace with 4 users, 2 projects, 16 tasks, comments, GitHub activity and a report
- Full portfolio README, demo script, submission checklist, application message and interview Q&A in `docs/`
