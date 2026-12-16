const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'unit-test-secret-key-at-least-32-chars-long';
process.env.NODE_ENV = 'development';

const {
  parseDate,
  validateRequiredText,
  validateDescription,
  validateEnum,
  escapeRegExp,
} = require('../src/utils/validators');
const { rateLimit, clearRateLimits } = require('../src/middleware/rateLimit');
const {
  sendTokenCookie,
  clearTokenCookie,
  TOKEN_COOKIE,
} = require('../src/utils/generateToken');

describe('DevTrack Backend Unit Tests', () => {
  describe('validators', () => {
    it('parseDate handles empty, valid, and invalid inputs', () => {
      assert.deepEqual(parseDate(undefined, 'Due date'), { date: undefined });
      assert.deepEqual(parseDate(null, 'Due date'), { date: undefined });
      assert.deepEqual(parseDate('', 'Due date'), { date: undefined });

      const valid = parseDate('2026-05-01', 'Due date');
      assert.ok(valid.date instanceof Date);
      assert.equal(valid.date.toISOString().slice(0, 10), '2026-05-01');

      assert.deepEqual(parseDate(12345, 'Due date'), {
        error: 'Due date must be a valid date',
      });
      assert.deepEqual(parseDate('not-a-date', 'Due date'), {
        error: 'Due date must be a valid date',
      });
    });

    it('validateRequiredText enforces type, non-empty, and maxLength', () => {
      assert.equal(validateRequiredText('   ', 'task title', 100), 'Please add a task title');
      assert.equal(validateRequiredText(42, 'task title', 100), 'Please add a task title');
      assert.equal(
        validateRequiredText('a'.repeat(101), 'task title', 100),
        'Task title must be at most 100 characters'
      );
      assert.equal(validateRequiredText('Valid Title', 'task title', 100), null);
    });

    it('validateDescription enforces string type and 2000-char limit', () => {
      assert.equal(validateDescription(undefined), null);
      assert.equal(validateDescription(null), null);
      assert.equal(validateDescription(123), 'Description must be text');
      assert.equal(
        validateDescription('x'.repeat(2001)),
        'Description must be at most 2000 characters'
      );
      assert.equal(validateDescription('Clean description'), null);
    });

    it('validateEnum checks allowed values when provided', () => {
      assert.equal(validateEnum(undefined, ['todo', 'in-progress'], 'Status'), null);
      assert.equal(validateEnum('todo', ['todo', 'in-progress'], 'Status'), null);
      assert.equal(
        validateEnum('doing', ['todo', 'in-progress'], 'Status'),
        'Status must be one of: todo, in-progress'
      );
    });

    it('escapeRegExp escapes special regex characters', () => {
      const escaped = escapeRegExp('fix [bug].*+?^${}()|\\');
      const regex = new RegExp(escaped);
      assert.equal(regex.test('fix [bug].*+?^${}()|\\'), true);
      assert.equal(regex.test('fix anything else'), false);
    });
  });

  describe('rateLimit middleware', () => {
    beforeEach(() => clearRateLimits());

    it('blocks requests exceeding the configured window limit with 429', () => {
      const limiter = rateLimit('register', { max: 5 });
      const req = { ip: '127.0.0.1' };

      const makeRes = () => {
        const headers = {};
        return {
          statusCode: 200,
          body: null,
          headers,
          set(k, v) {
            headers[k] = v;
          },
          status(code) {
            this.statusCode = code;
            return this;
          },
          json(payload) {
            this.body = payload;
            return this;
          },
        };
      };

      for (let i = 0; i < 5; i++) {
        let calledNext = false;
        const res = makeRes();
        limiter(req, res, () => {
          calledNext = true;
        });
        assert.equal(calledNext, true);
      }

      let calledNext = false;
      const blockedRes = makeRes();
      limiter(req, blockedRes, () => {
        calledNext = true;
      });
      assert.equal(calledNext, false);
      assert.equal(blockedRes.statusCode, 429);
      assert.ok(blockedRes.headers['Retry-After']);
      assert.equal(
        blockedRes.body.message,
        'Too many attempts. Please try again later.'
      );
    });
  });

  describe('generateToken cookie helpers', () => {
    it('signs HS256 JWT into HttpOnly cookie and clears it on logout', () => {
      const cookies = [];
      const res = {
        cookie(name, value, options) {
          cookies.push({ name, value, options });
        },
      };

      const token = sendTokenCookie(res, 'user123');
      const decoded = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ['HS256'],
      });
      assert.equal(decoded.id, 'user123');
      assert.equal(cookies[0].name, TOKEN_COOKIE);
      assert.equal(cookies[0].options.httpOnly, true);
      assert.equal(cookies[0].options.sameSite, 'lax');
      assert.equal(cookies[0].options.secure, false);

      clearTokenCookie(res);
      assert.equal(cookies[1].name, TOKEN_COOKIE);
      assert.equal(cookies[1].value, '');
      assert.equal(cookies[1].options.httpOnly, true);

      const prevEnv = process.env.NODE_ENV;
      try {
        process.env.NODE_ENV = 'production';
        const prodCookies = [];
        const prodRes = {
          cookie(name, value, options) {
            prodCookies.push({ name, value, options });
          },
        };
        sendTokenCookie(prodRes, 'user123');
        assert.equal(prodCookies[0].options.secure, true);
        assert.equal(prodCookies[0].options.sameSite, 'none');
      } finally {
        process.env.NODE_ENV = prevEnv;
      }
    });
  });
});
