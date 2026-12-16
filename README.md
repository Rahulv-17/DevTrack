# DevTrack – Developer Project & Task Management System

DevTrack is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) application built for developers to organize projects, manage tasks with priorities and due dates, track work on an interactive Kanban board, and monitor progress from a live dashboard with strict per-user data isolation.

### Live Deployment
- **Frontend (Vercel + Custom Domain):** [https://devtrack.rahulvaddi.me](https://devtrack.rahulvaddi.me) *(Fallback: [https://devtrack-neon-iota.vercel.app](https://devtrack-neon-iota.vercel.app))*
- **Backend API (Render):** [https://devtrack-7li9.onrender.com/api/health](https://devtrack-7li9.onrender.com/api/health) *(Note: Render free-tier instances sleep after inactivity; the first request after idle may take ~30–50s to wake up.)*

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
├── docs/
│   └── screenshots/                      # UI screenshots for README documentation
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
    ├── vercel.json                       # SPA client-side routing rewrite for Vercel
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── api/axiosInstance.js
        ├── context/AuthContext.jsx
        ├── components/
        │   ├── Icons.jsx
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
VITE_API_URL=/api
```

In development, Vite proxies `/api` to `http://localhost:5000` (same-origin, avoiding CORS issues across ports). If you deploy the frontend separately from the backend, set `VITE_API_URL` to your deployed backend URL (and add your frontend origin to `CORS_ORIGIN` in `backend/.env`).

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

### Production Deployment (Render + Vercel + Namecheap Domain)

- **Live Frontend:** [https://devtrack.rahulvaddi.me](https://devtrack.rahulvaddi.me) (Vercel, custom subdomain via Namecheap DNS)
- **Live Backend API:** [https://devtrack-7li9.onrender.com](https://devtrack-7li9.onrender.com) (Render Web Service connected to MongoDB Atlas)

1. **Deploy Backend on Render (Web Service)**:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Environment Variables**:
     - `NODE_ENV=production`
     - `MONGODB_URI=<your-atlas-uri>` (ensure Render's outbound IPs or `0.0.0.0/0` are allowed in Atlas Network Access)
     - `JWT_SECRET=<random-secret-at-least-32-chars>`
     - `CORS_ORIGIN=https://yourdomain.com,https://www.yourdomain.com,https://your-app.vercel.app`
     - `COOKIE_SAME_SITE=none` *(default in production; works across `vercel.app` and `onrender.com` as well as custom domains over HTTPS)*
   - Attach your API subdomain (e.g., `api.yourdomain.com`) in Render **Settings → Custom Domains**.

2. **Deploy Frontend on Vercel**:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite` (`Build Command`: `npm run build`, `Output Directory`: `dist`)
   - **SPA Routing**: Handled automatically by `frontend/vercel.json`.
   - **Environment Variable**:
     - `VITE_API_URL=https://api.yourdomain.com/api` *(or your `https://<service>.onrender.com/api` URL)*
   - Attach your root/www domain (e.g., `yourdomain.com`, `www.yourdomain.com`) in Vercel **Project Settings → Domains**.

3. **Configure Namecheap DNS**:
   - In Namecheap **Domain List → Manage → Advanced DNS**, add the exact `A` / `CNAME` records shown in your **Vercel** domain verification panel for `@` / `www`, and the exact `CNAME` record shown in your **Render** custom domain panel for `api`.
   - Wait for SSL certificates on both Vercel and Render to become active before testing login/registration over HTTPS.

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

### Landing Page & Sign In
| Landing Home | Sign In |
| --- | --- |
| ![DevTrack Home](docs/screenshots/home.png) | ![DevTrack Login](docs/screenshots/login.png) |

### Bento Workspace Dashboard
![DevTrack Dashboard](docs/screenshots/dashboard.png)

### Projects Management
![DevTrack Projects](docs/screenshots/projects.png)

### Tasks Search & Filtering
![DevTrack Tasks](docs/screenshots/tasks.png)

### Kanban Board
![DevTrack Kanban Board](docs/screenshots/board.png)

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
- **Production build (`npm run build`)**: **Passed** (`vite build`, 117 modules transformed, zero errors/warnings).
- **Rendered UI verification (`headless Chrome` against `http://localhost:5173` + MongoDB Atlas)**: Verified rendering, session cookie authentication, and live MongoDB data display across `/`, `/login`, `/dashboard`, `/projects`, `/tasks`, and `/board` (screenshots in Section 10). Interactive drag-and-drop and mobile drawer behavior can also be checked manually at `http://localhost:5173`.

---

## 12. Known Limitations

- **In-memory rate limiting**: Rate-limit counters live in process memory (`Map`); restarting the Node process resets limits, and multi-instance deployments would need a shared store (e.g., Redis).
- **No automated frontend component/E2E test runner**: Automated tests cover the backend unit and API/MongoDB integration layers; frontend behavior is verified via Vite production build and manual browser testing.
- **No password reset or email verification flow**: Registration immediately issues a session cookie without email verification.
- **Kanban ordering**: Cards within a column follow the API's due-date/creation-date sort rather than custom manual intra-column ordering.

---

## 13. AI Development Experience – Code0

### Overview

Code0 was used as an AI-assisted development tool during the development of DevTrack, a Developer Project and Task Management System built using the MERN stack.

It assisted with project scaffolding, backend API development, authentication, frontend implementation, validation, debugging, and testing. Code0 helped accelerate repetitive development tasks and provided implementation suggestions, while all generated code was reviewed and tested during development with particular attention to API behaviour, input validation, authentication, and data ownership.

### Development Activities Using Code0

| Development Task | How Code0 Assisted | What I Independently Inspected or Tested | Final Outcome |
|---|---|---|---|
| **1. Project Scaffolding** | Assisted in generating the initial React, Vite, Tailwind CSS, Node.js, and Express project structure, configuration files, dependencies, and MongoDB connection setup. | Inspected the generated folder structure and verified application startup and frontend build behaviour (`vite build`). | Established the initial full-stack MERN application structure. |
| **2. User Authentication** | Assisted in implementing registration, login, password hashing with `bcryptjs`, JWT-based authentication using `HttpOnly` cookies, protected routes, and input validation. | Tested authentication validation, unauthorized requests, invalid tokens, and logout behaviour using backend test harnesses. | Working cookie-based JWT auth flow with protected route enforcement. |
| **3. Project Management APIs** | Assisted in developing the `Project` model, Express routes, and CRUD controllers, including ownership checks so users can access only their own projects. | Tested project creation, listing, updating, deletion, invalid IDs, and cross-user ownership restrictions using backend test harnesses. | User-isolated Project CRUD APIs with cascade task cleanup on deletion. |
| **4. Task Management and Search** | Assisted in implementing task CRUD operations, status and priority validation, project association, search, filtering, and user-specific access restrictions. | Tested validation failures, search behaviour, query filters, unauthorized requests, and cross-user access restrictions using backend test harnesses. | User-isolated Task CRUD, search, and filter endpoints verified against API tests. |
| **5. Dashboard and Kanban Board** | Assisted in implementing dashboard statistics APIs, recent task queries, Kanban board functionality, task status updates, drag-and-drop interactions, and frontend loading and error states. | Verified the frontend build and reviewed the backend test results and implementation (`GET /api/dashboard` and `PATCH /api/tasks/:id/status`). | Functional Dashboard and Kanban Board wired to MongoDB-backed APIs. |

### Development Reflection

Using Code0 helped accelerate DevTrack development by reducing repetitive coding work and providing implementation assistance across both frontend and backend components. It was particularly useful for generating API controllers, implementing authentication logic, structuring React components, and identifying potential security and validation issues.

The development process also highlighted the importance of reviewing AI-generated code rather than accepting it blindly. Generated implementations were checked through code inspection, build commands, and backend test harnesses—catching issues such as duplicate dependencies, double rate-limit registration, and optimistic UI rollback edge cases during subsequent review. This experience showed how AI coding tools can improve developer productivity while keeping architecture decisions, debugging, and verification under human supervision.

### Testing and Verification Status (Code0 vs. Final Verification)

During Code0-assisted development, backend test harnesses and the frontend build were used to verify authentication, input validation, API access restrictions, and project/task ownership checks, while live MongoDB integration and end-to-end workflows remained pending. Subsequently, live MongoDB Atlas integration (`npm test`: 9/9 passed), all four live backend verification scripts, and headless Chrome screenshot verification across all primary views passed.
