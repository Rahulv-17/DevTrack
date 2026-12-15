const express = require('express');
const router = express.Router();
const {
  register,
  login,
  logout,
  getMe,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { rateLimit } = require('../middleware/rateLimit');

// Public routes (login/register are rate-limited per IP)
router.post('/register', rateLimit('register'), register);
router.post('/login', rateLimit('login'), login);
router.post('/logout', logout);

// Protected route — needs a valid auth cookie
router.get('/me', protect, getMe);

module.exports = router;
