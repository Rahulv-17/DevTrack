const path = require('path');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { createApp } = require('../src/app');
const { clearRateLimits } = require('../src/middleware/rateLimit');
const User = require('../src/models/User');
const Project = require('../src/models/Project');
const Task = require('../src/models/Task');

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to run automated tests in production mode.');
}

function makeClient(baseUrl) {
  let cookie = '';
  return {
    get hasCookie() {
      return Boolean(cookie);
    },
    setRawCookie(val) {
      cookie = val;
    },
    clearCookie() {
      cookie = '';
    },
    async call(method, route, body, rawBody) {
      const headers = {};
      if (cookie) headers.Cookie = cookie;
      if (body !== undefined || rawBody !== undefined) {
        headers['Content-Type'] = 'application/json';
      }

      const res = await fetch(`${baseUrl}${route}`, {
        method,
        headers,
        body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
      });

      const setCookie = res.headers.get('set-cookie');
      if (setCookie) {
        const pair = setCookie.split(';')[0];
        if (pair.endsWith('=')) {
          cookie = '';
        } else {
          cookie = pair;
        }
      }

      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { raw: text };
      }
      return { status: res.status, data, setCookie };
    },
  };
}

describe('DevTrack API Integration Tests (Real MongoDB)', () => {
  let server;
  let baseUrl;
  const stamp = Date.now();
  const createdUserIds = [];

  before(async () => {
    assert.ok(process.env.MONGODB_URI, 'MONGODB_URI must be configured in backend/.env');
    assert.ok(process.env.JWT_SECRET, 'JWT_SECRET must be configured in backend/.env');

    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });
    clearRateLimits();
  });

  after(async () => {
    if (createdUserIds.length > 0 && mongoose.connection.readyState === 1) {
      await Task.deleteMany({ owner: { $in: createdUserIds } });
      await Project.deleteMany({ owner: { $in: createdUserIds } });
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

  it('covers registration, login/logout, protected routes, CRUD, Kanban, search/filter, validation, and user isolation', async () => {
    const clientA = makeClient(baseUrl);
    const clientB = makeClient(baseUrl);
    const anon = makeClient(baseUrl);

    const userA = {
      name: 'Alice Dev',
      email: `alice-${stamp}@example.com`,
      password: 'Password123!',
    };
    const userB = {
      name: 'Bob Dev',
      email: `bob-${stamp}@example.com`,
      password: 'Password456!',
    };

    // 1. User registration + validation
    let r = await clientA.call('POST', '/auth/register', {
      name: '',
      email: userA.email,
      password: userA.password,
    });
    assert.equal(r.status, 400);

    r = await clientA.call('POST', '/auth/register', {
      name: userA.name,
      email: 'not-an-email',
      password: userA.password,
    });
    assert.equal(r.status, 400);

    r = await clientA.call('POST', '/auth/register', {
      name: userA.name,
      email: userA.email,
      password: 'short',
    });
    assert.equal(r.status, 400);

    r = await clientA.call('POST', '/auth/register', userA);
    assert.equal(r.status, 201);
    assert.ok(r.setCookie && /HttpOnly/i.test(r.setCookie));
    assert.equal('password' in r.data, false);
    const userAId = r.data._id;
    createdUserIds.push(userAId);

    // Duplicate email rejected
    r = await anon.call('POST', '/auth/register', userA);
    assert.equal(r.status, 400);

    // Register User B
    r = await clientB.call('POST', '/auth/register', userB);
    assert.equal(r.status, 201);
    createdUserIds.push(r.data._id);

    // 2. Login & Logout + 3. Protected routes
    r = await anon.call('POST', '/auth/login', {
      email: userA.email,
      password: 'wrong-password',
    });
    assert.equal(r.status, 400);

    r = await anon.call('GET', '/auth/me');
    assert.equal(r.status, 401);

    // Tampered JWT cookie rejected
    const badClient = makeClient(baseUrl);
    badClient.setRawCookie('token=invalid.jwt.value');
    r = await badClient.call('GET', '/auth/me');
    assert.equal(r.status, 401);

    r = await clientA.call('GET', '/auth/me');
    assert.equal(r.status, 200);
    assert.equal(r.data.email, userA.email.toLowerCase());

    // Logout clears cookie & blocks /me
    r = await clientA.call('POST', '/auth/logout');
    assert.equal(r.status, 200);
    r = await clientA.call('GET', '/auth/me');
    assert.equal(r.status, 401);

    // Re-login
    r = await clientA.call('POST', '/auth/login', {
      email: userA.email,
      password: userA.password,
    });
    assert.equal(r.status, 200);
    assert.equal(r.data._id, userAId);

    // Protected routes reject unauthenticated access
    for (const [method, route, body] of [
      ['GET', '/dashboard'],
      ['GET', '/projects'],
      ['POST', '/projects', {}],
      ['GET', '/tasks'],
      ['POST', '/tasks', {}],
    ]) {
      r = await anon.call(method, route, body);
      assert.equal(r.status, 401, `${method} ${route} should require auth`);
    }

    // 4. Project CRUD + date clearing + cascade delete
    r = await clientA.call('POST', '/projects', {
      name: 'API Platform',
      description: 'Core REST backend',
      startDate: '2026-01-10',
      deadline: '2026-06-30',
      status: 'in-progress',
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.owner, userAId);
    const projectA1 = r.data._id;

    r = await clientA.call('POST', '/projects', {
      name: 'Frontend UI',
      status: 'not-started',
    });
    assert.equal(r.status, 201);
    const projectA2 = r.data._id;

    r = await clientB.call('POST', '/projects', { name: 'Bob Secret Project' });
    assert.equal(r.status, 201);
    const projectB = r.data._id;

    // Invalid project inputs
    r = await clientA.call('POST', '/projects', { description: 'missing name' });
    assert.equal(r.status, 400);
    r = await clientA.call('POST', '/projects', {
      name: 'Bad dates',
      startDate: '2026-05-01',
      deadline: '2026-04-01',
    });
    assert.equal(r.status, 400);

    // Edit project + clear deadline
    r = await clientA.call('PUT', `/projects/${projectA1}`, {
      name: 'API Platform v2',
      deadline: null,
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.name, 'API Platform v2');
    assert.equal(r.data.deadline, undefined);

    // 5. Task CRUD
    r = await clientA.call('POST', '/tasks', {
      title: 'Fix auth [regex] .* edge',
      description: 'Handle special characters cleanly',
      project: projectA1,
      priority: 'high',
      status: 'todo',
      dueDate: '2026-03-15',
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.project.name, 'API Platform v2');
    const task1 = r.data._id;

    r = await clientA.call('POST', '/tasks', {
      title: 'Build Kanban board',
      project: projectA2,
      priority: 'medium',
      status: 'in-progress',
    });
    assert.equal(r.status, 201);
    const task2 = r.data._id;

    r = await clientA.call('POST', '/tasks', {
      title: 'Deploy docs',
      project: projectA2,
      priority: 'low',
      status: 'completed',
    });
    assert.equal(r.status, 201);
    const task3 = r.data._id;

    // Update task + reassign project
    r = await clientA.call('PUT', `/tasks/${task2}`, {
      project: projectA1,
      priority: 'high',
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.project._id, projectA1);
    assert.equal(r.data.priority, 'high');

    // 6. Kanban status update + Dashboard reflection
    r = await clientA.call('GET', '/dashboard');
    assert.equal(r.status, 200);
    assert.equal(r.data.totalProjects, 2);
    assert.equal(r.data.totalTasks, 3);
    assert.equal(r.data.pendingTasks, 2);
    assert.equal(r.data.completedTasks, 1);

    r = await clientA.call('PATCH', `/tasks/${task1}/status`, { status: 'completed' });
    assert.equal(r.status, 200);
    assert.equal(r.data.status, 'completed');

    r = await clientA.call('GET', '/dashboard');
    assert.equal(r.data.pendingTasks, 1);
    assert.equal(r.data.completedTasks, 2);

    // 7. Search and filtering
    r = await clientA.call('GET', '/tasks?priority=high');
    assert.equal(r.status, 200);
    assert.equal(r.data.length, 2);

    r = await clientA.call('GET', `/tasks?project=${projectA2}&status=completed`);
    assert.equal(r.status, 200);
    assert.equal(r.data.length, 1);
    assert.equal(r.data[0]._id, task3);

    r = await clientA.call('GET', '/tasks?search=%5Bregex%5D');
    assert.equal(r.status, 200);
    assert.equal(r.data.length, 1);
    assert.equal(r.data[0]._id, task1);

    r = await clientA.call('GET', '/tasks?search=.*');
    assert.equal(r.status, 200);
    assert.equal(r.data.length, 1);
    assert.equal(r.data[0]._id, task1);

    // 8. Invalid inputs & API errors
    r = await clientA.call('POST', '/projects', undefined, '{bad-json');
    assert.equal(r.status, 400);
    assert.equal(r.data.message, 'Invalid JSON payload');

    r = await clientA.call('GET', '/unknown-endpoint');
    assert.equal(r.status, 404);
    assert.equal(r.data.message, 'Route not found');

    r = await clientA.call('GET', '/projects/not-an-object-id');
    assert.equal(r.status, 404);

    r = await clientA.call('PATCH', `/tasks/${task1}/status`, { status: 'invalid' });
    assert.equal(r.status, 400);

    // 9. User-specific data isolation
    r = await clientB.call('GET', '/projects');
    assert.equal(r.status, 200);
    assert.equal(r.data.length, 1);
    assert.equal(r.data[0]._id, projectB);

    r = await clientB.call('GET', `/projects/${projectA1}`);
    assert.equal(r.status, 404);
    r = await clientB.call('PUT', `/projects/${projectA1}`, { name: 'Stolen' });
    assert.equal(r.status, 404);
    r = await clientB.call('DELETE', `/projects/${projectA1}`);
    assert.equal(r.status, 404);

    r = await clientB.call('POST', '/tasks', { title: 'Sneaky', project: projectA1 });
    assert.equal(r.status, 404);
    r = await clientB.call('GET', `/tasks/${task1}`);
    assert.equal(r.status, 404);
    r = await clientB.call('PUT', `/tasks/${task1}`, { title: 'Stolen' });
    assert.equal(r.status, 404);
    r = await clientB.call('PATCH', `/tasks/${task1}/status`, { status: 'todo' });
    assert.equal(r.status, 404);
    r = await clientB.call('DELETE', `/tasks/${task1}`);
    assert.equal(r.status, 404);
    r = await clientB.call('GET', `/tasks?project=${projectA1}`);
    assert.equal(r.status, 404);

    // Delete project cascades to its tasks
    r = await clientA.call('DELETE', `/projects/${projectA1}`);
    assert.equal(r.status, 200);
    r = await clientA.call('GET', `/tasks/${task1}`);
    assert.equal(r.status, 404);

    // Delete remaining task directly
    r = await clientA.call('DELETE', `/tasks/${task3}`);
    assert.equal(r.status, 200);
    r = await clientA.call('GET', `/tasks/${task3}`);
    assert.equal(r.status, 404);
  });

  it('enforces per-IP rate limiting on login', async () => {
    clearRateLimits();
    const client = makeClient(baseUrl);
    for (let i = 0; i < 50; i++) {
      const r = await client.call('POST', '/auth/login', {
        email: `rate-${stamp}@example.com`,
        password: '',
      });
      assert.equal(r.status, 400);
    }
    const blocked = await client.call('POST', '/auth/login', {
      email: `rate-${stamp}@example.com`,
      password: '',
    });
    assert.equal(blocked.status, 429);
    clearRateLimits();
  });
});
