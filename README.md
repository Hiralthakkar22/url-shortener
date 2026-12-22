# URL Shortener

A full-stack URL shortener. Paste a long URL, get a short link like `http://localhost:8080/aB3x9Q`, share it, and see how many times it was opened.

- **Frontend:** React (Vite)
- **Backend:** Node.js + Express (REST API)
- **Database:** MySQL 8
- **Cache (optional):** Redis
- **Extras:** custom short codes, expiry dates, QR codes, paginated history, daily click analytics, Docker Compose, Jest tests

![App screenshot](docs/screenshot.png)

---

## Quick start with Docker

Needs Docker Desktop.

```bash
git clone https://github.com/Hiralthakkar22/url-shortener.git
cd url-shortener
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8080 |
| MySQL | localhost:3306 |
| Redis | localhost:6379 |

The `urls` table is created automatically from `server/db/schema.sql` the first time MySQL starts.
Stop everything with `docker compose down` (add `-v` to also delete the data).

## Run without Docker

Needs Node.js 20+ and MySQL 8. Redis is optional.

**Backend**

```bash
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env  (then set your MySQL password)
npm run migrate           # creates the database and tables
npm run dev               # http://localhost:8080
```

**Frontend** (in a second terminal)

```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

To run without Redis, leave `REDIS_URL` empty in `server/.env`. Everything still works, it just reads from MySQL every time.

---

## API

Base URL: `http://localhost:8080`. A Postman collection is in [`postman/`](postman/URL-Shortener.postman_collection.json).

| Method | Endpoint | Description | Success |
|---|---|---|---|
| POST | `/api/shorten` | Create a short URL | `201` |
| GET | `/:shortCode` | Redirect to the original URL and count the click | `302` |
| GET | `/api/analytics/:shortCode` | Details and click statistics for one short URL | `200` |
| GET | `/api/urls?page=1&limit=10` | All short URLs, newest first, paginated | `200` |
| DELETE | `/api/urls/:shortCode` | Delete a short URL | `200` |
| GET | `/health` | API status and whether Redis is connected | `200` |

### POST /api/shorten

```json
{
  "url": "https://www.example.com/products/electronics/mobile-phones/samsung-galaxy",
  "customCode": "galaxy",
  "expiresAt": "2027-01-31T23:59:00Z"
}
```

`customCode` and `expiresAt` are optional.

```json
201 Created
{
  "id": 1,
  "originalUrl": "https://www.example.com/products/electronics/mobile-phones/samsung-galaxy",
  "shortCode": "galaxy",
  "shortUrl": "http://localhost:8080/galaxy",
  "clickCount": 0,
  "createdAt": "2026-12-22T13:18:16.000Z",
  "expiresAt": "2027-01-31T23:59:00.000Z",
  "isExpired": false,
  "qrCode": "data:image/png;base64,..."
}
```

### GET /:shortCode

- Code exists and is not expired: `302 Found` with a `Location` header pointing to the original URL. The click count goes up by 1.
- Code does not exist (or was deleted): `404 Not Found`
- Code has expired: `410 Gone` with `{"error": "This short URL has expired"}`

### GET /api/analytics/:shortCode

```json
200 OK
{
  "originalUrl": "https://www.example.com/...",
  "shortCode": "galaxy",
  "shortUrl": "http://localhost:8080/galaxy",
  "totalClicks": 3,
  "createdAt": "2026-12-22T13:18:16.000Z",
  "expiresAt": null,
  "isExpired": false,
  "dailyClicks": [
    { "date": "2026-12-16", "clicks": 0 },
    { "date": "2026-12-22", "clicks": 3 }
  ],
  "qrCode": "data:image/png;base64,..."
}
```

`dailyClicks` always has the last 7 days, including days with 0 clicks.

### GET /api/urls

