const jwt = require('jsonwebtoken');

// Signs a JWT for the user and sends it back as an HttpOnly cookie.
// HttpOnly = browser JavaScript cannot read it, which protects the
// token from XSS.
const TOKEN_COOKIE = 'token';

// Secure by default: cookies only travel over HTTPS outside explicit
// NODE_ENV=development. In production (e.g. Vercel frontend + Render backend),
// cross-origin requests require SameSite=None with Secure=true unless both
// share the same root domain and COOKIE_SAME_SITE=lax is explicitly configured.
const isSecureCookie = () => process.env.NODE_ENV !== 'development';
const getSameSite = () => {
  if (process.env.COOKIE_SAME_SITE) return process.env.COOKIE_SAME_SITE;
  return process.env.NODE_ENV === 'development' ? 'lax' : 'none';
};

const getCookieOptions = () => ({
  httpOnly: true,
  sameSite: getSameSite(),
  secure: isSecureCookie(),
});

const sendTokenCookie = (res, userId) => {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });

  res.cookie(TOKEN_COOKIE, token, {
    ...getCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days, matches the JWT expiry
  });

  return token;
};

const clearTokenCookie = (res) => {
  res.cookie(TOKEN_COOKIE, '', {
    ...getCookieOptions(),
    expires: new Date(0),
  });
};

module.exports = { sendTokenCookie, clearTokenCookie, TOKEN_COOKIE };
