# Interview questions about DevAI

Read the code for each answer once so you can say it in your own words.

**Walk me through the architecture.**
React talks to an Express REST API with a JWT in the Authorization header. Express uses Mongoose models on MongoDB Atlas. Two outside systems: GitHub sends signed webhooks to the API, and the API calls an AI model through one service file.

**How does login work?**
The password is hashed with bcrypt before saving (`User.js`, pre-save hook). On login the server compares the hash and returns a JWT with the user id, valid for 7 days. The React app stores it and sends it with every request (`api.js`). The `protect` middleware verifies it and loads the user.

**Why is the same message used for wrong email and wrong password?**
So attackers cannot find out which emails are registered.

**How do you stop one company reading another company's data?**
Every query includes the user's workspace id. A project from another workspace simply is not found (404). `tests/isolation.test.js` checks it.

**What is the difference between authentication and authorization here?**
Authentication is "who are you" (`protect`). Authorization is "what may you do" (`allow('admin','manager')` and the field rules in the task PATCH route).

**How are task keys like BOOK-12 generated without duplicates?**
`findByIdAndUpdate` with `$inc` on the project's counter is atomic in MongoDB, so two simultaneous requests get different numbers. A unique index on project + number is a second safety net.

**How does the GitHub webhook stay secure?**
GitHub signs the raw body with a shared secret (HMAC-SHA256). We compute the same signature and compare with `timingSafeEqual`. That is why `app.js` keeps `req.rawBody`.

**What if GitHub sends the same event twice?**
Each event has an id (`commit:<sha>`, `pr:<number>`). A unique index plus an upsert makes the second delivery harmless.

**How do you use AI safely?**
Constrained prompt, JSON-only reply, parsing and field-by-field validation, size limits, a 25 second timeout, handling for rate limits, and human approval. The browser's approved list is validated again on the server.

**What would you improve with more time?**
Real-time updates with Socket.IO, email notifications, pagination on tasks, refresh tokens, and end-to-end browser tests.

**What was the hardest bug?**
Pick a real one you hit while building. Describe the symptom, how you found the cause, and the fix.

**What does the dashboard aggregation do?**
`Task.aggregate` groups tasks by status and priority, joins users with `$lookup` for workload, and groups by day with `$dateToString` for the 7-day chart (`routes/dashboard.js`).
