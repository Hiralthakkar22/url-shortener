const app = require("./app");
const pool = require("./db/pool");
const cache = require("./cache/redis");
const { port, db, redis } = require("./config");

async function start() {
  try {
    await pool.query("SELECT 1");
    console.log(`MySQL connected (${db.host}:${db.port}/${db.database})`);
  } catch (err) {
    console.error(`Cannot connect to MySQL: ${err.message}`);
    process.exit(1);
  }

  if (redis.url) cache.connect();
  else console.log("REDIS_URL not set, running without cache");

  const server = app.listen(port, () => console.log(`URL Shortener API running on http://localhost:${port}`));

  const shutdown = async () => {
    server.close();
    await pool.end().catch(() => {});
    await cache.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start();
