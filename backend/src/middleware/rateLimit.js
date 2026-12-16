// Minimal in-memory rate limiter for API endpoints.
//
// Limits are per IP.
//   Login:     10 attempts per 15 minutes
//   Register:   5 attempts per hour
//   Tasks:    100 requests per hour
//   Projects:  50 requests per hour
//   Dashboard: 100 requests per hour
// State lives in process memory only — a restart resets the counters,
// and limits are per server instance.

const isProd = () => process.env.NODE_ENV === 'production';

const getWindows = () => ({
  login: { windowMs: 15 * 60 * 1000, max: isProd() ? 10 : 50 },
  register: { windowMs: 60 * 60 * 1000, max: isProd() ? 5 : 50 },
  tasks: { windowMs: 60 * 60 * 1000, max: 100 },
  projects: { windowMs: 60 * 60 * 1000, max: 50 },
  dashboard: { windowMs: 60 * 60 * 1000, max: 100 },
});

// Map<key, { count, windowStart }>
const hits = new Map();

function getClientIp(req) {
  // Express's req.ip already accounts for `trust proxy` when enabled.
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function rateLimit(kind, override) {
  return (req, res, next) => {
    const windows = getWindows();
    const base = windows[kind] || windows.tasks;
    const { windowMs, max } = { ...base, ...override };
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

function clearRateLimits() {
  hits.clear();
}

// Periodically drop expired windows so the Map cannot grow forever.
setInterval(() => {
  const now = Date.now();
  const windows = getWindows();
  for (const [key, entry] of hits) {
    const kind = key.split(':')[0];
    const { windowMs } = windows[kind] || windows.tasks;
    if (now - entry.windowStart >= windowMs) hits.delete(key);
  }
}, 60 * 1000).unref();

module.exports = { rateLimit, clearRateLimits };
