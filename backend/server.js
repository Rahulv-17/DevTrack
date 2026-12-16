const path = require('path');
const dotenv = require('dotenv');
const connectDB = require('./src/config/db');
const { createApp } = require('./src/app');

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

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
