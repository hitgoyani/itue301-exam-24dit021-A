# MediSlot backend evidence manifest

All nine mandatory Postman Desktop 12.40.0 screenshots were recovered and verified in `evidence/backend/` (`postman-desktop-cache-timings.md`). MongoDB Compass desktop captures remain pending, with verified MongoDB 8.2.3 driver JSON and log-viewer captures provided as supplementary evidence.

| Filename | Task | What it demonstrates | Required | Actual result | Verification |
|---|---|---|---|---|---|
| [postman-desktop-booking-201.jpg](postman-desktop-booking-201.jpg) | 3–4 | A successful appointment booking in Postman Desktop | Mandatory | HTTP 201 Created (`12 ms`) with `appointmentNo` & `fee: 400` | Captured and verified |
| [postman-desktop-duplicate-409.jpg](postman-desktop-duplicate-409.jpg) | 3–4 | The same slot rejected by the API | Mandatory | HTTP 409 Conflict (`8 ms`) `"Time slot already booked"` | Captured and verified |
| [postman-desktop-cache-1-miss.jpg](postman-desktop-cache-1-miss.jpg), [postman-desktop-cache-1-hit.jpg](postman-desktop-cache-1-hit.jpg) | 5 | Doctors response headers after invalidation and reuse | Mandatory | `X-Cache: MISS` (`6 ms`) then `X-Cache: HIT` (`3 ms`) | Captured and verified |
| [postman-desktop-cache-1-miss.jpg](postman-desktop-cache-1-miss.jpg) through [postman-desktop-cache-3-hit.jpg](postman-desktop-cache-3-hit.jpg) | 5 | Three independent desktop timing pairs ([postman-desktop-cache-timings.md](postman-desktop-cache-timings.md)) | Mandatory | MISS `6, 5, 4 ms` (mean `5 ms`), HIT `3, 3, 3 ms` (mean `3 ms`), `40%` reduction | Captured and verified |
| [postman-desktop-validation-400.jpg](postman-desktop-validation-400.jpg) | 3–4 | Actual User schema validation error in Postman Desktop | Mandatory | HTTP 400 Bad Request with `"Phone must contain exactly 10 digits"` | Captured and verified |
| `compass-collections.png` | 3 | User, Doctor and Appointment collections | Requested | Exact names verified through the MongoDB driver | Compass capture pending |
| `compass-saved-appointment.png` | 3–4 | An appointment written through the API | Mandatory | Appointment `MS1796717730449613746` verified in MongoDB | Compass capture pending |
| `compass-appointment-indexes.png`, `compass-partial-unique-index.png` | 3–4 | History index and partial unique doctor/date/timeSlot index | Requested | Both observed in MongoDB index metadata | Compass capture pending |
| [reminder-live-console.txt](reminder-live-console.txt) | 5 | New raw requestLogger and reminder lines from the running backend | Mandatory | HTTP 201 in **4.27 ms** before reminder finish; **2,005 ms** elapsed on reminder; client received body in **16.165 ms** | Verified against the live log for `MS1796718458448911158` |
| `reminder-terminal.png` | 5 | Screenshot of the HTTP 201 and matching timestamped reminder lines | Mandatory | The three raw lines are available | Terminal capture pending |
| [reminder-console-log-viewer.jpg](reminder-console-log-viewer.jpg) | 5 | Windows screenshot of the exact console lines in Notepad | Supplementary | Shows 201 at 4.27 ms, start, and done 2,005 ms later | Captured and visually verified in the text viewer |
| [cache-measurements.md](cache-measurements.md) | 5 | Three Newman CLI pairs and three separate Node HTTP pairs | Supplementary | Newman MISS **3.667 ms**, HIT **1.667 ms**, **54.55%** lower. Node MISS **15.136 ms**, HIT **12.781 ms**, **15.56%** lower | Verified; no desktop attribution |
| [postman-runner.txt](postman-runner.txt) | 3–5 | Execution of the Postman collection in Newman's runtime | Supplementary | 40 passing assertions, including 201, 409, cache headers and mapped 400 | Verified CLI run |
| [mongodb-evidence.json](mongodb-evidence.json) | 3–4 | Driver-read appointment, collection names, actual indexes and mapped error | Supplementary | Document saved via API; the slot index has unique:true over booked, checked-in, in-consultation and completed | Verified directly from MongoDB 8.2.3 |
| [reminder-evidence.txt](reminder-evidence.txt) | 5 | Earlier live reminder run | Supplementary | HTTP 201 in 5.63 ms; reminder completed in 2,001 ms | Verified historical capture |
| [reliability-test.txt](reliability-test.txt) | 3–5 | Isolated automated endpoint and concurrency checks | Supplementary | Suite passed with zero failures or skips | Verified prior run |
| [final-submission-preflight.txt](final-submission-preflight.txt) | Submission | Git candidate, document, screenshot and report checks | Supplementary | Candidate secret scan, image OCR, report render and text checks passed | Verified read-only run |
