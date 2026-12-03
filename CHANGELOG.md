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
