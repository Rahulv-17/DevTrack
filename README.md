# DevTrack – Developer Project & Task Management System

DevTrack is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) application built for developers to organize projects, manage tasks with priorities and due dates, track work on an interactive Kanban board, and monitor progress from a live dashboard with strict per-user data isolation.

---

## 1. Problem Statement

Developers juggling multiple side projects, coursework, or sprint deliverables often rely on scattered notes or spreadsheets, making it hard to see overall progress, filter urgent tasks, or move work across workflow stages cleanly. DevTrack solves this by providing a focused, authenticated workspace where every user manages their own isolated projects, tasks, and Kanban board backed by MongoDB.

---

## 2. Features & Functionality

- **User Authentication & Session Handling**:
  - Registration and login with `bcryptjs` password hashing (10 salt rounds) and timing-safe unknown-email checks.
  - Stateless JWT (`HS256`, 7-day expiry) stored in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` outside `NODE_ENV=development`).
  - Automatic session restoration via `GET /api/auth/me` and 401 session-expiry handling in Axios.
- **Protected Routes & User-Specific Data Isolation**:
  - Frontend `ProtectedRoute` redirects unauthenticated users to `/login` and preserves the destination path.
  - Backend `protect` middleware verifies the cookie JWT on every protected API endpoint.
  - Every MongoDB query for projects, tasks, and dashboard stats is scoped to `req.user._id`, returning `404` for missing, malformed, or foreign-owned resource IDs so another user's IDs cannot be enumerated.
- **Dashboard & Live Statistics**:
  - Aggregates `totalProjects`, `totalTasks`, `pendingTasks` (`todo` + `in-progress`), `completedTasks`, and the 5 most recent tasks directly from MongoDB.
- **Project Management (CRUD)**:
  - Create, list, edit, and delete projects with status (`not-started`, `in-progress`, `completed`), start date, and deadline validation (`deadline >= startDate`).
  - Deleting a project cascades to delete all of its tasks so no orphaned records remain.
- **Task Management (CRUD), Search & Filtering**:
  - Create, list, edit, reassign across owned projects, and delete tasks with `status` (`todo`, `in-progress`, `completed`), `priority` (`low`, `medium`, `high`), and `dueDate`.
  - Debounced search across title and description (with RegExp escaping to prevent regex injection) combined with `project`, `status`, and `priority` filters.
- **Interactive Kanban Board**:
  - Three columns (`To Do`, `In Progress`, `Completed`) supporting HTML5 drag-and-drop as well as keyboard-accessible arrow buttons (`←` / `→`).
  - Optimistic per-task UI updates persisted via `PATCH /api/tasks/:id/status`, automatically reverting that task if the server update fails.
- **Security & Validation**:
  - `helmet` security headers, allowlisted `cors` with `credentials: true`, 100 KB JSON body limit, global JSON error/404 handlers, strict input type/length validation, and per-IP rate limiting.

---

## 3. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 5, React Router DOM 6, Axios, Tailwind CSS 3 |
| **Backend** | Node.js (v22), Express 4, Mongoose 8, JSON Web Token (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `cookie-parser`, `dotenv` |
| **Database** | MongoDB (Atlas or local MongoDB) |
| **Testing** | Node.js built-in test runner (`node:test`, `node:assert/strict`) + backend API verification scripts |

---

## 4. Application Architecture

```text
┌───────────────────────────┐         HTTP + Cookies          ┌───────────────────────────────┐
│   React + Vite Frontend   │  ─────────────────────────────▶ │   Express REST API (Node.js)  │
│  http://localhost:5173    │   Axios (withCredentials: true) │    http://localhost:5000      │
│                           │  ◀───────────────────────────── │                               │
│ - AuthContext (/auth/me)  │          JSON Responses         │ - Helmet, CORS, Rate Limiter  │
│ - ProtectedRoute          │                                 │ - JWT Cookie Auth (protect)   │
│ - Dashboard, Projects,    │                                 │ - Validators & Controllers    │
│   Tasks, Kanban Board     │                                 └───────────────┬───────────────┘
└───────────────────────────┘                                                 │
                                                                              │ Mongoose ODM
                                                                              ▼
                                                              ┌───────────────────────────────┐
                                                              │           MongoDB             │
                                                              │  Collections: users,          │
                                                              │  projects, tasks              │
                                                              └───────────────────────────────┘
