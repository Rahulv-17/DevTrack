const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const mongoose = require('mongoose');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const taskRoutes = require('./routes/taskRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const { rateLimit } = require('./middleware/rateLimit');

/**
 * Creates and configures the Express application without side effects
 * (no dotenv loading or port binding), so server startup and tests share
 * the exact same middleware and routes.
 */
function createApp() {
  const app = express();

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'"],
          'style-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:', 'https:'],
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  // CORS: exact origins from env, credentials true (never '*' with credentials)
  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  // Body parser + cookie parser
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // Trust proxy for accurate IP behind reverse proxies
  app.set('trust proxy', 1);

  // Apply rate limiting once per route group
  app.use('/api/auth/login', rateLimit('login'));
  app.use('/api/auth/register', rateLimit('register'));
  app.use('/api/tasks', rateLimit('tasks'));
  app.use('/api/projects', rateLimit('projects'));
  app.use('/api/dashboard', rateLimit('dashboard'));

  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  // Health check
  app.get('/api/health', (req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    res.json({
      status: dbReady ? 'OK' : 'DEGRADED',
      message: 'DevTrack API is running',
      database: dbReady ? 'connected' : 'disconnected',
    });
  });

  // Unknown API route handler (returns JSON instead of Express HTML 404)
  app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
  });

  // Global error handler (malformed JSON, payload too large, unexpected errors)
  app.use((err, req, res, next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ message: 'Invalid JSON payload' });
    }
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ message: 'Request payload is too large' });
    }
    console.error('Unhandled API error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  });

  return app;
}

module.exports = { createApp };
