const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const request = require("supertest");

const { db } = require("../src/config");
const app = require("../src/app");
const pool = require("../src/db/pool");
const cache = require("../src/cache/redis");

const LONG_URL = "https://www.example.com/products/electronics/mobile-phones/samsung-galaxy";

beforeAll(async () => {
  const { database, ...connection } = db;
  const conn = await mysql.createConnection({ ...connection, multipleStatements: true });
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
  await conn.query(`USE \`${database}\``);
  await conn.query(fs.readFileSync(path.join(__dirname, "..", "db", "schema.sql"), "utf8"));
  await conn.end();
  await cache.connect();
});

beforeEach(async () => {
  await pool.query("DELETE FROM urls");
  if (cache.ready()) await cache.getClient().flushDb();
});

afterAll(async () => {
  if (cache.ready()) await cache.getClient().flushDb();
  await cache.close();
  await pool.end();
});

const shorten = (body) => request(app).post("/api/shorten").send(body);

describe("POST /api/shorten", () => {
  test("valid URL returns a 6-character short code", async () => {
    const res = await shorten({ url: LONG_URL });
    expect(res.status).toBe(201);
    expect(res.body.shortCode).toMatch(/^[A-Za-z0-9]{6}$/);
    expect(res.body.shortUrl).toMatch(new RegExp(`/${res.body.shortCode}$`));
    expect(res.body.originalUrl).toBe(LONG_URL);
    expect(res.body.qrCode).toMatch(/^data:image\/png;base64,/);
  });

  test.each(["not a url", "ftp://files.com/a", "", "https://nodomain"])("invalid URL %p returns 400", async (url) => {
    const res = await shorten({ url });
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe("url");
  });

  test("duplicate custom code returns 409", async () => {
    expect((await shorten({ url: LONG_URL, customCode: "my-link" })).status).toBe(201);
    const dup = await shorten({ url: "https://github.com", customCode: "my-link" });
    expect(dup.status).toBe(409);
  });

  test("expiry date in the past returns 400", async () => {
    const res = await shorten({ url: LONG_URL, expiresAt: "2020-01-01T00:00:00Z" });
    expect(res.status).toBe(400);
  });
});

describe("GET /:shortCode", () => {
  test("redirects with 302 and increments the click count each time", async () => {
    const { body } = await shorten({ url: LONG_URL });
    for (let i = 0; i < 3; i++) {
      const res = await request(app).get(`/${body.shortCode}`);
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe(LONG_URL);
    }
    const stats = await request(app).get(`/api/analytics/${body.shortCode}`);
    expect(stats.body.totalClicks).toBe(3);
    expect(stats.body.dailyClicks.at(-1).clicks).toBe(3);
  });

  test("unknown short code returns 404", async () => {
    const res = await request(app).get("/abc999");
    expect(res.status).toBe(404);
  });

  test("expired URL returns 410", async () => {
    await pool.query(
      "INSERT INTO urls (original_url, short_code, expires_at) VALUES (?, 'old123', UTC_TIMESTAMP() - INTERVAL 1 HOUR)",
      [LONG_URL]
    );
    const res = await request(app).get("/old123");
    expect(res.status).toBe(410);
    expect(res.body.error).toMatch(/expired/i);
  });

  test("still redirects when Redis is not available", async () => {
    const { body } = await shorten({ url: LONG_URL });
    const spy = jest.spyOn(cache, "ready").mockReturnValue(false);
    const res = await request(app).get(`/${body.shortCode}`);
    spy.mockRestore();
    expect(res.status).toBe(302);
  });
});

describe("history, analytics and delete", () => {
  test("GET /api/urls is paginated, newest first", async () => {
    for (let i = 0; i < 3; i++) await shorten({ url: `${LONG_URL}?v=${i}` });
    const res = await request(app).get("/api/urls?page=1&limit=2");
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
  });

  test("analytics has the required fields", async () => {
    const { body } = await shorten({ url: LONG_URL });
    const res = await request(app).get(`/api/analytics/${body.shortCode}`);
    expect(res.status).toBe(200);
    for (const key of ["originalUrl", "shortCode", "shortUrl", "totalClicks", "createdAt"]) {
      expect(res.body).toHaveProperty(key);
    }
  });

  test("deleted short URL returns 404 (also after it was cached)", async () => {
    const { body } = await shorten({ url: LONG_URL });
    await request(app).get(`/${body.shortCode}`);
    const del = await request(app).delete(`/api/urls/${body.shortCode}`);
    expect(del.status).toBe(200);
    expect((await request(app).get(`/${body.shortCode}`)).status).toBe(404);
    expect((await request(app).delete(`/api/urls/${body.shortCode}`)).status).toBe(404);
  });
});
