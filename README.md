# ResolveIt: Smart Issue Tracking & Resolution Platform

**Report. Track. Resolve.**

ResolveIt is a MERN-stack web application where users report issues and follow their progress, while administrators assign, prioritise and resolve them, and monitor how quickly problems get fixed.

- **Repository:** https://github.com/Sanskriti0109/resolveit-smart-issue-tracker  <!-- replace with the real link after you push -->
- **Live demo:** _not deployed_ <!-- replace if you deploy -->

## Problem statement

Teams often lose reported problems in emails and chat messages, and administrators have no central view of what is pending, who owns it, and how long fixes take. ResolveIt provides one place to report issues, discuss them, assign them, and measure resolution performance.

## Features

**Users**
- Register and log in (JWT authentication)
- Report issues with title, description, category and priority
- View, search and filter their own issues (with pagination)
- Edit or delete their own issues while they are still *Open*
- Comment on issues they can access
- Personal dashboard with statistics and charts

**Administrators**
- View, search and filter all issues; delete duplicates or inappropriate issues
- Assign issues to users, change priority and status
- View all registered users
- Dashboard with totals, status and priority charts, recent issues and **average resolution time**

**Standout feature: automatic resolution time**
When an issue moves to *Resolved*, the server records `resolvedAt` and stores the minutes between `createdAt` and `resolvedAt` in `resolutionTime`. Reopening an issue clears both values; resolving it again calculates a fresh duration. Only resolved issues with a valid duration are included in the average. Regular users cannot set these fields.

## Technologies

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router, Tailwind CSS v4 |
| Backend | Node.js, Express, REST API, JWT (`jsonwebtoken`), `bcryptjs`, `express-rate-limit`, `cors`, `dotenv` |
| Database | MongoDB Atlas with Mongoose |
| Testing | Vitest, Supertest, Postman |
| Tooling | VS Code, Git/GitHub, Code0 (AI coding assistant) |

## Architecture

```
React (Vite, :5173)  --HTTP/JSON + JWT-->  Express API (:5000)  --Mongoose-->  MongoDB Atlas
```

1. The user logs in; the server verifies the bcrypt-hashed password and returns a signed JWT.
2. React stores the token and sends it as `Authorization: Bearer <token>` on every request (Axios interceptor).
3. `protect` middleware verifies the token and loads the user; `adminOnly` checks the role.
4. Controllers apply ownership rules, talk to MongoDB through Mongoose models, and return a consistent `{ success, data | message }` JSON response.
5. A central error handler converts validation, cast, duplicate-key, JWT and parsing errors into clean status codes (no stack traces are exposed).

Check docs/diagrams for flowcharts and diagrams.

## Folder structure

```
resolveit-smart-issue-tracker/
├── client/
│   └── src/
│       ├── components/   reusable UI (Sidebar, Navbar, StatCard, IssueTable, Badges, SearchFilter, Modal, ...)
│       ├── pages/        Login, Register, Dashboard, IssuesPage, IssueForm, IssueDetails, UsersPage
│       ├── layouts/      AppLayout, AuthLayout
│       ├── context/      AuthContext, ToastContext
│       ├── hooks/        useFetch, useDebounce
│       ├── services/     api.js (Axios instance)
│       └── utils/        constants, formatting helpers
├── server/
│   ├── config/           database connection
│   ├── controllers/      auth, issue, admin logic
│   ├── middleware/       auth (protect, adminOnly), error handling
│   ├── models/           User, Issue
│   ├── routes/           auth, issues, admin
│   ├── scripts/          seedAdmin.js, testDb.js
│   ├── tests/            automated API tests
│   ├── utils/            helpers
│   ├── app.js            Express app
│   └── server.js         entry point
├── docs/                 TESTING.md, CODE0_USAGE.md, Postman collection
├── screenshots/
├── .env.example
└── README.md
```

## Database schema

**User**: `name`, `email` (unique, lowercase), `password` (bcrypt hash, never returned), `role` (`user` | `admin`, default `user`), `createdAt`.

**Issue**: `title`, `description`, `category` (Technical, Infrastructure, Software, Hardware, Other), `priority` (Low, Medium, High, Critical), `status` (Open, In Progress, Resolved), `createdBy` → User, `assignedTo` → User, `comments[]` (embedded: `author` → User, `message`, `createdAt`), `resolvedAt`, `resolutionTime` (minutes), `createdAt`, `updatedAt`.

Indexes: `{createdBy, createdAt}` and `{status, priority}` on issues; unique index on `email`.

## API endpoints

