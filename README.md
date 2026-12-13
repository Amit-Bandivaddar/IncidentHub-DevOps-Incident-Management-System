# IncidentHub — DevOps Incident Management System

IncidentHub is a full-stack web application that gives software development and operations teams one place to report, assign, investigate, track, and resolve technical incidents. Every incident carries a severity and a status, can be assigned to a developer, collects investigation comments, and keeps a complete activity history, so the whole team works from the same, always-current picture instead of scattered chats and tickets.

The application supports two roles — **Admin** and **Developer** — with role-based access enforced on the server. It is built with the MERN stack: **MongoDB**, **Express.js**, **React.js**, and **Node.js**.

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Key Features](#key-features)
3. [Roles and Permissions](#roles-and-permissions)
4. [Technology Stack](#technology-stack)
5. [Project Architecture and Request Flow](#project-architecture-and-request-flow)
6. [Database Collections](#database-collections)
7. [Project Folder Structure](#project-folder-structure)
8. [Installation and Setup (Windows)](#installation-and-setup-windows)
9. [Environment Variables](#environment-variables)
10. [How to Run](#how-to-run)
11. [API Endpoint Overview](#api-endpoint-overview)
12. [Screenshots](#screenshots)
13. [CodeZero Usage and Development Documentation](#codezero-usage-and-development-documentation)

---

## Problem Statement

When production systems fail, the work is spread across calls, chat threads, and personal notes. Nobody can quickly answer basic questions: *What's open right now? How severe is it? Who owns it? What was tried? What happened?*

IncidentHub solves this by providing a centralised incident lifecycle:

- **Report** an incident with a title, description, and severity (Low, Medium, High, Critical).
- **Assign** it to a developer so ownership is unambiguous.
- **Investigate** it in one place — comments capture the investigation as it happens, and every action is written to an activity history.
- **Track** it through a fixed status workflow (Open → Investigating → Resolved → Closed), with the transition rules enforced by the server, not just hidden in the UI.
- **Resolve** it with confidence: only Admins can close a resolved incident or reopen a closed one.

Developers only ever see incidents they created or are assigned to; Admins see the whole system. That scoping is applied on the backend for every list, statistic, comment, and activity request.

---

## Key Features

- **Authentication and roles** — register (public registration always creates a Developer account), log in with email/password, and receive a JWT (1-day expiry) that is sent as a `Bearer` token on every protected request. Passwords are hashed with bcryptjs and are never returned by the API.
- **Dashboard** — statistic cards (Total, Open, Investigating, Resolved, Critical) plus the five most recent incidents (title, severity, status, assigned developer, created date). Counts are scoped per role by the backend.
- **Incident management** — create, list, view details, edit title/description/severity, and (Admin only) soft-delete an incident.
- **Search and filters** — the incident list filters by free-text search (title/description) and by status and severity.
- **Role-based status workflow** — server-enforced transitions (see [Roles and Permissions](#roles-and-permissions)); invalid transitions return HTTP 400, role-forbidden transitions return HTTP 403, and a rejected request changes nothing.
- **Assignment (Admin only)** — assign or reassign an incident to an active Developer; the UI offers this only while an incident is Open or Investigating, and the assigned developer's name and email stay visible for every status.
- **Investigation comments** — embedded in the incident document for the current version; only the creator, the assignee, or an Admin can comment.
- **Activity history** — a separate audit collection records creations, updates, status changes (`STATUS_CHANGED` with messages such as “Admin closed the incident”), assignments, comments, and deletions.
- **Soft deletion** — incidents are flagged `isDeleted` instead of being removed, so history is preserved.
- **Professional, responsive UI** — sidebar navigation, statistic cards, tables with severity/status badges, loading/empty/error states, confirmation dialogs for closing/reopening, and a mobile-friendly layout.

---

## Roles and Permissions

Two roles exist: `Admin` and `Developer`. Public registration always creates a **Developer**; there is no public Admin registration.

| Capability | Admin | Developer |
|---|---|---|
| View incidents | All incidents | Only incidents they created or are assigned to |
| Dashboard statistics | Global counts | Counts scoped to their own/assigned incidents |
| Create incident | ✅ | ✅ |
| Edit title / description / severity | ✅ (any incident) | ✅ only own or assigned incidents |
| Assign incident to a developer | ✅ | ❌ (403) |
| List developers (for assignment) | ✅ | ❌ (403) |
| Add comment | ✅ | ✅ only on own or assigned incidents |
| View activity history | ✅ | ✅ only on own or assigned incidents |
| Delete incident (soft delete) | ✅ | ❌ (403) |

**Status transition matrix (enforced on the server):**

| Transition | Developer | Admin |
|---|---|---|
| Open → Investigating | Allowed | Allowed |
| Investigating → Resolved | Allowed | Allowed |
| Resolved → Closed | Forbidden (403) | Allowed |
| Closed → Open (reopen) | Forbidden (403) | Allowed |

Any other status change (for example Open → Resolved, or Closed → Investigating) is invalid and returns HTTP 400. The frontend mirrors these rules — it only offers the permitted next status, asks for confirmation before closing or reopening, and shows a read-only status section to a Developer viewing a Resolved or Closed incident — but the backend is always the authority, so direct API requests that break the rules are still rejected.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Database | MongoDB (via Mongoose ODM) |
| Backend runtime | Node.js (ES modules) |
| Backend framework | Express.js |
| Password hashing | bcryptjs |
| Authentication | JSON Web Tokens (`jsonwebtoken`), `Authorization: Bearer <token>` |
| Input validation | Joi (available in the backend; controllers also validate required fields) |
| Security middleware | Helmet, CORS, express-rate-limit |
| Frontend | React (JavaScript, no TypeScript) |
| Frontend tooling / routing / HTTP | Vite, React Router, Axios |
| Dev tooling | Nodemon (backend hot-reload), concurrently (run both apps from the root) |

A note for Windows users: `bcryptjs` is used instead of the native `bcrypt` package, so installation needs no C++ build tools.

---

## Project Architecture and Request Flow

The project is a three-part monorepo-style layout: a root `package.json` that orchestrates both apps, a `backend/` Express API, and a `frontend/` React + Vite single-page application.

**Backend (layered Express API)**

```
HTTP request
  → CORS / Helmet / JSON parsing / rate limiting        (app.js)
  → Route            (/api/incidents, /api/auth, …)
  → Auth middleware  (verify JWT, load user → req.user)
  → Role middleware  (authorize('Admin') where required)
  → Controller       (authorization checks, transition rules, queries)
  → Service helper   (logActivity → IncidentActivity collection)
  → Mongoose model   → MongoDB
  → JSON response    ({ success: true, … } or { error: "…" } via the central error handler)
```

- `backend/src/routes/` — one router per resource; incident routes apply authentication to the whole router, and Admin-only operations additionally apply the role middleware.
- `backend/src/controllers/` — the business logic: ownership/assignment checks, the status transition matrix, and response shaping.
- `backend/src/models/` — Mongoose schemas for `User`, `Incident`, and `IncidentActivity`.
- `backend/src/middlewares/` — JWT authentication, role authorization, and the centralised error handler (mounted last in `app.js`, returning `{ error: message }` with the proper HTTP status).
- `backend/src/utils/` — `ApiError` (typed HTTP errors), `logActivity` (audit writes), and password hash/compare helpers.
- `backend/src/config/` — environment configuration and the MongoDB connection.

**Frontend (React SPA)**

The app is organised around an `AuthContext` (user + token persisted in `localStorage`), a shared Axios instance in `services/api.js` whose interceptor attaches the JWT to every request and unwraps the backend's `{ success, … }` envelope, React Router routes guarded by a `ProtectedRoute` component inside a sidebar `Layout`, and page components for Login, Register, Dashboard, Incident List, Create Incident, Incident Detail, and a 404 page. Components are intentionally small and reusable (`Sidebar`, `StatCard`, `IncidentTable`, `Layout`, `ProtectedRoute`).

One implementation detail worth knowing: the backend intentionally has **no** `GET /api/incidents/:id` endpoint. The incident detail page therefore loads `GET /api/incidents` (which the backend already scopes to what the user may see) and selects the requested incident client-side, then loads its comments (embedded in the incident) and its activity history from `GET /api/activities/:id`.

---

## Database Collections

MongoDB stores three collections through Mongoose models in `backend/src/models/`.

### `users`
Accounts for authentication and roles.

| Field | Type | Notes |
|---|---|---|
| `name` | String | Required |
| `email` | String | Required, unique, lower-cased |
| `password` | String (hash) | Required, minimum 8 characters, `select: false` (never returned) |
| `role` | `Admin` \| `Developer` | Default `Developer`; public registration always creates a Developer |
| `isActive` | Boolean | Default `true`; inactive accounts cannot log in |
| `createdAt` / `updatedAt` | Date | Managed by Mongoose timestamps |

### `incidents`
The core collection. Queries exclude soft-deleted records (`isDeleted: false`) and, for Developers, scope results to `createdBy`/`assignedTo`.

| Field | Type | Notes |
|---|---|---|
| `title`, `description` | String | Required |
| `severity` | `Low` \| `Medium` \| `High` \| `Critical` | Default `Medium` |
| `status` | `Open` \| `Investigating` \| `Resolved` \| `Closed` | Default `Open`; transitions validated in the controller |
| `createdBy` | ObjectId → `users` | Required; the incident's creator |
| `assignedTo` | ObjectId → `users` (nullable) | The responsible Developer |
| `comments` | Embedded array | `{ user, message, createdAt }` — kept embedded for this version |
| `isDeleted` | Boolean | Soft-delete flag, default `false` |
| `createdAt` / `updatedAt` | Date | Managed by Mongoose timestamps |

### `incidentactivities`
Immutable audit trail, one document per meaningful action (`CREATED`, `UPDATED`, `STATUS_CHANGED`, `ASSIGNED`, `COMMENTED`, `DELETED`).

| Field | Type | Notes |
|---|---|---|
| `incident` | ObjectId → `incidents` | Required |
| `performedBy` | ObjectId → `users` | Required; populated with name/email on read |
| `action` | String | Machine-readable action type |
| `details` | String | Human-readable detail, e.g. “Status changed from Open to Investigating” |
| `createdAt` | Date | Timestamp |

---

## Project Folder Structure

```
IncidentHub/
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── index.js                 # Server entry point (connects DB, listens)
│       ├── app.js                   # Express app: middleware, routes, error handler
│       ├── config/
│       │   ├── env.js               # Environment variables (dotenv)
│       │   └── db.js                # MongoDB connection (Mongoose)
│       ├── models/
│       │   ├── User.js
│       │   ├── Incident.js
│       │   └── IncidentActivity.js
│       ├── routes/
│       │   ├── health.js  auth.js  incidents.js
│       │   ├── users.js   dashboard.js  activities.js
│       ├── controllers/
│       │   ├── authController.js  incidentController.js
│       │   ├── userController.js  dashboardController.js  activityController.js
│       ├── middlewares/             # auth.js, authMiddleware.js, authorize.js, errorHandler.js
│       └── utils/                   # ApiError.js, logActivity.js, password.js
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx  App.jsx  index.css
│       ├── services/api.js          # Axios instance (JWT interceptor)
│       ├── context/AuthContext.jsx  # Auth state + localStorage persistence
│       ├── components/              # Layout, Sidebar, ProtectedRoute, StatCard, IncidentTable
│       └── pages/                   # Login, Register, Dashboard, IncidentList,
│                                    # CreateIncident, IncidentDetail, NotFound
├── package.json                     # Root scripts (concurrently)
├── .gitignore
└── README.md
```

---

## Installation and Setup (Windows)

**Prerequisites**

- Windows 10/11 with PowerShell
- Node.js 18 or later (includes npm) — verify with `node --version`
- MongoDB running locally (default `mongodb://localhost:27017`), **or** a MongoDB Atlas connection string

**1. Clone the repository and open it in PowerShell**

```powershell
git clone <repository-url>
cd IncidentHub
```

**2. Install dependencies** (root, backend, then frontend):

```powershell
npm install
cd backend; npm install; cd ..
cd frontend; npm install; cd ..
```

**3. Create the backend environment file** (see the next section):

```powershell
Copy-Item backend\.env.example backend\.env
```

Then edit `backend\.env` and set a strong `JWT_SECRET` before running the app. Never commit `.env` — the root `.gitignore` already excludes it.

---

## Environment Variables

The backend reads configuration from `backend\.env` through `dotenv` (see `backend/src/config/env.js`). Copy `backend\.env.example` to `backend\.env` and fill in your own values. **Never commit real secrets** — the example below uses placeholders only:

```ini
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/incidenthub
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_ORIGIN=http://localhost:5173
```

| Variable | Purpose | Default if unset |
|---|---|---|
| `PORT` | Backend listening port | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/incidenthub` |
| `JWT_SECRET` | Secret used to sign/verify tokens — **always set your own** | `change_me` (insecure; for local fallback only) |
| `CLIENT_ORIGIN` | Frontend origin allowed by CORS | `http://localhost:5173` |

> ⚠️ Before sharing this repository, make sure `backend\.env.example` itself contains only placeholder values (such as the ones above) and no real secret.

---

## How to Run

All commands below are run from the **project root** in PowerShell.

**Run backend and frontend together (development):**

```powershell
npm run dev
```

This uses `concurrently` to start the backend with Nodemon (`backend`, port 5000, auto-reload) and the frontend with the Vite dev server (`http://localhost:5173`).

**Run them separately:**

```powershell
npm run start:backend    # backend only, with Nodemon
npm run start:frontend   # frontend only (Vite)
```

**Verify the backend is up:**

```powershell
Invoke-RestMethod http://localhost:5000/api/health
# → { "status": "OK" }
```

**Production-style run:**

```powershell
npm run build            # builds the React frontend into frontend\dist
npm start                # starts the backend with plain Node (no reload)
```

**Useful scripts**

| Command | Where | Description |
|---|---|---|
| `npm run dev` | Root | Backend + frontend together (concurrently) |
| `npm run start:backend` / `npm run start:frontend` | Root | Either app on its own |
| `npm run build` | Root / `frontend` | Production build of the React app |
| `npm start` | Root / `backend` | Backend in production mode (`node src/index.js`) |
| `npm run dev` | `backend` | Backend with Nodemon auto-reload |

There is currently no automated backend test suite in this project; verification has been done with live API checks against a running backend and the frontend production build.

---

## API Endpoint Overview

Base URL: `http://localhost:5000/api`. Protected endpoints require the header `Authorization: Bearer <token>`. Successful responses use `{ success: true, … }`; errors return `{ error: "message" }` with the appropriate HTTP status (400 validation/invalid transition, 401 unauthenticated, 403 forbidden, 404 not found, 409 duplicate email).

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Health check → `{ "status": "OK" }` |
| `POST` | `/auth/register` | Public | Register a new **Developer** account |
| `POST` | `/auth/login` | Public | Log in → returns `{ token, user }` |
| `GET` | `/auth/me` | Bearer | Current user profile |
| `GET` | `/dashboard/stats` | Bearer | `{ total, open, investigating, resolved, critical }` counts (role-scoped) |
| `GET` | `/incidents` | Bearer | List incidents visible to the user (Admin: all; Developer: own/assigned), newest first |
| `POST` | `/incidents` | Bearer | Create an incident (`title`, `description`, `severity`) |
| `PATCH` | `/incidents/:id` | Bearer | Update title/description/severity and/or status (transition rules enforced; see matrix above) |
| `PATCH` | `/incidents/:id/assign` | Admin | Assign to a developer — body `{ "developerId": "…" }` |
| `POST` | `/incidents/:id/comments` | Bearer | Add a comment — body `{ "message": "…" }` |
| `DELETE` | `/incidents/:id` | Admin | Soft-delete an incident (`isDeleted = true`) |
| `GET` | `/users/developers` | Admin | Active developers (`name`, `email`) for the assignment dropdown |
| `GET` | `/activities/:id` | Bearer | Activity history for one incident (Admin, creator, or assignee) |

Note: there is no `GET /incidents/:id` endpoint — the detail page selects the incident from `GET /incidents` and loads comments/activity separately (see [Architecture](#project-architecture-and-request-flow)).

---

## Screenshots

> Placeholder screenshots — replace each path with a real capture of the running app, e.g. by saving images under a `docs/screenshots/` folder.

| Screen | Placeholder |
|---|---|
| Login page | ![Login](docs/screenshots/login.png) |
| Dashboard (statistics + recent incidents) | ![Dashboard](docs/screenshots/dashboard.png) |
| Incident list with search and filters | ![Incident list](docs/screenshots/incident-list.png) |
| Create incident form | ![Create incident](docs/screenshots/create-incident.png) |
| Incident detail — status workflow, assignment, comments, activity | ![Incident detail](docs/screenshots/incident-detail.png) |

---

## CodeZero Usage and Development Documentation

This project was developed and reviewed with **CodeZero**, the AI-assisted development environment used for this workspace. CodeZero keeps the human in control of significant changes: feature work is described, inspected against the existing code, written up as a short plan, and **approved by a person before any code is edited**. Tasks are then implemented one at a time and verified with real evidence (builds and live API checks) rather than assumed success.

How that played out on IncidentHub:

- **Architecture first** — the folder structure, Mongoose schemas, REST API, and role/authorization matrix were designed and reviewed before implementation.
- **Iterative phases** — project scaffolding, backend, frontend, and the role-based status-transition feature were each built and verified in stages, reusing existing controllers, routes, middleware, and UI components instead of replacing working code.
- **Rules enforced in code, not just described** — for example, the status transition matrix lives in the incident update controller, so permissions hold even for direct API calls outside the UI.
- **Honest verification** — changes were checked with the frontend production build (`npm run build`), backend syntax checks, and scripted live API tests for both Admin and Developer accounts; anything not actually executed is reported as such.

For reviewers: start with [Roles and Permissions](#roles-and-permissions) and [API Endpoint Overview](#api-endpoint-overview) for the functional contract, then [Project Folder Structure](#project-folder-structure) to navigate the code. Backend entry points are `backend/src/index.js` and `backend/src/app.js`; frontend entry points are `frontend/src/main.jsx` and `frontend/src/App.jsx`.
