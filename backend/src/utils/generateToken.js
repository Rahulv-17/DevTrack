const jwt = require('jsonwebtoken');

// Signs a JWT for the user and sends it back as an HttpOnly cookie.
// HttpOnly = browser JavaScript cannot read it, which protects the
// token from XSS. sameSite 'lax' stops most cross-site request forgery
// while still working with the Vite dev proxy.
const TOKEN_COOKIE = 'token';

// Secure by default: cookies only travel over HTTPS. The one exception
// is explicit development (NODE_ENV=development), where the frontend
// runs on plain http://localhost. A production deploy that forgets to
// set NODE_ENV therefore still gets Secure cookies instead of leaking
// sessions over HTTP.
const isSecureCookie = () => process.env.NODE_ENV !== 'development';

const sendTokenCookie = (res, userId) => {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });

  res.cookie(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureCookie(),
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days, matches the JWT expiry
  });

  return token;
};

const clearTokenCookie = (res) => {
  res.cookie(TOKEN_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureCookie(),
    expires: new Date(0),
  });
};

module.exports = { sendTokenCookie, clearTokenCookie, TOKEN_COOKIE };
