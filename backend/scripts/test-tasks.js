// Manual task CRUD test: run the backend first (real MONGODB_URI +
// JWT_SECRET in backend/.env), then:  node backend/scripts/test-tasks.js
//
// Registers two users, creates a project for each, and checks the whole
// task flow including the ownership rules:
//  - a task can only be created in / reassigned to the user's OWN project
//  - user B cannot read, update or delete user A's tasks
//  - list is owner-scoped; ?status/?priority/?project filters and
//    ?search= (regex-escaped substring) behave; unauthenticated = 401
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

  // Setup: both users register; each creates one project.
  let r = await A.call('POST', '/auth/register', userA);
  allOk &= check('setup: user A registered', r.status === 201, `status=${r.status}`);
  const ownerAId = r.data._id;

  r = await B.call('POST', '/auth/register', userB);
  allOk &= check('setup: user B registered', r.status === 201, `status=${r.status}`);

  r = await A.call('POST', '/projects', { name: 'Alpha Project' });
  allOk &= check('setup: A created project', r.status === 201, `status=${r.status}`);
  const projectA = r.data._id;

  r = await A.call('POST', '/projects', { name: 'Beta Project' });
  const projectA2 = r.data._id;

  r = await B.call('POST', '/projects', { name: 'Bravo Project' });
  allOk &= check('setup: B created project', r.status === 201, `status=${r.status}`);
  const projectB = r.data._id;

  // Create (happy path): defaults + owner/project copied server-side.
  r = await A.call('POST', '/tasks', {
    title: 'Fix login bug',
    description: 'Users cannot sign in',
    project: projectA,
    priority: 'high',
    status: 'in-progress',
    dueDate: '2026-03-01',
  });
  allOk &= check('create returns 201', r.status === 201, `status=${r.status}`);
  allOk &= check('create defaults project name populated', r.data.project?.name === 'Alpha Project');
  allOk &= check('create sets owner to A', r.data.owner === ownerAId, `owner=${r.data.owner}`);
  const taskId = r.data._id;

  r = await A.call('POST', '/tasks', { title: 'Write documentation', project: projectA });
  allOk &= check('create applies defaults (todo/medium)', r.data.status === 'todo' && r.data.priority === 'medium', `status=${r.data.status} priority=${r.data.priority}`);
  const task2Id = r.data._id;

  r = await A.call('POST', '/tasks', { title: 'Special [chars] .*', project: projectA2, status: 'completed', priority: 'low' });
  allOk &= check('create third task', r.status === 201, `status=${r.status}`);
  const task3Id = r.data._id;

  // Validation on create.
  r = await A.call('POST', '/tasks', { project: projectA });
  allOk &= check('create without title is 400', r.status === 400, `status=${r.status}`);

  r = await A.call('POST', '/tasks', { title: 'No project' });
  allOk &= check('create without project is 400', r.status === 400, `status=${r.status}`);

  r = await A.call('POST', '/tasks', { title: 'Bad', project: projectA, status: 'doing' });
  allOk &= check('create with bad status is 400', r.status === 400, `status=${r.status}`);

  r = await A.call('POST', '/tasks', { title: 'Bad', project: projectA, priority: 'urgent' });
  allOk &= check('create with bad priority is 400', r.status === 400, `status=${r.status}`);

  r = await A.call('POST', '/tasks', { title: 'Bad', project: projectA, dueDate: 'not-a-date' });
  allOk &= check('create with invalid due date is 400', r.status === 400, `status=${r.status}`);

  // Project ownership on create: B's project must be rejected.
  r = await A.call('POST', '/tasks', { title: 'Sneaky', project: projectB });
  allOk &= check('create in foreign project is 404', r.status === 404, `status=${r.status}`);

  r = await A.call('POST', '/tasks', { title: 'Ghost', project: '507f1f77bcf86cd799439011' });
  allOk &= check('create in nonexistent project is 404', r.status === 404, `status=${r.status}`);

  r = await A.call('POST', '/tasks', { title: 'Malformed', project: 'abc' });
  allOk &= check('create with malformed project id is 404', r.status === 404, `status=${r.status}`);

  // Mass-assignment: owner in the body must be ignored.
  r = await A.call('POST', '/tasks', { title: 'Forged', project: projectA, owner: 'someone-else' });
  allOk &= check('owner in body ignored on create', r.data.owner === ownerAId, `owner=${r.data.owner}`);
  const forgedTaskId = r.data._id;

  // List + filters (A only sees A's tasks).
  r = await A.call('GET', '/tasks');
  allOk &= check('A lists 4 own tasks', r.status === 200 && r.data.length === 4, `count=${r.data.length}`);

  r = await B.call('GET', '/tasks');
  allOk &= check('B list is empty (no A tasks leak)', r.status === 200 && r.data.length === 0, `count=${r.data.length}`);

  r = await A.call('GET', '/tasks?status=todo');
  allOk &= check('filter ?status=todo', r.data.length === 2 && r.data.every((t) => t.status === 'todo'), `count=${r.data.length}`);

  r = await A.call('GET', '/tasks?priority=high');
  allOk &= check('filter ?priority=high', r.data.length === 1 && r.data[0]._id === taskId, `count=${r.data.length}`);

  r = await A.call('GET', `/tasks?project=${projectA2}`);
  allOk &= check('filter ?project=', r.data.length === 1 && r.data[0]._id === task3Id, `count=${r.data.length}`);

  r = await A.call('GET', `/tasks?project=${projectB}`);
  allOk &= check('foreign ?project= filter is 404', r.status === 404, `status=${r.status}`);

  r = await A.call('GET', '/tasks?status=bogus');
  allOk &= check('invalid ?status= is 400', r.status === 400, `status=${r.status}`);

  // Search: substring, case-insensitive, regex-safe.
  r = await A.call('GET', '/tasks?search=LOGIN');
  allOk &= check('search is case-insensitive substring', r.data.length === 1 && r.data[0]._id === taskId, `count=${r.data.length}`);

  r = await A.call('GET', '/tasks?search=sign%20in');
  allOk &= check('search matches description', r.data.length === 1 && r.data[0]._id === taskId, `count=${r.data.length}`);

  r = await A.call('GET', '/tasks?search=%5Bchars%5D');
  allOk &= check('search treats [ as literal', r.data.length === 1 && r.data[0]._id === task3Id, `count=${r.data.length}`);

  r = await A.call('GET', '/tasks?search=.*');
  allOk &= check('search .* is literal, not match-all', r.data.length === 1 && r.data[0]._id === task3Id, `count=${r.data.length}`);

  // Get one.
  r = await A.call('GET', `/tasks/${taskId}`);
  allOk &= check('A gets own task', r.status === 200 && r.data.title === 'Fix login bug', `status=${r.status}`);

  r = await B.call('GET', `/tasks/${taskId}`);
  allOk &= check('B cannot read A task (404)', r.status === 404, `status=${r.status}`);

  r = await A.call('GET', '/tasks/not-an-object-id');
  allOk &= check('malformed task id is 404, not 500', r.status === 404, `status=${r.status}`);

  // Update.
  r = await A.call('PUT', `/tasks/${taskId}`, { status: 'completed', priority: 'low' });
  allOk &= check(
    'A updates own task',
    r.status === 200 && r.data.status === 'completed' && r.data.priority === 'low',
    `status=${r.status}`
  );

  // Reassign to another OWN project works.
  r = await A.call('PUT', `/tasks/${task2Id}`, { project: projectA2 });
  allOk &= check('reassign to own other project works', r.status === 200 && r.data.project?._id === projectA2, `status=${r.status}`);

  // Reassign to a FOREIGN project must fail and leave the task unchanged.
  r = await A.call('PUT', `/tasks/${task2Id}`, { title: 'Hijacked?', project: projectB });
  allOk &= check('reassign to foreign project is 404', r.status === 404, `status=${r.status}`);

  r = await A.call('GET', `/tasks/${task2Id}`);
  allOk &= check('task unchanged after failed reassign', r.data.title === 'Write documentation' && r.data.project?._id === projectA2);

  // Cross-user update/delete blocked.
  r = await B.call('PUT', `/tasks/${taskId}`, { title: 'Hijacked' });
  allOk &= check('B cannot update A task (404)', r.status === 404, `status=${r.status}`);

  r = await B.call('DELETE', `/tasks/${taskId}`);
  allOk &= check('B cannot delete A task (404)', r.status === 404, `status=${r.status}`);

  r = await A.call('GET', `/tasks/${taskId}`);
  allOk &= check('A task still exists after B attempts', r.status === 200, `status=${r.status}`);

  // Delete own task.
  r = await A.call('DELETE', `/tasks/${forgedTaskId}`);
  allOk &= check('A deletes own task', r.status === 200, `status=${r.status} ${JSON.stringify(r.data)}`);

  r = await A.call('GET', `/tasks/${forgedTaskId}`);
  allOk &= check('deleted task is gone (404)', r.status === 404, `status=${r.status}`);

  // Unauthenticated access.
  r = await anon.call('GET', '/tasks');
  allOk &= check('no cookie: list is 401', r.status === 401, `status=${r.status}`);

  r = await anon.call('POST', '/tasks', { title: 'Anon', project: projectA });
  allOk &= check('no cookie: create is 401', r.status === 401, `status=${r.status}`);

  console.log(allOk ? '\nALL CHECKS PASSED' : '\nSOME CHECKS FAILED');
  process.exit(allOk ? 0 : 1);
})().catch((err) => {
  console.error('Test crashed (is the backend running with a valid MONGODB_URI + JWT_SECRET?):', err.message);
  process.exit(1);
});
