# MediSlot Frontend Viva Guide (5-Minute Revision)

## Core Concepts Mapped to Our Code

- **React & Vite:** React 19 builds the component-based UI (`frontend/src/`). Vite 7 (`vite.config.js`) serves fast ES modules in dev (`:5173`) and bundles optimized static assets for production (`dist/`, previewed on `:4173`).
- **JSX:** JavaScript syntax extension used in `.jsx` files (e.g., `AppointmentCard.jsx`) that compiles to React element calls.
- **Components & Props:** Reusable UI building blocks. `AppointmentCard.jsx` is a pure presentational component accepting `{ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel }` and never calls any API.
- **`useState`:** Stores local component state such as controlled form inputs (`doctorId`, `date`, `timeSlot`, `visitType` in `BookAppointmentPage.jsx`) and fetched lists (`appointments`, `loading`, `error` in `MyAppointmentsPage.jsx`).
- **`useEffect`:** Runs side effects after render—fetching `GET /doctors` on mount in `BookAppointmentPage.jsx` and `GET /appointments/my` in `MyAppointmentsPage.jsx`, with an `active` cleanup flag to avoid stale state updates.
- **`useContext` & `AuthContext`:** `AuthContext.jsx` shares `{ user, token, role, login, logout }` across the tree without prop drilling, persisting safe user metadata + JWT in `localStorage` (never passwords).
- **Controlled Inputs:** Inputs whose values come from React state (`value={statusFilter}` + `onChange`) so React is the single source of truth.
- **Derived State:** Values computed directly during render instead of duplicated in `useState`. In `BookAppointmentPage.jsx`, `payableFee` is derived from `selectedDoctor` and `visitType` (`Math.round(selectedDoctor.consultationFee * 0.8)` for video).
- **React Router & `ProtectedRoute`:** `App.jsx` defines `BrowserRouter` routes (`/`, `/book`, `/my-appointments`, `/doctor`). `ProtectedRoute.jsx` checks `token` and `role`, redirecting unauthenticated users to `/` and non-doctors away from `/doctor` to `/my-appointments`.
- **`Link` / `NavLink` vs. `<a href>`:** `NavBar.jsx` uses React Router `NavLink`/`Link` for client-side route transitions without reloading the page or wiping React state, whereas `<a href>` triggers a full browser document reload.
- **Fetch API & Bearer Auth:** `utils/api.js` wraps native `fetch`, attaches `Authorization: Bearer <token>`, preserves HTTP `status` in `ApiError`, and triggers `logout()` on `401` for protected calls (excluding `/auth/*` so wrong passwords don't loop).
- **Client-Side Filtering:** `MyAppointmentsPage.jsx` filters the already-fetched `appointments` array by `statusFilter` and `visitTypeFilter` in memory without issuing another `GET /appointments/my` request.
- **Immutable State Updates & Cancel Without Re-Fetch:** `handleCancel` in `MyAppointmentsPage.jsx` calls `PATCH /appointments/:id/cancel` and updates only the matching item via `prev.map(...)`, preserving the populated `doctorId` object without a full GET re-fetch.
- **`React.lazy`, `Suspense` & Code Splitting:** `App.jsx` declares `const DoctorPanel = React.lazy(() => import('./pages/DoctorPanel'))` at module scope and wraps it in `<Suspense fallback={...}>`. Vite splits `DoctorPanel` into its own chunk (`DoctorPanel-BpDcA8UK.js`, 3.68 kB raw). Because `ProtectedRoute` wraps `Suspense`, unauthenticated or patient users never download the doctor chunk.
- **Development vs. Production Builds:** Dev (`npm run dev`) serves unbundled ESM for instant HMR; Production (`npm run build`) minifies, tree-shakes, and splits chunks (`index-CKjbQyII.js` 306.29 kB raw / 95.32 kB gzip + `DoctorPanel-BpDcA8UK.js` 3.68 kB raw / 1.38 kB gzip).

---

## 18 Likely Viva Questions & Short Answers

1. **Why did you use Vite instead of Create React App?**  
   Vite uses native ES modules in dev for fast startup and Rollup in production for clean code-splitting and smaller bundles.
2. **Why is `payableFee` derived during render instead of stored in `useState`?**  
   Storing derived values in state risks desynchronization when `doctorId` or `visitType` changes; computing it during render guarantees consistency.
3. **Why does `AppointmentCard` format dates using `getUTCDate()`, `getUTCMonth()`, `getUTCFullYear()`?**  
   The backend stores dates at UTC midnight; local timezone methods could shift the date by one day in negative UTC offsets, whereas UTC methods always display the exact `DD/MM/YYYY` clinic date.
4. **Why is `AppointmentCard` kept presentational with `onCancel(appointmentNo)`?**  
   Separating presentation from API calls makes `AppointmentCard` reusable, easy to test, and keeps state ownership in `MyAppointmentsPage`.
5. **How does `MyAppointmentsPage` update a cancelled appointment without re-fetching?**  
   It finds the appointment's `_id` from `appointmentNo`, calls `PATCH /appointments/:id/cancel`, and replaces only that item in state using `prev.map(...)` while preserving the populated `doctorId` object.
6. **What happens if the user changes both Status and Visit Type filters?**  
   Both conditions are combined in a single `.filter()` pass over the `appointments` array in memory—zero extra network requests are sent.
7. **Why use `NavLink` / `Link` in `NavBar` instead of `<a href>`?**  
   `<a href>` reloads the entire HTML document and resets in-memory state; `NavLink` updates the URL via the History API and renders the matching route instantly.
8. **How do you prevent a redirect loop when login fails with 401?**  
   In `utils/api.js`, the global `unauthorizedHandler` (`logout()`) only runs when `response.status === 401`, a `token` was sent, and the path does not start with `/auth/`.
9. **Where is the JWT stored, and why never store the password?**  
   Only `{ user, token }` is stored in `localStorage` under `medislot_auth` (and cleared on logout). Passwords are never persisted on the client.
10. **How does `ProtectedRoute` protect `/doctor` from patients?**  
    It reads `role` from `useAuth()`. If `requiredRole === 'doctor'` and `role !== 'doctor'`, it returns `<Navigate to="/my-appointments" replace />`.
11. **Why is `ProtectedRoute` placed outside `<Suspense>` for `DoctorPanel`?**  
    So unauthorized users are redirected before `DoctorPanel` is rendered, preventing the browser from even requesting the lazy chunk.
12. **Did `React.lazy` reduce the total app size?**  
    No—it reduced the *initial* main JS bundle by 2.10 kB (~0.68%, from 308.39 kB to 306.29 kB raw) by moving `DoctorPanel` into a separate 3.68 kB chunk loaded on demand.
13. **Why did you use `React.lazy` at module scope instead of inside `App()`?**  
    Declaring `React.lazy` inside a component would recreate the lazy wrapper on every render, resetting component state and re-triggering Suspense.
14. **How do you handle a 409 double-booking conflict?**  
    `apiRequest` throws an `ApiError` containing the backend's `message` (`"Time slot already booked"`), which `BookAppointmentPage` displays in an alert banner while re-enabling the submit button.
15. **How do you prevent duplicate submissions while booking?**  
    `submitting` state disables the submit button while the `POST /appointments` request is in flight and is reset in `finally`.
16. **How is the 20% video discount calculated and verified?**  
    The frontend displays `Math.round(consultationFee * 0.8)` for preview, but does not send `fee` as authoritative—the backend computes and stores the final fee on `POST /appointments`.
17. **What does `useEffect` cleanup (`active = false`) prevent?**  
    If the user navigates away before `fetch` resolves, `active` is `false`, preventing `setState` calls on an unmounted component.
18. **Why import Bootstrap CSS only without Bootstrap JS?**  
    Bootstrap CSS provides responsive grid, spacing, and form styles cleanly, while React `useState` handles interactive toggles (like the mobile navbar) without DOM conflicts.
