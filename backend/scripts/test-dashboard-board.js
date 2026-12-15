// Manual dashboard + board test: run the backend first (real
// MONGODB_URI + JWT_SECRET in backend/.env), then:
//   node backend/scripts/test-dashboard-board.js
//
// Registers a user, seeds projects/tasks across statuses, and checks:
//  - GET /api/dashboard counts (totals, pending = todo+in-progress,
//    completed) computed from MongoDB
//  - recentTasks: newest-first, capped at 5, project populated
//  - PATCH /api/tasks/:id/status moves a task and persists; the
//    dashboard counts reflect the move afterwards
//  - PATCH validation (missing/bad status → 400), foreign task → 404,
//    unauthenticated → 401 on both new endpoints
//  - deleting a project removes its tasks (dashboard/board stay clean)
// Refuses to run in production; never prints cookie values.
if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to run against a production environment.');
  process.exit(1);
}

const BASE = process.env.API_URL || 'http://localhost:5000/api';
const stamp = Date.now();
const userA = { name: 'Dash A', email: `a-${stamp}@example.com`, password: 'test-password-123' };
const userB = { name: 'Dash B', email: `b-${stamp}@example.com`, password: 'test-password-123' };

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

  // Setup: user A + 2 projects; user B + 1 project (isolation checks).
  let r = await A.call('POST', '/auth/register', userA);
  allOk &= check('setup: user A registered', r.status === 201, `status=${r.status}`);

  r = await B.call('POST', '/auth/register', userB);
  allOk &= check('setup: user B registered', r.status === 201, `status=${r.status}`);

  r = await A.call('POST', '/projects', { name: 'Main Project' });
  const mainProject = r.data._id;

  r = await A.call('POST', '/projects', { name: 'Side Project' });
  const sideProject = r.data._id;

  r = await B.call('POST', '/projects', { name: 'Bravo Project' });
  const projectB = r.data._id;

  // Seed tasks: 2 todo, 1 in-progress, 1 completed (in creation order).
  const seed = [
    { title: 'Task one', status: 'todo' },
    { title: 'Task two', status: 'todo' },
    { title: 'Task three', status: 'in-progress' },
    { title: 'Task four', status: 'completed' },
  ];
  let firstTaskId;
  for (const t of seed) {
    r = await A.call('POST', '/tasks', { ...t, project: mainProject });
    if (!firstTaskId) firstTaskId = r.data._id;
  }
  allOk &= check('setup: seeded 4 tasks', !!firstTaskId);

  // Dashboard counts (fresh user: no history to confuse the numbers).
  r = await A.call('GET', '/dashboard');
  allOk &= check('dashboard returns 200', r.status === 200, `status=${r.status}`);
  allOk &= check('totalProjects = 2', r.data.totalProjects === 2, `got=${r.data.totalProjects}`);
  allOk &= check('totalTasks = 4', r.data.totalTasks === 4, `got=${r.data.totalTasks}`);
  allOk &= check('pendingTasks = 3 (todo + in-progress)', r.data.pendingTasks === 3, `got=${r.data.pendingTasks}`);
  allOk &= check('completedTasks = 1', r.data.completedTasks === 1, `got=${r.data.completedTasks}`);

  // Recent tasks: newest first, capped at 5, project populated.
  allOk &= check('recentTasks has 4 entries', r.data.recentTasks.length === 4, `count=${r.data.recentTasks.length}`);
  allOk &= check(
    'recentTasks newest first',
    r.data.recentTasks[0].title === 'Task four' && r.data.recentTasks[3].title === 'Task one'
  );
  allOk &= check(
    'recentTasks project populated',
    r.data.recentTasks[0].project?.name === 'Main Project'
  );

  // Per-user isolation: B's dashboard must not see A's data.
  r = await B.call('GET', '/dashboard');
  allOk &= check(
    'B dashboard is isolated',
    r.data.totalProjects === 1 && r.data.totalTasks === 0 && r.data.recentTasks.length === 0,
    `projects=${r.data.totalProjects} tasks=${r.data.totalTasks}`
  );

  // Kanban move: todo -> completed persists and dashboard reflects it.
  r = await A.call('PATCH', `/tasks/${firstTaskId}/status`, { status: 'completed' });
  allOk &= check(
    'PATCH status moves task',
    r.status === 200 && r.data.status === 'completed' && r.data.project?.name === 'Main Project',
    `status=${r.status} taskStatus=${r.data.status}`
  );

  r = await A.call('GET', `/tasks/${firstTaskId}`);
  allOk &= check('move persisted in MongoDB', r.data.status === 'completed', `status=${r.data.status}`);

  r = await A.call('GET', '/dashboard');
  allOk &= check(
    'dashboard reflects move (pending 2, completed 2)',
    r.data.pendingTasks === 2 && r.data.completedTasks === 2,
    `pending=${r.data.pendingTasks} completed=${r.data.completedTasks}`
  );

  // Status endpoint validation + ownership.
  r = await A.call('PATCH', `/tasks/${firstTaskId}/status`, {});
  allOk &= check('PATCH without status is 400', r.status === 400, `status=${r.status}`);

  r = await A.call('PATCH', `/tasks/${firstTaskId}/status`, { status: 'doing' });
  allOk &= check('PATCH with bad status is 400', r.status === 400, `status=${r.status}`);

  r = await A.call('PATCH', `/tasks/${firstTaskId}/status`, { status: 42 });
  allOk &= check('PATCH with numeric status is 400', r.status === 400, `status=${r.status}`);

  r = await B.call('PATCH', `/tasks/${firstTaskId}/status`, { status: 'todo' });
  allOk &= check('B cannot move A task (404)', r.status === 404, `status=${r.status}`);

  r = await A.call('PATCH', `/tasks/${firstTaskId}/status`, { status: 'todo', title: 'Hacked?', owner: 'x' });
  allOk &= check(
    'PATCH changes ONLY status',
    r.status === 200 && r.data.title === 'Task one' && r.data.status === 'todo',
    `title=${r.data.title}`
  );

  r = await A.call('PATCH', '/tasks/not-an-object-id/status', { status: 'todo' });
  allOk &= check('PATCH malformed id is 404, not 500', r.status === 404, `status=${r.status}`);

  // Unauthenticated on both new endpoints.
  r = await anon.call('GET', '/dashboard');
  allOk &= check('no cookie: dashboard is 401', r.status === 401, `status=${r.status}`);

  r = await anon.call('PATCH', `/tasks/${firstTaskId}/status`, { status: 'completed' });
  allOk &= check('no cookie: PATCH status is 401', r.status === 401, `status=${r.status}`);

  // Project delete cleans up its tasks.
  r = await A.call('POST', '/tasks', { title: 'Side task', project: sideProject });
  const sideTaskId = r.data._id;

  r = await A.call('DELETE', `/projects/${sideProject}`);
  allOk &= check('delete side project', r.status === 200, `status=${r.status}`);

  r = await A.call('GET', `/tasks/${sideTaskId}`);
  allOk &= check('tasks of deleted project are gone (404)', r.status === 404, `status=${r.status}`);

  r = await A.call('GET', '/dashboard');
  allOk &= check(
    'dashboard after cleanup (projects 1, tasks 4)',
    r.data.totalProjects === 1 && r.data.totalTasks === 4,
    `projects=${r.data.totalProjects} tasks=${r.data.totalTasks}`
  );

  console.log(allOk ? '\nALL CHECKS PASSED' : '\nSOME CHECKS FAILED');
  process.exit(allOk ? 0 : 1);
})().catch((err) => {
  console.error('Test crashed (is the backend running with a valid MONGODB_URI + JWT_SECRET?):', err.message);
  process.exit(1);
});
