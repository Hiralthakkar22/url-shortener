const { createClient } = require("redis");
const { redis } = require("../config");

let client = null;
let lastWarn = 0;

function warn(message) {
  if (process.env.NODE_ENV === "test") return;
  if (Date.now() - lastWarn > 10000) {
    console.warn(`[cache] ${message}`);
    lastWarn = Date.now();
  }
}

function connect() {
  if (!redis.url) return Promise.resolve();
  client = createClient({
    url: redis.url,
    disableOfflineQueue: true,
    socket: { connectTimeout: 2000, reconnectStrategy: (n) => Math.min(n * 500, 5000) },
  });
  client.on("error", (err) => warn(`Redis unavailable (${err.code || err.message}), using MySQL only`));
  return client.connect().catch((err) => warn(err.message));
}

const ready = () => Boolean(client && client.isReady);

async function get(key) {
  if (!ready()) return null;
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

async function set(key, value, ttl = redis.ttlSeconds) {
  if (!ready()) return;
  try {
    await client.set(key, JSON.stringify(value), { EX: ttl });
  } catch {
    // cache is optional
  }
}

async function del(key) {
  if (!ready()) return;
  try {
    await client.del(key);
  } catch {
    // cache is optional
  }
}

async function close() {
  if (client && client.isOpen) await client.close().catch(() => {});
}

module.exports = { connect, get, set, del, ready, close, getClient: () => client };
