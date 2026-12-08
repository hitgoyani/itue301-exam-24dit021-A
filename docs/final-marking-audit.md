# MediSlot Final Submission Marking Checklist (Tasks 1–5)

| Task | Requirement | Verified Evidence | Status |
|---|---|---|---|
| **Task 1 (4/4)** | Split-layout `LoginPage` + register toggle | `frontend/src/pages/LoginPage.jsx`, `evidence/frontend/login-page.png` | Verified |
| **Task 1** | `AuthContext` (`user, token, role, login, logout`) + `ProtectedRoute` + `NavBar` (`NavLink`/`Link`) | `frontend/src/context/AuthContext.jsx`, `ProtectedRoute.jsx`, `NavBar.jsx` | Verified |
| **Task 1** | `BookAppointmentPage` live `Payable fee: ₹___`, 20% video discount, unavailable disabled | `frontend/src/pages/BookAppointmentPage.jsx`, `evidence/frontend/book-appointment.png` | Verified |
| **Task 1** | `AppointmentCard` (7 props, UTC `DD/MM/YYYY`, color map, `VIDEO` tag, `booked`-only Cancel) | `frontend/src/components/AppointmentCard.jsx` | Verified |
| **Task 1** | `MyAppointmentsPage` combined filters without GET + in-place cancel | `frontend/src/pages/MyAppointmentsPage.jsx`, `evidence/frontend/01-my-appointments.png` | Verified |
| **Task 2 (4/4)** | Native `fetch` `api.js` + 401 logout + expired JWT guard | `frontend/src/utils/api.js`, `AuthContext.jsx`, `evidence/frontend/e2e-verification.txt` (24/24) | Verified |
| **Task 2** | `React.lazy` + `Suspense` on `DoctorPanel` + controlled before/after builds | `build-before.txt` (`308.39 kB`), `build-after.txt` (`306.29 kB` + `3.68 kB` `DoctorPanel-BpDcA8UK.js`) | Verified |
| **Task 2** | 7-viewport responsiveness (`320–1920px`) & WCAG 2.2 AA accessibility polish | `evidence/frontend/e2e-verification.txt` (0 overflow, 0 console errors) | Verified |
| **Task 3 (4/4)** | 8 REST endpoints under `/api/v1` (RMM Level 2) + Postman Desktop `201` & `409` | `evidence/backend/postman-desktop-booking-201.jpg`, `postman-desktop-duplicate-409.jpg` | Verified |
| **Task 4 (4/4)** | MongoDB 8.2.3 collections (`User`, `Doctor`, `Appointment`), Mongoose `400`, `doctor_slot` partial unique index | `evidence/backend/postman-desktop-validation-400.jpg`, `mongodb-evidence.json` | Verified |
| **Task 5 (4/4)** | `GET /doctors` `node-cache` (`MISS` vs `HIT`) + `EventEmitter` async reminder | `postman-desktop-cache-timings.md` (`5 ms` / `3 ms`, `40%`), `reminder-live-console.txt` (`4.27 ms` / `2,005 ms`) | Verified |
