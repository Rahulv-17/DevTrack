const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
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

// Middleware
// credentials: true lets the browser send the HttpOnly auth cookie.
// Allowed origins come from CORS_ORIGIN (comma-separated exact origins);
// the default is the Vite dev server. Never use '*' with credentials.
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
app.use(express.json());
app.use(cookieParser());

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