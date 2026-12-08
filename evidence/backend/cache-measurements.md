# Task 5 cache measurements

Recorded 2026-12-08T08:15:29.687Z using Node.js v24.18.0 against http://localhost:5000/api/v1.

Automated HTTP: used the Postman collection base URL and the same login, availability update and list calls. One full cycle warmed MongoDB and the HTTP connection pool and was discarded. Each recorded cycle logged in as the seeded doctor, PATCHed one doctor with their current availability, then made two consecutive GET requests. Timing began before fetch and ended after consuming the entire body. Both GETs in each pair returned HTTP 200 with identical bodies.

| Cycle | First X-Cache | First response (ms) | Second X-Cache | Second response (ms) |
|---|---|---:|---|---:|
| 1 | MISS | 16.449 | HIT | 11.358 |
| 2 | MISS | 12.901 | HIT | 14.536 |
| 3 | MISS | 16.056 | HIT | 12.448 |

Average MISS **15.136 ms**. Average HIT **12.781 ms**. Percentage reduction **15.56%**, calculated as (MISS − HIT) / MISS × 100 before rounding.

The average cached request was 15.56% lower across these three local pairs.

This automated, three-pair loopback sample measures a three-doctor listing. Connection reuse, client scheduling and timer resolution may affect results. Postman timings and load measurements remain separate.

## Postman runtime (Newman CLI) comparison

Newman 6.2.3 ran collection requests 03 → 11 → 04 → 05 directly against port 5000 with timingMode=true. One cycle was discarded for warm-up. Values are Postman runtime responseTime readings in whole milliseconds. Desktop UI screenshots remain a separate deliverable.

| Cycle | First X-Cache | MISS (ms) | Second X-Cache | HIT (ms) |
|---|---|---:|---|---:|
| 1 | MISS | 3 | HIT | 1 |
| 2 | MISS | 3 | HIT | 2 |
| 3 | MISS | 5 | HIT | 2 |

Average MISS **3.667 ms**. Average HIT **1.667 ms**. Percentage reduction **54.55%**.

In this three-pair CLI sample the average HIT was 54.55% lower than average MISS. Whole-millisecond timing is coarse for these local requests.
