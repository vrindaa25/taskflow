# TaskFlow — Full-Stack Task Management App

TaskFlow is a MERN stack task management application built to help small engineering teams track work across status, priority, due dates, tags, and assignee workload without losing visibility into overdue items.

Built for the **Frigga Cloud Software Developer Intern Challenge** using MongoDB Atlas, Express.js, React (Vite + Tailwind CSS), Node.js, and the **CodeZero (`frigga.code0`)** VS Code extension.

## Features

- **Bento Analytics Overview:** Live metrics aggregated from MongoDB (`/api/v1/tasks/stats`) showing completion velocity, total tasks, overdue alerts, tasks due within 48 hours, status distribution, priority breakdown, and per-assignee workload.
- **Full CRUD Workflows:** Create, edit, delete (with confirmation modal), and inline-update task status or mark tasks complete directly from each task card.
- **Search, Filter, Sort & Pagination:** Debounced keyword search across title/notes/tags, status/priority/assignee/overdue filters, sortable columns (`dueDate`, `createdAt`, `updatedAt`, `title`), ascending/descending toggle, and server-side pagination.
- **Dual-Layer Validation & Error Handling:** Client-side form validation in `TaskModal.jsx` paired with Zod request validation, explicit ObjectId format checks (`400`), duplicate-key conflict handling (`409`), and centralized Express error middleware on the backend.
- **Resilient UI States:** Skeleton loading states, empty-filter recovery actions, API connectivity indicator in the header, inline field errors, offline retry banner, and toast notifications.
- **Automated API Smoke Test:** Standalone ESM script (`server/scripts/smokeTest.js`) using Node's built-in `fetch` to verify health, stats delta, CRUD persistence, invalid ID handling, and guaranteed cleanup.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS v3, Lucide React
- **Backend:** Node.js (ESM), Express.js, Zod, CORS
- **Database:** MongoDB Atlas with Mongoose
- **Tooling:** VS Code, Git/GitHub, CodeZero AI IDE (`frigga.code0` with OpenRouter free tier)

## Architecture & Folder Structure

```text
taskflow/
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── api/tasks.js              # Fetch wrapper & ApiError class
│       ├── components/
│       │   ├── BentoStats.jsx        # Workspace overview metrics & workload grid
│       │   ├── DeleteModal.jsx       # Delete confirmation dialog
│       │   ├── TaskCard.jsx          # Task row with inline status & actions
│       │   └── TaskModal.jsx         # Create/Edit modal with client validation
│       ├── utils/taskHelpers.js      # Date formatting, due status, tags & styles
│       ├── App.jsx                   # View state, debounced search, CRUD handlers
│       ├── index.css
│       └── main.jsx
└── server/
    ├── .env.example
    ├── scripts/smokeTest.js          # End-to-end API smoke test (built-in fetch)
    └── src/
        ├── config/db.js              # MongoDB connection setup
        ├── controllers/taskController.js
        ├── middleware/errorHandler.js
        ├── models/Task.js            # Mongoose schema & indexes
        ├── routes/taskRoutes.js
        ├── validators/taskValidator.js
        ├── app.js                    # Express app & CORS config
        ├── seed.js                   # Seeds 8 realistic team tasks
        └── server.js                 # Server entrypoint
```

**Request flow:** `React UI` → `client/src/api/tasks.js` → `Express routes (taskRoutes.js)` → `Zod validation (taskValidator.js)` → `taskController.js` → `Mongoose (Task.js)` → `MongoDB Atlas` (errors flow into `errorHandler.js`).

## REST API Endpoints

Base URL: `http://localhost:5001/api/v1`

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | API and database health check (`status: "ok"`) |
| `GET` | `/tasks/stats` | Aggregated totals, overdue/due-soon counts, completion rate, priority/status breakdown, and assignee workload |
| `GET` | `/tasks` | Paginated task list supporting `search`, `status`, `priority`, `overdue`, `assignee`, `sort`, `order`, `page`, and `limit` |
| `POST` | `/tasks` | Create a new validated task (`201`) |
| `GET` | `/tasks/:id` | Retrieve a single task by ObjectId (`400` on invalid ID) |
| `PATCH` | `/tasks/:id` | Update task fields or status |
| `DELETE` | `/tasks/:id` | Delete a task permanently |

## Setup & Installation

### Prerequisites
- Node.js 18+ (for built-in `fetch` in `smokeTest.js`)
- A MongoDB Atlas cluster (or local MongoDB instance)

### 1. Clone the repository
```bash
git clone [https://github.com/vrindaa25/taskflow.git](https://github.com/vrindaa25/taskflow.git)
cd taskflow
```

### 2. Configure and start the backend
```bash
cd server
npm install
cp .env.example .env
```

Update `server/.env` with your MongoDB connection string. **Include `/taskflow` before the query string** so Mongoose connects to the `taskflow` database instead of falling back to `/test`:

```env
PORT=5001
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/taskflow?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Seed the database (8 sample tasks) and start the API server:
```bash
npm run seed
npm run dev
```

### 3. Configure and start the frontend
In a separate terminal:
```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser. Verify the header shows **API Connected**.

### 4. Production build & automated smoke test
With the backend server running:
```bash
# Run end-to-end API smoke test (cleans up its temporary test task)
cd server && node scripts/smokeTest.js

# Verify frontend production build
cd ../client && npm run build
```

## AI Development Experience (CodeZero / `frigga.code0`)

