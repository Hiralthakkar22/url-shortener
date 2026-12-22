const pool = require("../db/pool");

const COLUMNS = "id, original_url, short_code, click_count, created_at, expires_at";

async function create({ originalUrl, shortCode, expiresAt }) {
  const [result] = await pool.execute(
    "INSERT INTO urls (original_url, short_code, expires_at) VALUES (?, ?, ?)",
    [originalUrl, shortCode, expiresAt]
  );
  return findById(result.insertId);
}

async function findById(id) {
  const [rows] = await pool.execute(`SELECT ${COLUMNS} FROM urls WHERE id = ?`, [id]);
  return rows[0] || null;
}

async function findByCode(shortCode) {
  const [rows] = await pool.execute(`SELECT ${COLUMNS} FROM urls WHERE short_code = ?`, [shortCode]);
  return rows[0] || null;
}

async function findPage({ limit, offset }) {
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM urls ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    [limit, offset]
  );
  const [[{ total }]] = await pool.query("SELECT COUNT(*) AS total FROM urls");
  return { rows, total };
}

async function recordClick(id) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute("UPDATE urls SET click_count = click_count + 1 WHERE id = ?", [id]);
    await conn.execute("INSERT INTO url_clicks (url_id) VALUES (?)", [id]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function dailyClicks(id, days = 7) {
  const [rows] = await pool.execute(
    `SELECT DATE_FORMAT(clicked_at, '%Y-%m-%d') AS day, COUNT(*) AS clicks
     FROM url_clicks
     WHERE url_id = ? AND clicked_at >= UTC_DATE() - INTERVAL ? DAY
     GROUP BY day ORDER BY day`,
    [id, days - 1]
  );
  return rows;
}

async function removeByCode(shortCode) {
  const [result] = await pool.execute("DELETE FROM urls WHERE short_code = ?", [shortCode]);
  return result.affectedRows > 0;
}

module.exports = { create, findByCode, findPage, recordClick, dailyClicks, removeByCode };
