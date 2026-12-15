const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { TOKEN_COOKIE } = require('../utils/generateToken');

// Protected-route guard. Reads the JWT from the HttpOnly cookie,
// verifies it, loads the user (password hash stays hidden), and
// attaches it to req.user for downstream handlers.
// Every failure returns the same generic 401 message.
const protect = async (req, res, next) => {
  const token = req.cookies && req.cookies[TOKEN_COOKIE];

  if (!token) {
    return res.status(401).json({ message: 'Not authorized' });
  }

  try {
    // Pin the algorithm so a token can never downgrade to 'none' or
    // switch key types. (Tokens are signed with HS256 by default.)
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized' });
  }
};

module.exports = { protect };