```

### Request & Ownership Flow
1. Login/Register sets an `HttpOnly` JWT cookie (`token`).
2. Every protected API call passes through `protect` ([authMiddleware.js](backend/src/middleware/authMiddleware.js)), which verifies the `HS256` token and attaches `req.user`.
3. Controllers filter every query by `owner: req.user._id` and verify project ownership before creating or reassigning tasks.

---

## 5. Project Folder Structure

```text
DevTrack/
├── package.json                          # Root scripts (npm run dev, test, build)
├── scripts/
│   └── dev.js                            # Runs backend + frontend concurrently
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js                         # Env validation, DB connection, HTTP listen
│   ├── scripts/                          # Standalone API verification scripts
│   │   ├── test-auth.js
│   │   ├── test-projects.js
│   │   ├── test-tasks.js
│   │   └── test-dashboard-board.js
│   ├── tests/                            # Automated node:test suites
│   │   ├── unit.test.js                  # Validators, rate limiter, JWT cookie helpers
│   │   └── api.test.js                   # End-to-end REST + MongoDB integration suite
│   └── src/
│       ├── app.js                        # Express app factory (middleware, routes, errors)
│       ├── config/db.js                  # Mongoose connection helper
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── dashboardController.js
│       │   ├── projectController.js
│       │   └── taskController.js
│       ├── middleware/
│       │   ├── authMiddleware.js
│       │   └── rateLimit.js
│       ├── models/
│       │   ├── Project.js
│       │   ├── Task.js
│       │   └── User.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── dashboardRoutes.js
│       │   ├── projectRoutes.js
│       │   └── taskRoutes.js
│       └── utils/
│           ├── generateToken.js
│           └── validators.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── api/axiosInstance.js
        ├── context/AuthContext.jsx
        ├── components/
        │   ├── KanbanCard.jsx
        │   ├── KanbanColumn.jsx
        │   ├── Layout.jsx
        │   ├── Navbar.jsx
        │   ├── ProjectCard.jsx
        │   ├── ProjectForm.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── StatCard.jsx
        │   ├── TaskCard.jsx
        │   ├── TaskFilters.jsx
        │   └── TaskForm.jsx
        └── pages/
            ├── Board.jsx
            ├── Dashboard.jsx
            ├── Home.jsx
            ├── Login.jsx
            ├── ProjectCreate.jsx
            ├── ProjectEdit.jsx
            ├── Projects.jsx
            ├── Register.jsx
            ├── TaskCreate.jsx
            ├── TaskEdit.jsx
            └── Tasks.jsx
```

---

## 6. Installation Instructions

```bash
# 1. Clone the repository
git clone <your-repository-url>
cd DevTrack

# 2. Install dependencies for both backend and frontend
npm run install:all
```

*(Or install individually inside `backend/` and `frontend/` with `npm install`.)*

---

## 7. Environment Variable Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and fill in your values (never commit `.env`):

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/devtrack?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-strong-random-secret-at-least-32-chars
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

> **Note:** `backend/server.js` fails fast if `JWT_SECRET` is missing or left as the example placeholder, and enforces a minimum length of 32 characters when `NODE_ENV=production`.

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## 8. Running the Application

Start both the backend API (`http://localhost:5000`) and frontend Vite dev server (`http://localhost:5173`) together from the repository root with a single command:

```bash
npm run dev
```

*(Or run them in separate terminals if preferred: `cd backend && npm run dev` and `cd frontend && npm run dev`.)*

Verify the backend health endpoint:
```bash
curl http://localhost:5000/api/health
# Expected: { "status": "OK", "message": "DevTrack API is running", "database": "connected" }
```

Other root commands:
```bash
npm test    # Run backend unit + real-MongoDB integration tests
npm run build  # Build frontend for production
```

---

## 9. API Endpoint Overview

All endpoints except `/api/health`, `/api/auth/register`, `/api/auth/login`, and `/api/auth/logout` require a valid `token` HttpOnly cookie.

### Health
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server and MongoDB connection status |

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Body / Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | `{ name, email, password }` → `201` + sets `token` cookie |
| `POST` | `/api/auth/login` | Public | `{ email, password }` → `200` + sets `token` cookie |
| `POST` | `/api/auth/logout` | Public | Clears `token` cookie → `200` |
| `GET` | `/api/auth/me` | Private | Returns current user `{ _id, name, email }` |