Base URL: `http://localhost:5000/api`. All responses are `{ "success": true, "data": ... }` or `{ "success": false, "message": "..." }`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a **user** account (role cannot be chosen) |
| POST | `/auth/login` | Public | Log in, returns JWT |
| GET | `/auth/me` | Logged in | Current user |
| POST | `/issues` | Logged in | Create an issue |
| GET | `/issues` | Logged in | List issues (own/assigned; admins see all). Query: `search`, `status`, `priority`, `category`, `page`, `limit` |
| GET | `/issues/stats` | Logged in | Analytics scoped to the user (admin: everything) |
| GET | `/issues/:id` | Owner, assignee or admin | Issue details with comments |
| PUT | `/issues/:id` | Reporter, while Open | Edit title, description, category, priority |
| DELETE | `/issues/:id` | Reporter (while Open) or admin | Delete an issue |
| POST | `/issues/:id/comments` | Owner, assignee or admin | Add a comment |
| GET | `/admin/users` | Admin | List users (paginated) |
| GET | `/admin/analytics` | Admin | Totals, charts data, average resolution time |
| PATCH | `/admin/issues/:id/assign` | Admin | Assign to a user (`assignedTo` id or `null`) |
| PATCH | `/admin/issues/:id/status` | Admin | Change status (handles resolution time) |
| PATCH | `/admin/issues/:id/priority` | Admin | Change priority |

Status codes used: 200, 201, 400 (invalid input / invalid id), 401 (not authenticated), 403 (not allowed), 404, 409 (duplicate email), 413 (body too large), 429 (too many login attempts), 500.

## Security

- Passwords hashed with bcrypt; hashes are never returned (`select: false` + `toJSON` transform)
- JWT secret and expiry come from environment variables; the server refuses to start if they are missing
- Public registration always creates a regular user; the first admin is created with a seed script
- Role and ownership are enforced on the **server** for every request
- Request fields are allow-listed (no mass assignment); search input is regex-escaped; login inputs are type-checked against NoSQL injection
- Rate limiting on login and registration, request body size limit, centralised error handling

## Setup and installation

**Prerequisites:** Node.js 20+ (22+ recommended), Git, and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone https://github.com/YOUR-USERNAME/resolveit-smart-issue-tracker.git
cd resolveit-smart-issue-tracker

# Backend
cd server
npm install
cp .env.example .env        # Windows cmd: copy ..\.env.example .env
# edit server/.env (see below)
npm run seed:admin          # creates the first admin
npm run dev                 # http://localhost:5000

# Frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

### Environment variables (`server/.env`)

| Variable | Description |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGO_URI` | Atlas connection string, **including the database name** `/resolveit` |
| `JWT_SECRET` | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` |
| `CLIENT_URL` | Frontend origin for CORS, `http://localhost:5173` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used only by `npm run seed:admin` |

In Atlas you also need a database user and an IP Access List entry for your current IP. The frontend reads an optional `VITE_API_URL` (default `http://localhost:5000/api`).