```json
200 OK
{
  "data": [ { "shortCode": "galaxy", "shortUrl": "...", "originalUrl": "...", "clickCount": 3, ... } ],
  "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

### Errors

All errors look like this:

```json
{ "error": "Validation failed", "details": [ { "field": "url", "message": "url must be a valid URL, e.g. https://example.com/page" } ] }
```

| Status | When |
|---|---|
| `400` | Invalid URL, invalid custom code, expiry date in the past, invalid page/limit, broken JSON |
| `404` | Short code or route not found |
| `409` | Custom short code is already taken |
| `410` | Short URL has expired |
| `500` | Unexpected server error |

---

## How it works

### Short code generation

A random 6-character code is picked from `a-z A-Z 0-9` (62 characters, about 56 billion combinations) using Node's `crypto.randomInt`. The `short_code` column has a `UNIQUE` index, so the database itself guarantees no two links share a code. In the rare case of a collision, a new code is generated (up to 5 tries).

### Redirect and click tracking

1. Look up the short code (Redis first, then MySQL)
2. Not found: `404`. Expired: `410`
3. In one transaction: `click_count = click_count + 1` on `urls`, and a new row in `url_clicks` with the time
4. Send `302` to the original URL

`302` (temporary) is used instead of `301` (permanent) because browsers cache `301` redirects. With `301`, repeat visits would skip the server and the clicks would not be counted.

### Caching (Redis)

The redirect is the most-used endpoint, so its lookup is cached under `url:<shortCode>` for 1 hour. The click count is always written to MySQL, so the numbers stay correct. Deleting a URL also removes its cache entry. If Redis is down or not configured, the app keeps working with MySQL only.

### Database

```sql
urls        (id, original_url, short_code UNIQUE, click_count, created_at, expires_at)
url_clicks  (id, url_id → urls.id ON DELETE CASCADE, clicked_at)
```

`url_clicks` stores one row per click, which is what the daily statistics are built from. Deleting a URL deletes its clicks too (`ON DELETE CASCADE`).

---

## Test scenarios

| Scenario | Expected | Result |
|---|---|---|
| Submit a valid URL | Short URL generated | `201` |
| Submit an invalid URL | Validation error | `400` |
| Open a generated short URL | Redirect to the original URL | `302` |
| Open an invalid short code | Not found | `404` |
| Open a short URL multiple times | Click count goes up each time | `click_count` + 1 per visit |
| Delete a short URL | Short URL stops working | `404` |
| Duplicate custom code | Conflict error | `409` |
| Open an expired URL | Expired response | `410` |

These are covered by automated tests. To run them (needs MySQL and Redis running, e.g. `docker compose up -d mysql redis`):

```bash
cd server
npm test
```

The tests use a separate database (`url_shortener_test`) and Redis database 1.

---

## Project structure

```
url-shortener/
├── client/                    React frontend
│   └── src/
│       ├── App.jsx            Page layout and state
│       ├── api.js             Calls to the backend
│       ├── useCopy.js         Copy-to-clipboard hook
│       └── components/
│           ├── ShortenForm.jsx    URL input, custom code, expiry
│           ├── ResultCard.jsx     Short URL, copy button, QR code
│           ├── HistoryTable.jsx   History with clicks, delete, pagination
│           └── AnalyticsPanel.jsx Totals and 7-day click chart
├── server/                    Express backend
│   ├── src/
│   │   ├── app.js             Express setup and routes
│   │   ├── server.js          Starts the server
│   │   ├── config/            Settings from .env
│   │   ├── routes/            API routes
│   │   ├── controllers/       Request and response handling
│   │   ├── services/          Business logic (codes, redirect, cache)
│   │   ├── models/            SQL queries
│   │   ├── cache/             Redis client
│   │   ├── middleware/        Error handling
│   │   └── utils/             Validation, short code generator
│   ├── db/schema.sql          Database schema
│   ├── scripts/migrate.js     npm run migrate
│   └── tests/                 Jest + Supertest
├── postman/                   Postman collection
└── docker-compose.yml
```