### Dashboard (`/api/dashboard`)
| Method | Endpoint | Access | Response |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard` | Private | `{ totalProjects, totalTasks, pendingTasks, completedTasks, recentTasks }` |

### Projects (`/api/projects`)
| Method | Endpoint | Access | Body / Description |
| --- | --- | --- | --- |
| `GET` | `/api/projects` | Private | List current user's projects (newest first) |
| `POST` | `/api/projects` | Private | `{ name, description?, startDate?, deadline?, status? }` → `201` |
| `GET` | `/api/projects/:id` | Private | Get single owned project (`404` if missing/foreign/malformed) |
| `PUT` | `/api/projects/:id` | Private | Update allowed project fields (validates merged dates) |
| `DELETE` | `/api/projects/:id` | Private | Delete project and cascade-delete its tasks |

### Tasks (`/api/tasks`)
| Method | Endpoint | Access | Query / Body / Description |
| --- | --- | --- | --- |
| `GET` | `/api/tasks` | Private | Optional `?search=&project=&status=&priority=` (sorted by due date ascending, undated last) |
| `POST` | `/api/tasks` | Private | `{ title, project, description?, status?, priority?, dueDate? }` → `201` |
| `GET` | `/api/tasks/:id` | Private | Get single owned task with populated project name/status |
| `PUT` | `/api/tasks/:id` | Private | Update task fields (verifies ownership on project reassignment) |
| `PATCH` | `/api/tasks/:id/status` | Private | `{ status }` — updates only task status for Kanban moves |
| `DELETE` | `/api/tasks/:id` | Private | Delete owned task |

---

## 10. Screenshots

*Screenshots have not been captured yet because automated headless Chrome remote debugging was unavailable in the test environment. Once you walk through the running app at `http://localhost:5173`, add screenshots (e.g. under `docs/screenshots/`) for Login/Register, Dashboard, Projects, Tasks, and the Kanban Board here.*

---

## 11. Testing Instructions & Results

### Automated Tests (`node --test`)

Run all automated backend unit and real-MongoDB integration tests:

```bash
cd backend
npm test
```

Run suites individually:
```bash
npm run test:unit         # Pure unit tests (no DB required)
npm run test:integration  # Full Express + MongoDB Atlas integration suite
```

**Observed Automated Results (`npm test`):**
- **Unit tests (`tests/unit.test.js`)**: **7 / 7 passed**
  - `parseDate`, `validateRequiredText`, `validateDescription`, `validateEnum`, `escapeRegExp`
  - `rateLimit` middleware 429 enforcement & `Retry-After` header
  - JWT `HS256` cookie signing and clearing (`generateToken.js`)
- **Integration tests (`tests/api.test.js`, executed against live MongoDB Atlas)**: **2 / 2 suites passed**
  - User registration & validation (empty name, invalid email, short password, duplicate email)
  - Login, wrong password, tampered JWT rejection, logout, and `/api/auth/me` session restore
  - Protected route enforcement (`401` on `/dashboard`, `/projects`, `/tasks`)
  - Project CRUD, date validation, deadline clearing, and cascade task deletion
  - Task CRUD, defaults, project reassignment, Kanban `PATCH /api/tasks/:id/status`, and Dashboard stat synchronization
  - Search (`?search=` case-insensitive & regex-escaped) and multi-filter queries (`?project=`, `?status=`, `?priority=`)
  - Malformed JSON (`400`), malformed ObjectId (`404`), unknown API route (`404`), and per-IP login rate limiting (`429`)
  - Cross-user isolation between User A and User B across all read, create, update, filter, Kanban move, and delete paths

### Live Server API Verification Scripts

With `backend/server.js` running against MongoDB Atlas (`http://localhost:5000`), all four standalone verification scripts executed and passed:

```bash
node backend/scripts/test-auth.js
node backend/scripts/test-projects.js
node backend/scripts/test-tasks.js
node backend/scripts/test-dashboard-board.js
```

### Frontend Build & Browser Testing Status
- **Production build (`cd frontend && npm run build`)**: **Passed** (`vite build`, 117 modules transformed, zero errors/warnings).
- **Interactive UI / Browser E2E testing**: **Not yet executed in Chrome** (automated browser connection failed with `DevToolsActivePort` missing). Interactive browser walkthrough of forms, Kanban drag-and-drop, and mobile viewport layout should be performed manually at `http://localhost:5173`.

---

## 12. Known Limitations

- **In-memory rate limiting**: Rate-limit counters live in process memory (`Map`); restarting the Node process resets limits, and multi-instance deployments would need a shared store (e.g., Redis).
- **No automated frontend component/E2E test runner**: Automated tests cover the backend unit and API/MongoDB integration layers; frontend behavior is verified via Vite production build and manual browser testing.
- **No password reset or email verification flow**: Registration immediately issues a session cookie without email verification.
- **Kanban ordering**: Cards within a column follow the API's due-date/creation-date sort rather than custom manual intra-column ordering.

---

## 13. AI Development Experience & Code0 Documentation

> **Note:** Add your 3–5 genuine **Code0** development activities below before final submission (do not include fabricated entries). For each activity, document:
> - **Development task**
> - **How Code0 assisted**
> - **What I independently inspected or tested**
> - **Final outcome**

### Activity 1 – *(Replace with your genuine Code0 activity)*
- **Development task:** ...
- **How Code0 assisted:** ...
- **What I independently inspected or tested:** ...
- **Final outcome:** ...
