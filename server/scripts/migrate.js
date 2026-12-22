const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const { db } = require("../src/config");

async function migrate() {
  const { database, ...connection } = db;
  const conn = await mysql.createConnection({ ...connection, multipleStatements: true });
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
  await conn.query(`USE \`${database}\``);
  await conn.query(fs.readFileSync(path.join(__dirname, "..", "db", "schema.sql"), "utf8"));
  await conn.end();
  console.log(`Database "${database}" is ready.`);
}

migrate().catch((err) => {
  console.error(`Migration failed: ${err.message}`);
  process.exit(1);
});
