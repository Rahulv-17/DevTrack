// Manual project CRUD test: run the backend first (real MONGODB_URI +
// JWT_SECRET in backend/.env), then:  node backend/scripts/test-projects.js
//
// Registers two users and checks the whole flow, including the key
// ownership rule: user B must not be able to read, update or delete
// user A's project, and every project endpoint without a cookie is 401.
// Refuses to run in production; never prints cookie values.
if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to run against a production environment.');
  process.exit(1);
}

const BASE = process.env.API_URL || 'http://localhost:5000/api';
const stamp = Date.now();
const userA = { name: 'Owner A', email: `a-${stamp}@example.com`, password: 'test-password-123' };
const userB = { name: 'Other B', email: `b-${stamp}@example.com`, password: 'test-password-123' };

function makeClient() {
  let cookie = '';
  return {
    get cookie() {
      return cookie;
    },
    setCookie(value) {
      cookie = value;
    },
    clearCookie() {
      cookie = '';
    },
    async call(method, path, body) {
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
      return { status: res.status, data };
    },
  };
}

function check(label, ok, extra = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${extra ? ` — ${extra}` : ''}`);
  return ok;
}

(async () => {
  let allOk = true;
  const A = makeClient();
  const B = makeClient();
  const anon = makeClient();

  // Setup: both users register (each gets their auth cookie).
  let r = await A.call('POST', '/auth/register', userA);
  allOk &= check('setup: user A registered', r.status === 201, `status=${r.status}`);
  const ownerAId = r.data._id;

  r = await B.call('POST', '/auth/register', userB);
  allOk &= check('setup: user B registered', r.status === 201, `status=${r.status}`);

  // Create (owner is set server-side from the session).
  r = await A.call('POST', '/projects', {
    name: 'Alpha Project',
    description: 'First test project',
    startDate: '2026-01-01',
    deadline: '2026-06-30',
    status: 'in-progress',
  });
  allOk &= check('create returns 201', r.status === 201, `status=${r.status}`);
  allOk &= check('create sets owner to user A', r.data.owner === ownerAId, `owner=${r.data.owner}`);
  const projectId = r.data._id;

  // Validation on create.
  r = await A.call('POST', '/projects', { description: 'no name' });
  allOk &= check('create without name is 400', r.status === 400, `status=${r.status}`);

  r = await A.call('POST', '/projects', { name: 'Bad status', status: 'doing' });
  allOk &= check('create with bad status is 400', r.status === 400, `status=${r.status}`);

  r = await A.call('POST', '/projects', { name: 'Bad dates', startDate: 'not-a-date' });
  allOk &= check('create with invalid date is 400', r.status === 400, `status=${r.status}`);

  r = await A.call('POST', '/projects', {
    name: 'Backwards',
    startDate: '2026-06-30',
    deadline: '2026-01-01',
  });
  allOk &= check('deadline before start is 400', r.status === 400, `status=${r.status}`);

  // Mass-assignment guard: owner in the body must be ignored.
  r = await A.call('POST', '/projects', {
    name: 'Forged owner',
    owner: userB.email,
  });
  allOk &= check('owner in body ignored on create', r.data.owner === ownerAId, `owner=${r.data.owner}`);
  const forgedId = r.data._id;

  // List: A sees both, B sees none of A's.
  r = await A.call('GET', '/projects');
  allOk &= check('A lists own projects', r.status === 200 && r.data.length === 2, `count=${r.data.length}`);

  r = await B.call('GET', '/projects');
  allOk &= check('B list does not contain A projects', r.status === 200 && r.data.length === 0, `count=${r.data.length}`);

  // Get one.
  r = await A.call('GET', `/projects/${projectId}`);
  allOk &= check('A gets own project', r.status === 200 && r.data.name === 'Alpha Project', `status=${r.status}`);

  r = await B.call('GET', `/projects/${projectId}`);
  allOk &= check('B cannot read A project (404)', r.status === 404, `status=${r.status}`);

  r = await A.call('GET', '/projects/507f1f77bcf86cd799439011');
  allOk &= check('nonexistent id is also 404', r.status === 404, `status=${r.status}`);

  r = await A.call('GET', '/projects/not-an-object-id');
  allOk &= check('malformed id is 404, not 500', r.status === 404, `status=${r.status}`);

  // Update.
  r = await A.call('PUT', `/projects/${projectId}`, {
    name: 'Alpha Renamed',
    status: 'completed',
  });
  allOk &= check(
    'A updates own project',
    r.status === 200 && r.data.name === 'Alpha Renamed' && r.data.status === 'completed',
    `status=${r.status}`
  );

  // Partial update that would move deadline before the existing start.
  r = await A.call('PUT', `/projects/${projectId}`, { deadline: '2025-12-31' });
  allOk &= check('partial update respects existing start date', r.status === 400, `status=${r.status}`);

  // Ownership transfer attempt via body must be ignored.
  r = await A.call('PUT', `/projects/${projectId}`, { owner: 'someone-else' });
  allOk &= check('owner immutable via update', r.data.owner === ownerAId, `owner=${r.data.owner}`);

  r = await B.call('PUT', `/projects/${projectId}`, { name: 'Hijacked' });
  allOk &= check('B cannot update A project (404)', r.status === 404, `status=${r.status}`);

  // Delete.
  r = await B.call('DELETE', `/projects/${projectId}`);
  allOk &= check('B cannot delete A project (404)', r.status === 404, `status=${r.status}`);

  r = await A.call('GET', `/projects/${projectId}`);
  allOk &= check('A project still exists after B delete attempt', r.status === 200, `status=${r.status}`);

  r = await A.call('DELETE', `/projects/${forgedId}`);
  allOk &= check('A deletes own project', r.status === 200, `status=${r.status} ${JSON.stringify(r.data)}`);

  r = await A.call('GET', `/projects/${forgedId}`);
  allOk &= check('deleted project is gone (404)', r.status === 404, `status=${r.status}`);

  // Unauthenticated access.
  r = await anon.call('GET', '/projects');
  allOk &= check('no cookie: list is 401', r.status === 401, `status=${r.status}`);

  r = await anon.call('POST', '/projects', { name: 'Anon' });
  allOk &= check('no cookie: create is 401', r.status === 401, `status=${r.status}`);

  console.log(allOk ? '\nALL CHECKS PASSED' : '\nSOME CHECKS FAILED');
  process.exit(allOk ? 0 : 1);
})().catch((err) => {
  console.error('Test crashed (is the backend running with a valid MONGODB_URI + JWT_SECRET?):', err.message);
  process.exit(1);
});
