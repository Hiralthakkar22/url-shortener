require("dotenv").config({ quiet: true });

const int = (v, d) => (Number.isNaN(parseInt(v, 10)) ? d : parseInt(v, 10));

module.exports = {
  port: int(process.env.PORT, 8080),
  baseUrl: (process.env.BASE_URL || "http://localhost:8080").replace(/\/+$/, ""),
  corsOrigin: process.env.CORS_ORIGIN || "*",
  db: {
    host: process.env.DB_HOST || "localhost",
    port: int(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "url_shortener",
    // MySQL 8 auth without TLS (local/Docker only)
    allowPublicKeyRetrieval: (process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL || "true") === "true",
  },
  redis: {
    url: process.env.REDIS_URL || "",
    ttlSeconds: int(process.env.CACHE_TTL_SECONDS, 3600),
  },
};
