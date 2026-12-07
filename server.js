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
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
});

const ADMIN_SECRET = process.env.ADMIN_SECRET || process.env.AUTH_PEPPER || "sze-admin-titok-2026";
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || "sze-forms-webhook-2026";

function buildEmailHash(email) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const pepper = process.env.AUTH_PEPPER || "sze-kutatoi-korkep-alap-kulcs-2026";
  return crypto.createHmac("sha256", pepper).update(cleanEmail).digest("hex");
}

function buildAnonToken(email, password) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanPassword = String(password || "");
  const pepper = process.env.AUTH_PEPPER || "sze-kutatoi-korkep-alap-kulcs-2026";
  const salt = crypto
    .createHash("sha256")
    .update(`${pepper}:${cleanEmail}`)
    .digest("hex")
    .slice(0, 32);
  return crypto.scryptSync(`${cleanEmail}:${cleanPassword}`, salt, 64).toString("hex");
}

function verifyStaffPassword(plainPassword, storedHash) {
  if (!storedHash) return false;
  const cleanStored = String(storedHash).trim();
  const sha256Hex = crypto.createHash("sha256").update(String(plainPassword)).digest("hex");

  const a = Buffer.from(cleanStored.toLowerCase());
  const b = Buffer.from(sha256Hex.toLowerCase());
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
    return true;
  }

  const pA = Buffer.from(cleanStored);
  const pB = Buffer.from(String(plainPassword));
  return pA.length === pB.length && crypto.timingSafeEqual(pA, pB);
}

function createAdminToken(staffRow) {
  const exp = Date.now() + 1000 * 60 * 60 * 12;
  const payload = Buffer.from(
    JSON.stringify({
      id: staffRow.id,
      email: staffRow.email,
      role: staffRow.role || "admin",
      exp,
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", ADMIN_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyAdminToken(authHeader) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", ADMIN_SECRET).update(payload).digest("base64url");

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const admin = verifyAdminToken(req.headers.authorization);
  if (!admin) return res.status(401).json({ error: "Admin jogosultság szükséges." });
  req.admin = admin;
  next();
}

const DEFAULT_SURVEYS = [
  {
    number: "01",
    title: "Munka–magánélet egyensúly",
    description: "A szakmai feladatok, a magánélet és a feltöltődés közötti egyensúlyt vizsgálja.",
    estimated_time: "6 perc",
    forms_url: "",
  },
  {
    number: "02",
    title: "Kutatási motiváció",
    description: "Feltárja, mely belső és külső tényezők ösztönzik vagy hátráltatják a kutatómunkát.",
    estimated_time: "8 perc",
    forms_url: "",
  },
  {
    number: "03",
    title: "Források és támogatás",
    description: "A rendelkezésre álló idő, finanszírozás és intézményi erőforrások szerepét méri fel.",
    estimated_time: "5 perc",
    forms_url: "",
  },
  {
    number: "04",
    title: "Mentális jóllét",
    description: "A lelki egyensúly, a stressz és az egyetemi mindennapok kapcsolatára kérdez rá.",
    estimated_time: "7 perc",
    forms_url: "",
  },
  {
    number: "05",
    title: "Szakmai kapcsolatok",
    description: "A mentorálás, a kollégákkal való együttműködés és a szakmai közösség hatását vizsgálja.",
    estimated_time: "6 perc",
    forms_url: "",
  },
  {
    number: "06",
    title: "Munkaterhelés",
    description: "Az oktatási, adminisztratív és kutatási feladatok megoszlásáról ad átfogó képet.",
    estimated_time: "5 perc",
    forms_url: "",
  },
];

app.get("/", (_req, res) => {
  res.status(200).json({ status: "ok", message: "Backend fut." });
});

app.get("/api/test-db", async (_req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");
    return res.status(200).json({ success: true, serverTime: result.rows[0]?.current_time });
  } catch (err) {
    console.error("Adatbázis teszt hiba:", err);
    return res.status(500).json({ success: false, error: "Adatbázis kapcsolódási hiba." });
  }
});

app.post("/api/auth/anon", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");

    if (!cleanEmail || !cleanPassword.trim()) {
      return res.status(400).json({ error: "E-mail-cím és jelszó megadása is szükséges." });
    }

    const staffResult = await pool.query(
      `SELECT id, eduid_identifier, full_name, password_hash
