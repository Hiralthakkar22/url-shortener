const QRCode = require("qrcode");
const urlModel = require("../models/urlModel");
const cache = require("../cache/redis");
const { generateShortCode } = require("../utils/shortCode");
const HttpError = require("../utils/HttpError");
const { baseUrl } = require("../config");

const MAX_ATTEMPTS = 5;
const cacheKey = (code) => `url:${code}`;
const isExpired = (expiresAt) => Boolean(expiresAt && new Date(expiresAt) <= new Date());

function toDto(row) {
  return {
    id: row.id,
    originalUrl: row.original_url,
    shortCode: row.short_code,
    shortUrl: `${baseUrl}/${row.short_code}`,
    clickCount: row.click_count,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    isExpired: isExpired(row.expires_at),
  };
}

async function shorten({ url, customCode, expiresAt }) {
  if (customCode) {
    try {
      const row = await urlModel.create({ originalUrl: url, shortCode: customCode, expiresAt });
      return withQr(toDto(row));
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY") throw new HttpError(409, `Short code "${customCode}" is already taken`);
      throw err;
    }
  }

  // The UNIQUE index is the real guarantee; on a rare collision, try a new code.
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const row = await urlModel.create({ originalUrl: url, shortCode: generateShortCode(), expiresAt });
      return withQr(toDto(row));
    } catch (err) {
      if (err.code !== "ER_DUP_ENTRY") throw err;
    }
  }
  throw new HttpError(500, "Could not generate a unique short code, please try again");
}

async function withQr(dto) {
  return { ...dto, qrCode: await QRCode.toDataURL(dto.shortUrl, { margin: 1, width: 240 }) };
}

// Used by the redirect route: Redis first, MySQL on a miss.
async function resolve(shortCode) {
  let entry = await cache.get(cacheKey(shortCode));
  if (!entry) {
    const row = await urlModel.findByCode(shortCode);
    if (!row) throw new HttpError(404, "Short URL not found");
    entry = { id: row.id, originalUrl: row.original_url, expiresAt: row.expires_at };
    await cache.set(cacheKey(shortCode), entry);
  }
  if (isExpired(entry.expiresAt)) throw new HttpError(410, "This short URL has expired");

  await urlModel.recordClick(entry.id);
  return entry.originalUrl;
}

async function list({ page, limit }) {
  const { rows, total } = await urlModel.findPage({ limit, offset: (page - 1) * limit });
  return {
    data: rows.map(toDto),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function analytics(shortCode) {
  const row = await urlModel.findByCode(shortCode);
  if (!row) throw new HttpError(404, "Short URL not found");
  const daily = await urlModel.dailyClicks(row.id, 7);
  const dto = toDto(row);
  return withQr({ ...dto, totalClicks: dto.clickCount, dailyClicks: fillLastDays(daily, 7) });
}

function fillLastDays(rows, days) {
  const counts = new Map(rows.map((r) => [r.day, Number(r.clicks)]));
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    result.push({ date: day, clicks: counts.get(day) || 0 });
  }
  return result;
}

async function remove(shortCode) {
  const deleted = await urlModel.removeByCode(shortCode);
  if (!deleted) throw new HttpError(404, "Short URL not found");
  await cache.del(cacheKey(shortCode));
}

module.exports = { shorten, resolve, list, analytics, remove };
