# Postman Desktop cache timings

Postman Desktop 12.40.0 sent the six measured requests to the live local `GET /api/v1/doctors` endpoint. The first 20 ms MISS was a warm-up and was excluded. Before each recorded pair, an authenticated local API call PATCHed the current availability value to invalidate the cache without changing the doctor’s availability. The next two requests were sent in the Postman desktop client.

| Pair | Recorded MISS | Recorded HIT |
|---|---:|---:|
| 1 | [6 ms](postman-desktop-cache-1-miss.jpg) | [3 ms](postman-desktop-cache-1-hit.jpg) |
| 2 | [5 ms](postman-desktop-cache-2-miss.jpg) | [3 ms](postman-desktop-cache-2-hit.jpg) |
| 3 | [4 ms](postman-desktop-cache-3-miss.jpg) | [3 ms](postman-desktop-cache-3-hit.jpg) |
| Mean | **5 ms** | **3 ms** |

The mean HIT was **40% lower** over these three local pairs. Postman displayed whole milliseconds. The screenshots show the live response code, timing, and `X-Cache` header.
