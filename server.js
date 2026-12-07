'''require("dotenv").config();'''
const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 10000;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL
    ? { rejectUnauthorized: false }
    : false,
});

function buildAnonToken(email, password) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanPassword = String(password || "");
  const pepper = process.env.AUTH_PEPPER || "sze-kutatoi-korkep-alap-kulcs-2026";
  const salt = crypto
    .createHash("sha256")
    .update(`${pepper}:${cleanEmail}`)
    .digest("hex")
    .slice(0, 32);

  return crypto
    .scryptSync(`${cleanEmail}:${cleanPassword}`, salt, 64)
    .toString("hex");
}

app.get("/", (_req, res) => {
  res.status(200).json({ status: "ok", message: "Backend fut." });
});

app.get("/api/test-db", async (_req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");
    return res.status(200).json({
      success: true,
      message: "Sikeres adatbázis kapcsolat!",
      serverTime: result.rows[0]?.current_time,
    });
  } catch (err) {
    console.error("Adatbázis teszt hiba:", err);
    return res.status(500).json({
      success: false,
      error: "Nem sikerült kapcsolódni az adatbázishoz.",
    });
  }
});

app.post("/api/auth/anon", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!String(email || "").trim() || !String(password || "").trim()) {
      return res.status(400).json({
        error: "E-mail-cím és jelszó megadása is szükséges.",
      });
    }

    const anonToken = buildAnonToken(email, password);

    const existing = await pool.query(
      "SELECT id, anon_user_token, created_at, last_login FROM users WHERE anon_user_token = $1",
      [anonToken]
    );

    if (existing.rows.length > 0) {
      const updated = await pool.query(
        "UPDATE users SET last_login = NOW() WHERE id = $1 RETURNING id, anon_user_token, created_at, last_login",
        [existing.rows[0].id]
      );
      return res.status(200).json({
        user: updated.rows[0],
        message: "Sikeres anonim belépés.",
      });
    }

    const inserted = await pool.query(
      "INSERT INTO users (anon_user_token, created_at, last_login) VALUES ($1, NOW(), NOW()) RETURNING id, anon_user_token, created_at, last_login",
      [anonToken]
    );

    return res.status(201).json({
      user: inserted.rows[0],
      message: "Új anonim azonosító létrehozva és beléptetve.",
    });
  } catch (err) {
    console.error("Anonim auth hiba:", err);
    return res.status(500).json({
      error: "Szerverhiba az anonim azonosítás során.",
    });
  }
});

app.use((err, _req, res, _next) => {
  console.error("Kezeletlen szerverhiba:", err);
  res.status(500).json({ error: "Váratlan szerverhiba történt." });
});

app.listen(PORT, () => {
  console.log(`A szerver fut a http://localhost:${PORT} címen`);
});
