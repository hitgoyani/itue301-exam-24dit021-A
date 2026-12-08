# MediSlot — Clinic Appointment Booking System

**Tagline:** Your health, your schedule.

| Field | Details |
|---|---|
| **University & Institute** | Devang Patel Institute of Advance Technology and Research (DEPSTAR), CHARUSAT |
| **Subject & Exam** | ITUE301: Advanced Web Development Frameworks (Set B, 08/12/2026) |
| **Student Name** | Hit Sanjaybhai Goyani |
| **Roll Number & Batch** | 24DIT021 — Batch A |
| **Repository** | https://github.com/hitgoyani/itue301-exam-24dit021-A |

---

## Project Description

MediSlot is a full-stack clinic appointment booking system built with a React 19 + Vite 7 single-page frontend and an Express 5 + Mongoose 9 + MongoDB 8 REST API. Patients can register, sign in, browse available doctors, book 30-minute morning clinic or discounted video slots with live fee calculation, filter appointments by status and visit type without extra API calls, and cancel booked visits in place.

## Architecture & Folder Structure

```text
itue301-exam-24dit021-A/
├── backend/                     # Express 5 + Mongoose 9 REST API (port 5000)
├── docs/
│   ├── backend-handoff.md       # Backend verification and API notes
│   ├── backend-viva.md          # Backend viva reference
│   ├── frontend-handoff.md      # Frontend verification and build notes
│   ├── frontend-viva.md         # Frontend viva reference
│   └── postman-evidence-guide.md
├── evidence/
│   ├── backend/                 # 9 Postman Desktop captures, Newman/Node cache, MongoDB, reminder logs
│   └── frontend/                # build-before/after, E2E log, app & log-viewer screenshots
├── frontend/
│   ├── src/
│   │   ├── components/          # AppointmentCard, NavBar, ProtectedRoute
│   │   ├── context/             # AuthContext
│   │   ├── pages/               # LoginPage, BookAppointmentPage, MyAppointmentsPage, DoctorPanel
│   │   ├── utils/               # api.js (native fetch wrapper)
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── 24DIT021_SetB_Report.pdf     # Practical examination report
└── README.md
```

## Prerequisites

- **Node.js:** `24.18.0` (Node 22.22+ or 24 LTS)
- **npm:** `11.11.0`
- **MongoDB:** `8.2.3` listening on `127.0.0.1:27017`

## Environment Variable Setup

1. **Backend:** Copy `backend/.env.example` to `backend/.env` and configure `PORT=5000`, `MONGO_URI`, `JWT_SECRET`, and `DEMO_DOCTOR_PASSWORD`.
2. **Frontend:** Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```

## MongoDB Setup, Seed, and Startup Instructions

### 1. Start MongoDB (`127.0.0.1:27017`)

```powershell
cd backend
$mongo = 'C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe'
$local = Join-Path (Get-Location).Path 'secrets'
$data = Join-Path $local 'mongo-data'
$log = Join-Path $local 'mongodb.log'
New-Item -ItemType Directory -Force -Path $data | Out-Null
Start-Process -FilePath $mongo -ArgumentList @('--bind_ip', '127.0.0.1', '--port', '27017', '--dbpath', ('"{0}"' -f $data), '--logpath', ('"{0}"' -f $log)) -WindowStyle Hidden
```

### 2. Install, Seed, and Start Backend (`http://localhost:5000`)

```powershell
cd backend
npm.cmd ci
npm.cmd run seed
npm.cmd start
```

### 3. Install and Start Frontend (`http://localhost:5173` dev / `http://localhost:4173` preview)

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

For production build and preview:

```powershell
cd frontend
npm.cmd run build
npm.cmd run preview
```

## REST API Endpoints (`/api/v1`)

| Method & Path | Access | Request | Success |
|---|---|---|---|
| `POST /auth/register` | Public | `{name, email, password, phone}` | `201` with safe user (`role: "patient"`) |
| `POST /auth/login` | Public | `{email, password}` | `200` with `{user, token}` |
| `GET /doctors` | Public | None | `200` with doctor array (`X-Cache: MISS/HIT`) |
| `PATCH /doctors/:id` | Doctor | `{isAvailable}` or empty body | `200` with updated doctor |
| `POST /appointments` | Patient | `{doctorId, date, timeSlot, visitType}` | `201` with appointment & `appointmentNo` |
| `GET /appointments/my` | Patient | None | `200` with populated patient appointments |
| `PATCH /appointments/:id/cancel` | Owner | None | `200` with cancelled appointment |
| `PATCH /appointments/:id/status` | Doctor | `{status}` | `200` with updated appointment |

