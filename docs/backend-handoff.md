# MediSlot backend handoff

## Readiness

The eight endpoints are running under `http://localhost:5000/api/v1` for Antigravity. The expanded HTTP smoke suite passed against local MongoDB 8.2.3. The existing doctor login is `doctor@medislot.example`. Its password is in `DEMO_DOCTOR_PASSWORD` in the ignored `backend/.env`.

Verified runtime is Node.js 24.18.0 and npm 11.11.0. The lockfile pins Express 5.3.0, Mongoose 9.13.2, bcrypt 6.0.0, jsonwebtoken 9.0.3, node-cache 5.1.2, dotenv 18.0.10 and cors 2.8.6.

## Start and seed

Run from the project root in PowerShell while MongoDB is listening on loopback port 27017.

```powershell
cd backend
npm.cmd ci
npm.cmd run seed
npm.cmd start
```

`node server.js` also starts the API from the backend directory. This setup uses the dedicated local database `medislot_24dit021`. Its data files live in the ignored `backend/secrets/mongo-data` directory. The local MongoDB process was launched with the installed MongoDB executable, loopback binding and the workspace data path below.

```powershell
$mongo = 'C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe'
$local = Join-Path (Get-Location).Path 'secrets'
$data = Join-Path $local 'mongo-data'
$log = Join-Path $local 'mongodb.log'
New-Item -ItemType Directory -Force -Path $data | Out-Null
Start-Process -FilePath $mongo -ArgumentList @('--bind_ip', '127.0.0.1', '--port', '27017', '--dbpath', ('"{0}"' -f $data), '--logpath', ('"{0}"' -f $log)) -WindowStyle Hidden
```

Run the MongoDB launch block from `backend` only if the database process needs to be restarted. On a fresh checkout copy `backend/.env.example` to `backend/.env`, generate a strong JWT secret and supply a local demo password before running the seed. The seed was run twice successfully. It does not reset an existing demo password, fixture availability or appointments. Configure the frontend with `VITE_API_URL=http://localhost:5000/api/v1`. Both localhost and 127.0.0.1 are allowed on Vite ports 5173 and 4173, and the browser can read `X-Cache`.

## API

Success uses `{success:true,message,data}`. Failures use `{success:false,message}`, with an optional `errors` array for validation. Protected routes accept `Authorization: Bearer <token>`.

| Method and path | Access | Request | Success |
|---|---|---|---|
| `POST /auth/register` | Public | `name, email, password, phone` | 201 with `_id, name, email, phone, role`. Role is always `patient`. |
| `POST /auth/login` | Public | `email, password` | 200 with `{user, token}`. JWT expires after one hour. |
| `GET /doctors` | Public | None | 200 with doctor array and `X-Cache: MISS` or `HIT`. |
| `PATCH /doctors/:id` | Doctor | `{isAvailable: boolean}`, or omit the body to toggle | 200 with the updated doctor. |
| `POST /appointments` | Patient | `doctorId, date, timeSlot, visitType` | 201 with the appointment and `appointmentNo`. |
| `GET /appointments/my` | Patient | None | 200 with the patient's appointments, newest dates first, and populated doctor name and specialization. |
| `PATCH /appointments/:id/cancel` | Owner | None | 200 with the cancelled appointment. |
| `PATCH /appointments/:id/status` | Doctor | `{status}` | 200 with the updated appointment. |

Send dates as `YYYY-MM-DD`. The booking validator compares the calendar date in Asia/Kolkata and stores it at UTC midnight. Slots are every 30 minutes from 09:00 through 12:30. The visit type defaults to `in-person`. Video appointments cost 80% of the consultation fee, rounded to the nearest rupee. Doctor status progression is `booked → checked-in → in-consultation → completed`. Owners can cancel only `booked` appointments.

## Database and verified results

The case-sensitive collections are `User`, `Doctor` and `Appointment`. Startup waits for all model initializations and verifies the appointment slot index before listening. MongoDB 8.2.3 created `doctor_slot` as a partial unique index on `{doctorId:1,date:1,timeSlot:1}` for `booked`, `checked-in`, `in-consultation` and `completed`. The smoke run also listed the unique `appointmentNo_1` and the history index `patientId_1_date_-1`. A direct MongoDB write to an occupied slot returned duplicate key. No existing indexes were dropped.

