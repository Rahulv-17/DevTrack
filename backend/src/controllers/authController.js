const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { sendTokenCookie, clearTokenCookie } = require('../utils/generateToken');

// Fields safe to send to the client. Never include the password hash.
const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
});

// Simple, readable validation helpers (shared shape for register/login).
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normaliseEmail = (email) =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

const validateCredentials = ({ name, email, password }, { requireName }) => {
  // Type checks first: JSON can send numbers/objects, and calling
  // .trim() or .length on those would crash (500) instead of a clean 400.
  if (requireName && (typeof name !== 'string' || !name.trim())) {
    return 'Please add a name';
  }
  if (requireName && name.trim().length > 100) {
    return 'Name must be at most 100 characters';
  }
  if (!email) return 'Please add an email';
  if (email.length > 254) return 'Email must be at most 254 characters';
  if (!EMAIL_REGEX.test(email)) return 'Please add a valid email';
  if (typeof password !== 'string' || !password) return 'Please add a password';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Password must be at most ${MAX_PASSWORD_LENGTH} characters`;
  }
  return null;
};

// Compared against when the email is not registered, so a login attempt
// costs the same bcrypt round either way and response timing does not
// reveal whether an account exists. The result is discarded.
// (Cost must match real hashes: both use 10 rounds.)
let dummyHashPromise = null;
const getDummyHash = () => {
  if (!dummyHashPromise) {
    dummyHashPromise = bcrypt.hash('dummy-password-for-timing', 10);
  }
  return dummyHashPromise;
};

// @route   POST /api/auth/register
// @desc    Register a user, hash the password, set the auth cookie
// @access  Public
const register = async (req, res) => {
  try {
    const { name, password } = req.body || {};
    const email = normaliseEmail(req.body && req.body.email);

    const error = validateCredentials(
      { name, email, password },
      { requireName: true }
    );
    if (error) return res.status(400).json({ message: error });

    const existing = await User.findOne({ email });
    if (existing) {
      return res
        .status(400)
        .json({ message: 'User with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email,
      password: hashedPassword,
    });

    sendTokenCookie(res, user._id);
    return res.status(201).json(publicUser(user));
  } catch (err) {
    // Race condition backstop: unique index caught a duplicate.
    if (err.code === 11000) {
      return res
        .status(400)
        .json({ message: 'User with this email already exists' });
    }
    console.error('Register error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @route   POST /api/auth/login
// @desc    Verify credentials, set the auth cookie
// @access  Public
const login = async (req, res) => {
  try {
    const { password } = req.body || {};
    const email = normaliseEmail(req.body && req.body.email);

    if (!email) return res.status(400).json({ message: 'Please add an email' });
    if (email.length > 254 || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Please add a valid email' });
    }
    if (typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Please add a password' });
    }
    if (password.length > MAX_PASSWORD_LENGTH) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // +password: the schema hides the hash unless we ask for it.
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      // Burn one bcrypt round anyway so timing matches the real path,
      // then return the same generic message as a wrong password.
      await bcrypt.compare(password, await getDummyHash());
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const passwordsMatch = await bcrypt.compare(password, user.password);
    if (!passwordsMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    sendTokenCookie(res, user._id);
    return res.json(publicUser(user));
  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @route   POST /api/auth/logout
// @desc    Clear the auth cookie
// @access  Public
const logout = (req, res) => {
  clearTokenCookie(res);
  return res.json({ message: 'Logged out' });
};

// @route   GET /api/auth/me
// @desc    Return the currently logged-in user (session restore)
// @access  Private (protect middleware)
const getMe = (req, res) => {
  return res.json(publicUser(req.user));
};

module.exports = { register, login, logout, getMe };
