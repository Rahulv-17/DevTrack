const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const dotenv = require('dotenv');
const connectDB = require('./src/config/db');
const authRoutes = require('./src/routes/authRoutes');
const projectRoutes = require('./src/routes/projectRoutes');
const taskRoutes = require('./src/routes/taskRoutes');
const dashboardRoutes = require('./src/routes/dashboardRoutes');

// Load environment variables from backend/.env regardless of cwd
dotenv.config({ path: path.join(__dirname, '.env') });

// Fail fast on a missing/placeholder JWT secret. Tokens are only as
// strong as this secret — anyone who knows it can forge any session.
const JWT_SECRET_PLACEHOLDER = 'your-super-secret-jwt-key-change-in-production';
if (!process.env.JWT_SECRET || process.env.JWT_SECRET === JWT_SECRET_PLACEHOLDER) {
  console.error(
    'JWT_SECRET is missing or still the .env.example placeholder. ' +
      'Set a strong, private JWT_SECRET in backend/.env.'
  );
  process.exit(1);
}
if (
  process.env.NODE_ENV === 'production' &&
  process.env.JWT_SECRET.length < 32
) {
  console.error('JWT_SECRET must be at least 32 characters in production.');
  process.exit(1);
}

// Connect to MongoDB
connectDB();

const app = express();

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'"],
      'style-src': ["'self'", "'unsafe-inline'"],
      'img-src': ["'self'", 'data:', 'https:'],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS: exact origins from env, credentials true (never '*' with credentials)
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (curl, health checks) with no Origin,
      // and exact matches from the allowlist. Anything else is rejected
      // silently (no CORS headers) rather than with a 500 error.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

// Body parser + cookie parser
app.use(express.json());
app.use(cookieParser());

// Trust proxy for accurate IP behind reverse proxies
app.set('trust proxy', 1);

// In-memory rate limiter (per IP). State lives in process memory only —
// a restart resets counters; limits are per server instance.
// Production deploys behind multiple instances should use a shared store.
const WINDOWS = {
  login: { windowMs: 15 * 60 * 1000, max: 10 },
  register: { windowMs: 60 * 60 * 1000, max: 5 },
  tasks: { windowMs: 60 * 60 * 1000, max: 100 },
  projects: { windowMs: 60 * 60 * 1000, max: 50 },
  dashboard: { windowMs: 60 * 60 * 1000, max: 100 },
};

const hits = new Map();
function getClientIp(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function rateLimit(kind) {
  const { windowMs, max } = WINDOWS[kind] || WINDOWS.tasks;
  return (req, res, next) => {
    const now = Date.now();
    const key = `${kind}:${getClientIp(req)}`;
    const entry = hits.get(key);

    if (!entry || now - entry.windowStart >= windowMs) {
      hits.set(key, { count: 1, windowStart: now });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      const retryAfterSec = Math.ceil(
        (entry.windowStart + windowMs - now) / 1000
      );
      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        message: 'Too many attempts. Please try again later.',
      });
    }
    return next();
  };
}

// Periodically drop expired windows so the Map cannot grow forever.
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of hits) {
    const kind = key.split(':')[0];
    const { windowMs } = WINDOWS[kind] || WINDOWS.tasks;
    if (now - entry.windowStart >= windowMs) hits.delete(key);
  }
}, 60 * 1000).unref();

// Apply rate limiting per route group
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
  res.json({ status: 'OK', message: 'DevTrack API is running' });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});