I used the **CodeZero AI IDE** VS Code extension (`frigga.code0` v2.3.5, connected via OpenRouter free models in `asks first` mode) selectively for repository understanding, test planning, and edge-case reviews — keeping final architectural decisions and verification manual.

| # | Development Activity | How Code0 Helped | Independent Verification & Catches | Final Outcome |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Database Connection & Index Audit** (`Task.js`, `db.js`, `seed.js`) | Inspected the model, DB connector, and seed script against `taskController.js` queries; flagged unindexed regex searches, `$ne` status filter preventing compound index usage on overdue queries, `overdue=false` `$or` scans, and missing `status+dueDate` compound index. | Caught a bug in the suggested `!process.env.MONGO_URI.includes('/')` check: `mongodb+srv://` URIs always contain `/` inside `://`, so that condition would never trigger. Used `new URL()` pathname inspection conceptually instead, ran `npm run seed`, and verified 8 tasks inside `taskflow → tasks` in MongoDB Compass. | Kept source files unmodified; fixed `MONGO_URI` in local `.env` to target `/taskflow` and documented index improvements under Known Limitations. |
| 2 | **Automated API Smoke Test Plan & Script** (`server/scripts/smokeTest.js`) | Explored `app.js`, `server.js`, `taskRoutes.js`, and `package.json`, planned a standalone `fetch`-based smoke test on a dedicated `code0/smoke-test` branch, and wrote the initial script (though its internal task-status tracker hit auth errors, so I ran verification manually). | Reviewed the generated script and fixed 3 subtle issues: replaced `process.exit(1)` in `catch` with `process.exitCode = 1` so `finally` cleanup actually runs on failure; reset `createdId = null` after a successful delete to stop redundant double-`DELETE` calls; and added `?limit=50` on the list assertion. Executed `node scripts/smokeTest.js` against the live server and confirmed `total` returned to `8`. | Committed verified `server/scripts/smokeTest.js` passing cleanly (`✓ All smoke tests passed`). |
| 3 | **Backend Validation & Edge-Case Audit** (`taskController.js`, `taskValidator.js`, `errorHandler.js`) | Confirmed guards for `page=-1`, `limit>50`, malformed ObjectIds, whitespace-only titles, duplicate keys (`409`), and `ZodError` vs `ValidationError` ordering; flagged that `updateTaskSchema` allows past due dates on edit. | **Rejected blocking past due dates on `PATCH`:** `TaskModal.jsx` submits `dueDate` during edits, so blocking past dates on update would prevent editing or completing existing overdue tasks. Also verified via `curl` that malformed IDs return `{"message":"Invalid task ID format"}` (`400`) rather than the fallback `CastError` string Code0 summarized. | Kept `updateTaskSchema` intentionally permissive for existing overdue tasks and verified validation responses directly with `curl`. |

## Screenshots / Demo

Run `npm run dev` in both `server/` and `client/` to explore the three primary views:
1. **Workspace Overview** — High-contrast Bento dashboard with completion velocity, overdue count, status/priority distributions, and clickable team workload cards.
<img width="1443" height="880" alt="Screenshot 2026-12-19 at 2 54 17 PM" src="https://github.com/user-attachments/assets/119c2218-d9fd-4645-8155-4b003b084b45" />

2. **Task Manager & Filters** — Debounced search, status/priority/overdue filters, sort order toggle, inline status dropdown, and pagination.
<img width="1456" height="873" alt="Screenshot 2026-12-19 at 2 54 47 PM" src="https://github.com/user-attachments/assets/f2d2e011-1f4d-473e-a421-791f8f54a808" />

3. **Create / Edit & Delete Modals** — Client + server Zod validation messages, tag previews, and delete confirmation.
<img width="1443" height="876" alt="Screenshot 2026-12-19 at 2 55 11 PM" src="https://github.com/user-attachments/assets/0490b496-96b4-4f8e-b0c8-f5b2fe38e239" />
<img width="1360" height="837" alt="Screenshot 2026-12-20 at 12 36 16 PM" src="https://github.com/user-attachments/assets/4acf6ed8-ff7c-4517-b42e-784ab52ce342" />
<img width="1311" height="838" alt="Screenshot 2026-12-20 at 12 36 34 PM" src="https://github.com/user-attachments/assets/cbe7256f-4185-402f-abf4-e27e99926041" />


## Key Debugging Lessons

- **Atlas `bad auth` error:** Initial connection failed due to angle brackets left around password characters in `MONGO_URI`; removing the brackets resolved auth.
- **Silent `/test` DB fallback:** Omitting `/taskflow` before `?retryWrites=true` caused Mongoose to seed into `/test` instead of `/taskflow`; caught during Compass verification and fixed in `.env`.

## Known Limitations & Future Improvements

- **No authentication or multi-user RBAC:** Single shared workspace without login/JWT sessions.
- **Query indexing optimizations:** Regex searches across `title`/`description`/`tags`, unanchored assignee regex, non-`dueDate` sorts, and `$ne`-based overdue filters can benefit from text indexes, anchored prefixes, and compound indexes (e.g., `{ status: 1, dueDate: 1 }`) as task volume grows.
- **Past due date edit refinement:** Currently allowed on all `PATCH` requests so overdue tasks can still be updated/completed; a future enhancement can validate past dates only when the user actively changes `dueDate` on a non-completed task.
- **Real-time updates & exports:** Currently uses manual refresh/re-fetch after mutations (no WebSockets); CSV export and a Kanban board view are planned next steps.
