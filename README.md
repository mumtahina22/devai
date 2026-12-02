# DevAI

AI-powered software development management platform (MERN).
Plan projects, track tasks and bugs, connect GitHub, and let AI write the plan and the weekly report.

## Run it locally

You need Node.js 20+ and a free MongoDB Atlas database.

```bash
# Terminal 1 - API
cd server
cp .env.example .env      # then fill in MONGO_URI (and JWT_SECRET from v0.2 on)
npm install
npm run dev               # http://localhost:5000/api/health

# Terminal 2 - React app
cd client
npm install
npm run dev               # http://localhost:5173
```

See `CHANGELOG.md` for what each version adds.

## How the code is organised

```
server/src/
  app.js          Express setup (middleware + auto-loads routes/)
  server.js       connects MongoDB and starts listening
  routes/         one file per resource (auth.js -> /api/auth)
  models/         Mongoose schemas
  middleware/     auth + error handling
client/src/
  api.js          fetch wrapper
  pages/          one file per screen
  components/     reusable pieces
```