`npm.cmd test` passed with zero failures and zero skips. It covered all eight routes, JWT and credential handling, slot conflicts, a cancel/check-in race, rejected and accepted state changes, CORS, exact cache TTL, stale-read prevention and safe reminder failures. The two unexpected duplicate-key cases and listener failures were injected in the isolated suite. The phone validation error and appointment uniqueness were verified using actual database operations. Each smoke run creates and cleans up its own randomly named test database. See the [backend marking audit](backend-marking-audit.md) for requirement-by-requirement results.

The database fallback creates an ordinary compound index when MongoDB reports unsupported partial-filter syntax. Startup preserves an existing ordinary slot index and reports its mode. The application still checks for clashes, but simultaneous requests can book the same slot in that mode. The fallback was not exercised on this MongoDB version. Conflicting slot index definitions require manual inspection. Doctor permissions are role-level because doctor-role users are not associated with individual Doctor records.

## Antigravity demo handoff

The seeded doctors and existing doctor login are preserved. A dedicated evidence patient has three API-created bookings and can be used temporarily for badge and filter demonstrations. Its email and password are in the ignored `backend/secrets/evidence-patient.env`. Any existing shared patient was left untouched. Coordinate with Antigravity here before creating a shared login or moving records to one.

| Status | Visit type | Appointment number |
|---|---|---|
| Booked | Video | `MS1796717730449613746` |
| Completed | In-person | `MS1796717732518591724` |
| Cancelled | In-person | `MS1796717732580180158` |

## Evidence and measurements

Three warmed Newman CLI cycles averaged **3.667 ms MISS** and **1.667 ms HIT**, a **54.55% reduction** at the runner's whole-millisecond resolution. The supplementary Node.js HTTP sample averaged **15.136 ms MISS** and **12.781 ms HIT**, a **15.56% reduction**. Each cycle logged in as doctor, set the existing availability value and verified consecutive MISS and HIT responses. Postman Desktop timings remain unmeasured. The newest live reminder took **2,005 ms**. Its HTTP 201 finish log recorded **4.27 ms** and preceded completion. [Verified console screenshot in Windows Notepad](../evidence/backend/reminder-console-log-viewer.jpg)

- [Expanded HTTP reliability output](../evidence/backend/reliability-test.txt) and [live MongoDB evidence](../evidence/backend/mongodb-evidence.json)
- [Evidence manifest](../evidence/backend/evidence-manifest.md) tracks mandatory desktop captures and supplementary results.
- [Cache timings and method](../evidence/backend/cache-measurements.md) and [fresh live reminder console evidence](../evidence/backend/reminder-live-console.txt)
- [Postman collection](../evidence/backend/MediSlot.postman_collection.json), [Newman run with 40 passing assertions](../evidence/backend/postman-runner.txt) and [screenshot guide](postman-evidence-guide.md)
- [Clean install, seed and startup verification](../evidence/backend/reproducibility.txt)
- [Submission secret audit](../evidence/backend/submission-audit.txt) and [npm advisory report with zero findings](../evidence/backend/npm-audit.json)
- [Backend viva notes](backend-viva.md) and [final submission preflight](final-submission.md)

The pending captures are the Postman Desktop responses and three timing pairs, a screenshot from the terminal, and Compass or Atlas views of the saved document and indexes. The timed Postman CLI run and MongoDB driver's output remain available as supplementary evidence. The desktop session was stopped with Escape.

The local branch `main` is initialized and linked to the public exam repository. The remote advertised no branch heads during verification. The candidate preflight passed PDF rendering, OCR and a secret scan. The final commit and push are gated on Antigravity's confirmation. [Submission preflight output](../evidence/backend/final-submission-preflight.txt)

## Richardson Maturity Model Level 2

The API addresses resources such as doctors and appointments through distinct URIs.  
It uses HTTP methods and status codes for reading, creating, updating and reporting outcomes.

## Scaling

Each Node.js process has its own 60-second doctors cache. Multiple instances would need shared invalidation or a shared cache.  
A durable reminder queue would preserve pending jobs across a restart and support retries.  
The application checks for occupied slots early. MongoDB's partial unique index arbitrates concurrent writes across all instances, including completed reservations.  
Instances can share MongoDB and the JWT signing configuration and serve requests without local user sessions.

## References

- [Express 5 migration guide](https://expressjs.com/en/guide/migrating-5/)
- [Mongoose 9 migration guide](https://mongoosejs.com/docs/migrating_to_9.html)
- [MongoDB partial indexes](https://www.mongodb.com/docs/manual/core/index-partial/)
- [Node.js events](https://nodejs.org/api/events.html)