## Richardson Maturity Model Level 2

The API models domain entities such as `/doctors` and `/appointments` as distinct resource URIs rather than a single RPC endpoint.
It uses standard HTTP verbs (`GET`, `POST`, `PATCH`) and semantic status codes (`200`, `201`, `401`, `409`) to express actions and outcomes.

## Frontend Bundle-Size Measurement (`React.lazy` on `DoctorPanel`)

| Build Variant | Main JS Bundle | Raw Size | Gzip Size | `DoctorPanel` Chunk |
|---|---|---|---|---|
| Before (Static import) | `dist/assets/index-CrniT5zD.js` | `308.39 kB` | `95.59 kB` | Bundled in main |
| After (`React.lazy`) | `dist/assets/index-CKjbQyII.js` | `306.29 kB` | `95.32 kB` | `3.68 kB` raw / `1.38 kB` gzip |

`React.lazy` reduces the initial main JS bundle by `2.10 kB` (~`0.68%` raw) by moving `DoctorPanel` into a separate chunk loaded only for authenticated doctors; total application size does not decrease because the split adds chunk overhead.

## Cache & Async Reminder Measurements (`GET /doctors`, `POST /appointments`)

### 1. Postman Desktop 12.40.0 Measurements (`evidence/backend/postman-desktop-cache-timings.md`)

| Pair | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
|---|---:|---:|
| Pair 1 | 6 | 3 |
| Pair 2 | 5 | 3 |
| Pair 3 | 4 | 3 |
| **Average** | **5 ms** | **3 ms** |

- **Mean latency reduction:** **40%** across the three recorded Postman Desktop pairs after warm-up.

### 2. Supplementary CLI & Loopback Measurements (`evidence/backend/cache-measurements.md`)

| Source | `X-Cache: MISS` Avg | `X-Cache: HIT` Avg | Reduction |
|---|---:|---:|---:|
| Newman 6.2.3 CLI (`3, 3, 5` / `1, 2, 2` ms) | `3.667 ms` | `1.667 ms` | `54.55%` |
| Node.js HTTP (`16.449, 12.901, 16.056` / `11.358, 14.536, 12.448` ms) | `15.136 ms` | `12.781 ms` | `15.56%` |

In-memory `node-cache` eliminates repeated MongoDB queries on `GET /doctors` (`X-Cache: HIT`), cutting Postman Desktop mean response time by 40% until `PATCH /doctors/:id` invalidates the cache (`X-Cache: MISS`).

### 3. Asynchronous Reminder Timing (`evidence/backend/reminder-live-console.txt`)

- `[POST] [/api/v1/appointments] [201] [4.27 ms]` logged before `[REMINDER] start` and `[REMINDER] done`, which completed after `2,005 ms`.

## Scaling Analysis

Each Node.js process maintains an independent in-memory `node-cache` and process-local `EventEmitter` reminders, so multi-instance deployments require a shared Redis cache with cross-instance invalidation and a durable message queue with retries so reminders survive restarts. Application-level check-then-act slot checks alone are vulnerable to concurrent races, which MongoDB's verified `doctor_slot` partial unique index arbitrates across all instances. Stateless JWT verification lets any backend instance serve authenticated requests without sticky sessions when sharing the same signing secret and database.

## Known Limitations

- `DoctorPanel` provides a role-guarded consultation workflow overview and API status-management summary rather than a full interactive doctor queue editor.
- Doctor permissions are role-level (`doctor` role) rather than bound to individual `Doctor` documents.
- All 12 mandatory and supplementary examination screenshots (React UI, Chrome DevTools 3G Network, production build terminal, Postman Desktop 12.40.0, reminder console terminal, and MongoDB Compass documents/indexes) are captured under `evidence/`.

## Design References & Attribution

- [Bootstrap 5.3 Examples](https://getbootstrap.com/docs/5.3/examples/) (MIT License) — layout hierarchy, form controls, and responsive grid utilities.
- [Lucide React](https://lucide.dev/guide/react/) (ISC License) — `CalendarDays`, `Stethoscope`, `Clock`, `Video`, `UserRound`, `LogOut`, `ShieldCheck`, `HeartPulse`, and UI icons.
- [Tabler](https://github.com/tabler/tabler) (MIT License) — visual card spacing and healthcare SaaS hierarchy inspiration.
