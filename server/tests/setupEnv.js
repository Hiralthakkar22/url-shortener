process.env.NODE_ENV = "test";
process.env.DB_NAME = process.env.TEST_DB_NAME || "url_shortener_test";
process.env.REDIS_URL = process.env.TEST_REDIS_URL || "redis://localhost:6379/1";
