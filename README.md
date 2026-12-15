# DevTrack

Developer Project and Task Management System — a MERN stack app.
React + Vite + Tailwind CSS frontend, Node + Express + MongoDB (Mongoose) backend,
JWT + bcrypt auth, Axios + React Router on the client.

This step is the scaffold only: folder structures, dependencies, env config, a
MongoDB connection, a basic working frontend shell, and an Express server.
Features (registration/login, dashboard, project & task CRUD, Kanban board,
search/filtering) come next.

## Structure

```
DevTrack/
├── backend/            Node + Express API (simple MVC)
│   ├── server.js       Entry point: middleware, DB connect, routes, listen
│   ├── src/
│   │   ├── config/     db.js — Mongoose connection to MongoDB Atlas
│   │   ├── models/     User.js — Mongoose schema placeholder
│   │   ├── routes/     authRoutes.js — auth route stubs
│   │   └── controllers/ (stubs for later feature steps)
│   └── .env.example    Copy to .env and fill in your Atlas URI
└── frontend/           React + Vite + Tailwind
    ├── index.html      Vite entry page
    ├── tailwind.config.js / postcss.config.js
    └── src/
        ├── main.jsx          Root render + BrowserRouter
        ├── App.jsx           Route definitions
        ├── index.css         Tailwind directives
        ├── api/axiosInstance.js  Axios instance (JWT header interceptor)
        ├── context/AuthContext.jsx  Auth state stub
        ├── components/       Layout.jsx, Navbar.jsx (reusable)
        └── pages/            Home.jsx, Login.jsx, Register.jsx (shells)
```

## Setup

### 1. Environment variables

Backend — copy the example and set your MongoDB Atlas URI:

```
cd backend
copy .env.example .env
```

`.env` needs `PORT=5000`, `MONGODB_URI` (your Atlas connection string),
and `JWT_SECRET`.

Frontend — `frontend/.env` is already set:

```
VITE_API_URL=http://localhost:5000/api
```

### 2. Install dependencies

```
cd backend && npm install
cd frontend && npm install
```

### 3. Run (two terminals)

```
cd backend && npm run dev     # Express on http://localhost:5000 (nodemon)
cd frontend && npm run dev    # Vite on http://localhost:5173
```

The backend needs a reachable MongoDB — until `MONGODB_URI` in `backend/.env`
points at a real Atlas cluster, it will stop with a connection error. Once it
does connect you'll see `MongoDB Connected: ...`, and `GET /api/health`
returns `{ "status": "OK" }`.

The Vite dev server proxies `/api` to `http://localhost:5000`, so the
frontend can call the API same-origin in development.

## Next steps (not in this scaffold)

1. User registration and login (auth controllers + JWT + bcrypt)
2. Dashboard
3. Project CRUD
4. Task CRUD
5. Kanban board
6. Task search and filtering
