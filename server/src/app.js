const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const openapi = require('./docs/openapi');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.set('trust proxy', 1); // we run behind a proxy on Render, so use the real client IP
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
// Keep the raw request body. We need it later to verify GitHub webhook signatures.
app.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));
app.use((req, res, next) => { req.body = req.body || {}; next(); }); // Express 5 leaves body undefined when empty

// Slow down password guessing: max 100 login/register calls per 15 minutes per IP
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, message: { message: 'Too many attempts. Try again later.' } }));

// Interactive API documentation at /api/docs
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'DevAI',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    time: new Date(),
  });
});

// Auto-load every file in /routes. File name = URL: routes/auth.js -> /api/auth
const routesDir = path.join(__dirname, 'routes');
fs.readdirSync(routesDir)
  .filter((file) => file.endsWith('.js'))
  .forEach((file) => {
    app.use('/api/' + file.replace('.js', ''), require(path.join(routesDir, file)));
  });

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use(errorHandler);

module.exports = app;
