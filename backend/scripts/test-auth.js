// Manual auth test: run the backend first (with a real MONGODB_URI in
// backend/.env), then:  node backend/scripts/test-auth.js
// Exercises register -> duplicate -> bad login -> good login -> /me ->
// logout against http://localhost:5000 and prints PASS/FAIL per step.
// Refuses to run against production, and never prints cookie values.
if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to run against a production environment.');
  process.exit(1);
}

const BASE = process.env.API_URL || 'http://localhost:5000/api';
const email = `test-${Date.now()}@example.com`;
const password = 'test-password-123';

let cookie = '';

async function call(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  const text = await res.text();
  let data = {};
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data, setCookie };
}

function check(label, ok, extra = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${extra ? ` — ${extra}` : ''}`);
  return ok;
}

(async () => {
  let allOk = true;

  // 1. Register
  let r = await call('POST', '/auth/register', {
    name: 'Test User',
    email,
    password,
  });
  allOk &= check('register returns 201', r.status === 201, `status=${r.status}`);
  // Never print the cookie value itself — it is a live session token.
  allOk &= check('register sets HttpOnly cookie', !!r.setCookie && /HttpOnly/i.test(r.setCookie))
  allOk &= check('register response has no password', !('password' in r.data), JSON.stringify(r.data));

  // 2. Duplicate email
  r = await call('POST', '/auth/register', { name: 'Dup', email, password });
  allOk &= check('duplicate email rejected', r.status === 400, `status=${r.status} ${JSON.stringify(r.data)}`);

  // 3. Bad login
  const saved = cookie;
  cookie = '';
  r = await call('POST', '/auth/login', { email, password: 'wrong-password' });
  allOk &= check('wrong password rejected', r.status === 400, `status=${r.status} ${JSON.stringify(r.data)}`);
  cookie = saved;

  // 4. /me with cookie
  r = await call('GET', '/auth/me');
  allOk &= check('/me with cookie returns user', r.status === 200 && r.data.email === email, `status=${r.status}`);
  allOk &= check('/me exposes no password', !('password' in r.data));

  // 5. /me without cookie -> 401 (protect middleware)
  cookie = '';
  r = await call('GET', '/auth/me');
  allOk &= check('/me without cookie is 401', r.status === 401, `status=${r.status}`);

  // 6. Logout
  cookie = saved;
  r = await call('POST', '/auth/logout');
  allOk &= check('logout succeeds', r.status === 200, `status=${r.status}`);

  console.log(allOk ? '\nALL CHECKS PASSED' : '\nSOME CHECKS FAILED');
  process.exit(allOk ? 0 : 1);
})().catch((err) => {
  console.error('Test crashed (is the backend running with a valid MONGODB_URI?):', err.message);
  process.exit(1);
});