### Creating the initial admin

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env`, then run `npm run seed:admin` from `server`. If the email already exists, that user is promoted to admin. Remove `ADMIN_PASSWORD` from `.env` afterwards.

## Testing

```bash
cd server
npm test
```

The Vitest + Supertest suite runs against a **separate database** (`resolveit_test`) on the same Atlas cluster and covers authentication, authorization, validation, issue workflows, comments, admin actions, resolution-time logic, analytics and error handling. API requests were also tested manually with Postman; see [`docs/TESTING.md`](docs/TESTING.md).

| Page | Screenshot |
|---|---|
| Login | ![Login](screenshots/login.png) |
| User dashboard (empty state) | ![User dashboard](screenshots/user-dashboard-empty.png) |
| Admin dashboard | ![Admin dashboard](screenshots/dashboard.png) |
| My Issues | ![My issues](screenshots/issues.png) |
| Report an issue | ![Create issue](screenshots/create-issue.png) |
| Issue details (reporter) | ![User issue details](screenshots/user-issue-details.png) |
| Issue details (admin, resolution time, comments) | ![Admin issue details](screenshots/details.png) |
| Resolved issue (admin) | ![Resolved issue](screenshots/admin-issue-resolved.png) |
| Delete confirmation | ![Delete confirmation](screenshots/delete-confirmation.png) |
| Mobile view (admin issues) | ![Mobile](screenshots/admin-issues-mobile.png) |
| Postman API tests | ![Postman](screenshots/api-postman-collection.png) |

## Known limitations

- The JWT is kept in `localStorage` (simple, but exposed if the site ever has an XSS bug); there is no refresh-token or server-side token revocation. Tokens expire after the configured lifetime.
- Registering with an existing email reveals that the email is registered (a 409 is required by the specification).
- Rate limiting is in-memory and per IP; it resets when the server restarts and would need `trust proxy` behind a reverse proxy.
- No email notifications, file attachments or password reset.
- Comments are embedded in the issue document (as specified), which suits discussions of normal length but not thousands of comments per issue.
- Not deployed; runs locally.

## AI-Assisted Development with Code0

[Code0](https://marketplace.visualstudio.com/items?itemName=frigga.code0) (CodeZero) is a VS Code extension that explores a repository and proposes changes, but only edits code after the developer approves a plan. It runs on top of the GitHub Copilot CLI. I used it for four development activities, each logged in detail in [`docs/CODE0_USAGE.md`](docs/CODE0_USAGE.md). Code0 was always used in read-only mode first: I reviewed every suggestion, accepted or rejected it with a reason, and verified the result myself.

### 1. Project understanding and architecture
- **Task:** asked Code0 to inspect the new project, explain each client/server folder and suggest what a maintainable MERN app needs.
- **How it helped:** gave a folder-by-folder explanation and suggested error middleware, a central DB connection, tests and cleanup of scaffold files.
- **Verified independently:** compared its output with the real folders. It listed some empty folders as "missing" because Git does not track empty directories. I accepted error handling, DB connection and testing; rejected extra `services/` and `validations/` folders, Docker, CI and a structured logger as over-engineering.
- **Outcome:** architecture confirmed; accepted items were implemented in later phases.

![Code0 architecture review](screenshots/code0-activity1-1.png)
![Code0 architecture review (continued)](screenshots/code0-activity1-2.png)

### 2. Backend API security review
- **Task:** asked Code0 to review the issue controller, auth controller and auth middleware for security bugs and authorization gaps.
- **How it helped:** pointed out missing rate limiting on login/register, no startup check for `JWT_SECRET`, strict Bearer-header parsing and token lifetime concerns. It also confirmed that admin routes and ownership checks were enforced correctly.
- **Verified independently:** tested every point. Accepted: rate limiting (`express-rate-limit`), startup check for required environment variables, case-insensitive Bearer parsing, shorter JWT expiry. Rejected: account lockout, structured logger, a forged-token scenario that is impossible without the signing secret. Checked its claim about oversized request bodies by testing it: the server correctly returns 413, not 500. Documented unfixable trade-offs (duplicate-email 409, no token revocation) as limitations.
- **Outcome:** four small code/config changes, covered by automated tests.

![Code0 backend review](screenshots/code0-activity2-1.png)
![Code0 backend review (continued)](screenshots/code0-activity2-2.png)
![Code0 backend review (continued)](screenshots/code0-activity2-3.png)

### 3. Mongoose schema and database review
- **Task:** asked Code0 to review the `User` and `Issue` schemas for validation, index and design problems.
- **How it helped:** found missing minimum lengths, a weak password minimum and an unconstrained `resolutionTime`.
- **Verified independently:** accepted minimum lengths, an 8-character password minimum and `min: 0` for resolution time. Rejected a separate comments collection (the specification requires embedded comments), an explicit email index (would duplicate the `unique` index), extra compound indexes and status-transition limits (reopening is a required feature). Re-ran the DB test script and inspected the documents and hashed passwords in MongoDB Atlas.
- **Outcome:** schemas tightened and verified in Atlas.

![Code0 schema review](screenshots/code0-activity3-1.png)
![Code0 schema review (continued)](screenshots/code0-activity3-2.png)
![Code0 schema review (continued)](screenshots/code0-activity3-3.png)

### 4. React component review
- **Task:** asked Code0 to review `IssueTable.jsx` and `SearchFilter.jsx` for accessibility, responsiveness and reuse.
- **How it helped:** flagged a missing `type="button"` on the Clear button, a non-keyboard-focusable scroll region, focus styling on the delete button and hidden columns on small screens.
- **Verified independently:** **[applied the small accessibility fixes and checked keyboard focus with the Tab key / reviewed the findings without changing code]**. Rejected generic table/filter abstractions and a mobile card layout as unnecessary; verified instead in the browser's device mode that the table shows Issue, Priority and Status without side-scrolling on a phone.
- **Outcome:** **[small accessibility improvements / findings documented]**.

![Code0 component review](screenshots/code0-activity4-1.png)
![Code0 component review (continued)](screenshots/code0-activity4-2.png)
![Code0 component review (continued)](screenshots/code0-activity4-3.png)

### What I learned
Code0 is useful for catching missing validation and security gaps, but it also reports non-issues and over-engineered fixes, and some claims were wrong. Each finding needed my judgement and a test before I trusted it. The Code0 activities above reflect only work actually done with Code0, and I reviewed and tested all code so that I can explain it.

## License

Created for a technical assessment.
