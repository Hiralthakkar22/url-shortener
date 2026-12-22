const HttpError = require("./HttpError");

const RESERVED = new Set(["api", "health", "favicon.ico", "assets"]);
const CODE_PATTERN = /^[A-Za-z0-9_-]{4,20}$/;

function validateUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "url is required";
  if (value.length > 2048) return "url is too long (max 2048 characters)";
  let parsed;
  try {
    parsed = new URL(value.trim());
  } catch {
    return "url must be a valid URL, e.g. https://example.com/page";
  }
  if (!["http:", "https:"].includes(parsed.protocol)) return "url must start with http:// or https://";
  if (!parsed.hostname.includes(".") && parsed.hostname !== "localhost") return "url must have a valid domain";
  return null;
}

function validateCustomCode(value) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !CODE_PATTERN.test(value)) {
    return "customCode must be 4-20 characters: letters, numbers, - or _";
  }
  if (RESERVED.has(value.toLowerCase())) return `customCode "${value}" is reserved`;
  return null;
}

function validateExpiresAt(value) {
  if (value === undefined || value === null || value === "") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "expiresAt must be a valid date, e.g. 2027-01-31T23:59:00Z";
  if (date <= new Date()) return "expiresAt must be in the future";
  return null;
}

function validateShortenBody(body = {}) {
  const errors = [];
  const checks = [
    ["url", validateUrl(body.url)],
    ["customCode", validateCustomCode(body.customCode)],
    ["expiresAt", validateExpiresAt(body.expiresAt)],
  ];
  for (const [field, message] of checks) if (message) errors.push({ field, message });
  if (errors.length) throw new HttpError(400, "Validation failed", errors);

  return {
    url: body.url.trim(),
    customCode: body.customCode || null,
    expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
  };
}

function validatePagination(query = {}) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 10 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1) throw new HttpError(400, "page must be a whole number, 1 or more");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new HttpError(400, "limit must be a whole number between 1 and 100");
  }
  return { page, limit };
}

module.exports = { validateShortenBody, validatePagination, CODE_PATTERN };
