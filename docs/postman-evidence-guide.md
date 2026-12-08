# MediSlot Postman evidence guide

Import [MediSlot Set B evidence](../evidence/backend/MediSlot.postman_collection.json) into Postman Desktop and select a private local environment. Add `patientPassword` with a disposable password and `doctorPassword` from `DEMO_DOCTOR_PASSWORD` in `backend/.env`. Mark both sensitive. Leave the other values at their defaults. The scripts will set generated IDs, dates and tokens in the selected environment. Keep this environment local and omit credentials and tokens from screenshots and exports.

The API is at `http://localhost:5000/api/v1`. Close other clients polling the doctors list while taking cache screenshots, since a competing request can warm the cache between the update and your first read.

## Requests and screenshots

| Order | Request | Expected result and screenshot |
|---|---|---|
| 01 | Register Patient | **201**. Capture the safe response showing role `patient`. A unique fictional email is generated. |
| 02 | Login Patient | **200**. The token is captured automatically. Capture a cropped view of the status and safe user fields if login evidence is needed. |
| 03 | Login Doctor | **200**. The doctor token is captured automatically. Hide the token and show the doctor role if needed. |
| 04 | List Doctors — MISS | **200**, `X-Cache: MISS`. Capture the response Headers tab with status and response time visible. A pre-request script selects an available doctor and sends its current availability to clear the cache. |
| 05 | List Doctors — HIT | **200**, `X-Cache: HIT`. Send immediately after 04 and capture the same view. |
| 06 | Book Appointment — 201 | **201**, `booked`, `video`, server-calculated fee and appointment number. Capture the response body. If a random slot returns 409, resend 06 to pick another slot. |
| 07 | Duplicate Booking — 409 | **409**, `Time slot already booked`. Capture the body and status. |
| 08 | My Appointments | **200**. Show the saved appointment and its populated doctor name and specialization. |
| 09 | Cancel Appointment | **200**, `cancelled`. Capture the updated status. |
| 10 | Update Appointment Status | **200**, `checked-in`. The pre-request script rebooks the released slot as in-person. Send 10 twice more for **200** `in-consultation` and **200** `completed`. Capture the transitions required by the rubric. |
| 11 | Update Doctor Availability | **200**. Capture the returned `isAvailable` value. This sets the existing boolean and clears the cache. |
| 12 | Database Validation Error | **400**, `Validation failed`, and `Phone must contain exactly 10 digits`. Capture the response status and JSON. The request sends a nonempty string `123`, which passes the controller's required-fields check and fails the Mongoose `User` schema validator. |

## Three Postman measurement pairs

Run 03 → 11 → 04 → 05 once without recording to warm the database and Postman client. Then set the private environment's `timingMode` to the string `true`; 04 now sends a plain GET. Run **03 → 11 → 04 → 05** three times. Record the response time in the Postman response header and verify each pair is MISS then HIT. If a pair shows unexpected headers, discard the whole pair and repeat that cycle. Average the three valid times in each column, then calculate `(average MISS − average HIT) / average MISS × 100`. Remove `timingMode` to restore 04's automatic invalidation. Keep the Postman readings alongside the screenshots and label the [automated loopback measurements](../evidence/backend/cache-measurements.md) separately.

## Console and MongoDB screenshots

For the already-running backend, open a PowerShell terminal at the project root and run:

```powershell
Get-Content -LiteralPath .\backend\secrets\server.log -Tail 5 -Wait
```

Send 06 once. Wait about two seconds and take a terminal screenshot showing the HTTP 201 completion line and both timestamped `[REMINDER]` lines for the same booking. The HTTP 201 line should precede `done`. The [recorded console evidence](../evidence/backend/reminder-evidence.txt) includes the actual elapsed times.

In Compass, connect using the local configuration in `backend/.env`. Open `medislot_24dit021` → `Appointment`. Use this filter for the saved evidence record:

```json
{ "appointmentNo": "MS1796717730449613746" }
```

Capture the document, then the Indexes tab showing `patientId_1_date_-1` and `doctor_slot`. Show the latter's unique setting and partial filter for `booked`, `checked-in`, `in-consultation` and `completed`. If Compass collapses the filter details, use `db.getSiblingDB('medislot_24dit021').getCollection('Appointment').getIndexes()` in mongosh and capture the result. The database evidence file includes the saved record and the actual index definitions. [MongoDB evidence](../evidence/backend/mongodb-evidence.json)
