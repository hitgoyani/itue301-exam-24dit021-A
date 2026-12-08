# MediSlot backend viva

## Concepts in our code

| Concept | Where it appears and why we used it |
|---|---|
| Folder structure | `server.js` wires the app. `routes/` associates URLs and middleware, `controllers/` implements use cases, `models/` declares data, and `config/` sets up MongoDB and caching. `events/` and `listeners/` keep the reminder separate from booking. |
| Express request lifecycle | The logger attaches a finish callback, CORS and JSON middleware run, and the router selects the chain for that method and path. A controller sends JSON or an error reaches the final error handler. |
| Middleware ordering | `requestLogger` runs before parsing, so malformed JSON still produces a request log. Booking uses `authGuard`, then `authorize`, then `validateAppointment` before its controller reads MongoDB. |
| JWT | `authController.login` signs ID and role with HS256 and a one-hour expiration. `authGuard` verifies the signature, algorithm, expiration and claim shape before attaching `req.user`. |
| bcrypt | Registration hashes the password with bcrypt cost 12. Login explicitly selects the stored hash and uses `bcrypt.compare`. Responses use a list of safe fields. |
| Authentication and authorization | Authentication checks the Bearer token. Authorization decides what the role can do, and cancellation checks the individual owner. |
| REST and HTTP | Routes address users' appointments and doctors using GET, POST and PATCH. A saved booking returns 201, an occupied slot 409, and invalid data 400. |
| Richardson Level 2 | The API uses resource URIs and the semantics of HTTP methods and status codes. `GET /doctors` reads a collection and `PATCH /appointments/:id/status` updates a booking. |
| Mongoose schema and model | A schema defines fields, validators and indexes. A model built from it exposes operations such as `Appointment.create()` and `findOneAndUpdate()`. |
| ObjectId and populate | An appointment stores its doctor and patient as ObjectIds. `listMyAppointments` populates `doctorId` with the doctor's name and specialization for display. |
| Compound and partial unique indexes | The history index combines patient and descending date. The slot index combines doctor, date and slot and enforces uniqueness only for occupied statuses, including completed. |
| Double-booking race | Two requests can both find the slot open. MongoDB admits one insert using the partial unique index, and the duplicate-key handler returns 409 to the other request. |
| Atomic conditional updates | Cancellation requires the owner and current `booked` status in the update filter. The status route also uses the previously read status in its update filter, so a stale request cannot overwrite a winning update. |
| UTC date normalization | `validateAppointment` checks the campus calendar in Asia/Kolkata. It stores the accepted day as UTC midnight so all callers use one database value for that calendar date. |
| Fee calculation | The booking controller gets the fee from the current Doctor record. In-person uses the full fee and video uses the rounded 80% value. |
| Cache HIT, MISS, TTL and invalidation | `doctorController` uses the `doctors:all` key with a 60-second TTL. A HIT uses memory, a MISS queries MongoDB, and successful PATCH clears the cache. A generation check stops an older read from refilling it after invalidation. |
| EventEmitter and asynchronous listeners | The shared emitter calls listeners synchronously when emitted. Booking schedules emission after sending 201, and the async reminder listener returns a promise while its timer waits. Rejected promises and synchronous listener throws are logged safely. |
| Node.js event loop | While MongoDB or the reminder timer is pending, Node can handle other requests. When the relevant work is ready, Node resumes the callback or async function. |
| Why the timer does not delay HTTP | The response is sent before `setImmediate` emits the event. `await setTimeout(2000)` suspends the reminder function and leaves the process free to work. |
| Three backend instances | All three can share MongoDB and the JWT signing configuration. MongoDB still enforces slot uniqueness across instances, but each instance would have its own doctors cache and reminder timer. |
| Redis and durable queues | Redis could share cache state or distribute invalidation. A durable queue could persist reminder jobs so a worker can retry after a process failure. Neither is a dependency in this project. |
| Stateless architecture | We keep no login session on the API process. Requests carry a signed token, appointments live in MongoDB, and the per-process cache can be rebuilt on demand. |

## Fifteen likely viva questions

1. **Why does registration always produce a patient?** The controller only accepts name, email, password and phone. Mongoose applies the patient role default.
2. **Why use both a valid JWT and a role check?** A valid token identifies the caller. The role check limits which actions that caller can take.
3. **Why explicitly select the password on login?** The schema excludes the hash from ordinary reads. Login needs it for comparison, and the API response uses an explicit safe field list.
4. **Why is the logger before the JSON parser?** It attaches to response completion before parsing can fail. That lets it record the final 400 as well as successful requests.
5. **How do you detect February 30?** The validator parses a UTC-midnight date and compares its ISO calendar part with the submitted string. An impossible day either fails parsing or normalizes to a different day.
6. **Why does the patient not send the fee?** The server needs a trustworthy fee. It reads the doctor record and applies the visit-type formula.
7. **Why use both a query and a unique index for conflicts?** The query can reject an existing booking early. MongoDB handles the race when two requests both pass that query.
8. **Why can a cancelled slot be reused?** Cancelled documents remain in history and fall outside the partial unique index. A fresh booked document for the slot can then be inserted.
9. **Why does a completed slot stay occupied?** Completed is in the index filter. The API therefore retains the completed visit's reservation for that exact doctor, date and slot.
10. **What if a patient cancels while a doctor checks the patient in?** Both updates require `booked` in their filters. Once one changes it, the other update no longer matches.
11. **What does `populate()` do here?** It resolves the stored Doctor ObjectId and includes selected doctor fields in the history response.
12. **What does `X-Cache` mean?** A MISS required a MongoDB read. A HIT was served from our process-local cache; an availability update clears that key.
13. **Does emitting the event create another thread?** EventEmitter invokes its listeners on the same event loop. The listener's scheduled timer lets it pause and resume without blocking the booking request.
14. **What happens if a reminder listener throws?** Synchronous throws and rejected listener promises reach the generic reminder error logger. The successful booking has already been saved and returned.
15. **Can you scale this to three instances?** Yes with shared MongoDB and signing configuration. Shared cache invalidation and a durable job queue would make cache and reminder behavior more consistent across processes.
