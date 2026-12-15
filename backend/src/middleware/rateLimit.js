// Minimal in-memory rate limiter for the auth endpoints.
//
// Why hand-rolled: this is a small learning project on localhost, where
// the only client IP is often ::1/127.0.0.1 and a production-grade
// limiter (express-rate-limit, Redis store, per-email lockout) would add
// more complexity than the app needs. This still blocks the obvious
// attacks: unlimited password guessing and bcrypt CPU floods.
//
// Limits are per IP.
//   Login:    10 attempts per 15 minutes
//   Register: 5 attempts per hour
// State lives in process memory only — a restart resets the counters,
// and limits are per server instance. Fine for dev/single-instance
// deploys; revisit with a shared store if this ever scales out.

const WINDOWS = {
  login: { windowMs: 15 * 60 * 1000, max: 10 },
  register: { windowMs: 60 * 60 * 1000, max: 5 },
};

// Map<key, { count, windowStart }>
const hits = new Map();

function getClientIp(req) {
  // Express's req.ip already accounts for `trust proxy` when enabled.
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function rateLimit(kind) {
  const { windowMs, max } = WINDOWS[kind];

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
    const { windowMs } = WINDOWS[kind] || WINDOWS.login;
    if (now - entry.windowStart >= windowMs) hits.delete(key);
  }
}, 60 * 1000).unref();

module.exports = { rateLimit };
