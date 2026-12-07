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

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@admin.hu").trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin";
const ADMIN_SECRET = process.env.ADMIN_SECRET || process.env.AUTH_PEPPER || "sze-admin-titok-2026";

function buildEmailHash(email) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const pepper = process.env.AUTH_PEPPER || "sze-kutatoi-korkep-alap-kulcs-2026";
  return crypto
    .createHmac("sha256", pepper)
    .update(cleanEmail)
    .digest("hex");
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

  return crypto
    .scryptSync(`${cleanEmail}:${cleanPassword}`, salt, 64)
    .toString("hex");
}

function createAdminToken(email) {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 óra
  const payload = Buffer.from(JSON.stringify({ email, exp })).toString("base64url");
  const sig = crypto
    .createHmac("sha256", ADMIN_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyAdminToken(authHeader) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", ADMIN_SECRET)
    .update(payload)
    .digest("base64url");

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
  if (!admin) {
    return res.status(401).json({ error: "Admin jogosultság szükséges." });
  }
  req.admin = admin;
  next();
}

const DEFAULT_SURVEYS = [
  { number: "01", title: "Munka–magánélet egyensúly", description: "A szakmai feladatok, a magánélet és a feltöltődés közötti egyensúlyt vizsgálja.", estimated_time: "6 perc", forms_url: "" },
  { number: "02", title: "Kutatási motiváció", description: "Feltárja, mely belső és külső tényezők ösztönzik vagy hátráltatják a kutatómunkát.", estimated_time: "8 perc", forms_url: "" },
  { number: "03", title: "Források és támogatás", description: "A rendelkezésre álló idő, finanszírozás és intézményi erőforrások szerepét méri fel.", estimated_time: "5 perc", forms_url: "" },
  { number: "04", title: "Mentális jóllét", description: "A lelki egyensúly, a stressz és az egyetemi mindennapok kapcsolatára kérdez rá.", estimated_time: "7 perc", forms_url: "" },
  { number: "05", title: "Szakmai kapcsolatok", description: "A mentorálás, a kollégákkal való együttműködés és a szakmai közösség hatását vizsgálja.", estimated_time: "6 perc", forms_url: "" },
  { number: "06", title: "Munkaterhelés", description: "Az oktatási, adminisztratív és kutatási feladatok megoszlásáról ad átfogó képet.", estimated_time: "5 perc", forms_url: "" },
];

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

// Anonim felhasználói belépés / regisztráció (e-mail hash + jelszavas anon token)
app.post("/api/auth/anon", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!String(email || "").trim() || !String(password || "").trim()) {
      return res.status(400).json({
        error: "E-mail-cím és jelszó megadása is szükséges.",
      });
    }

    const emailHash = buildEmailHash(email);
    const anonToken = buildAnonToken(email, password);

    const existing = await pool.query(
      "SELECT id, anon_user_token, created_at, last_login FROM users WHERE email_hash = $1",
      [emailHash]
    );

    if (existing.rows.length > 0) {
      if (existing.rows[0].anon_user_token !== anonToken) {
        return res.status(401).json({
          error: "Ezzel az e-mail-címmel már beléptek korábban, de a megadott jelszó hibás.",
        });
      }

      const updated = await pool.query(
        "UPDATE users SET last_login = NOW() WHERE id = $1 RETURNING id, anon_user_token, created_at, last_login",
        [existing.rows[0].id]
      );

      return res.status(200).json({
        user: updated.rows[0],
        isReturning: true,
        message: "Üdvözöljük újra! Ezzel az e-mail-címmel már járt itt korábban.",
      });
    }

    const inserted = await pool.query(
      "INSERT INTO users (email_hash, anon_user_token, created_at, last_login) VALUES ($1, $2, NOW(), NOW()) RETURNING id, anon_user_token, created_at, last_login",
      [emailHash, anonToken]
    );

    return res.status(201).json({
      user: inserted.rows[0],
      isReturning: false,
      message: "Új anonim azonosító létrehozva és beléptetve.",
    });
  } catch (err) {
    console.error("Anonim auth hiba:", err);
    return res.status(500).json({
      error: "Szerverhiba az anonim azonosítás során.",
    });
  }
});

// Kérdőívek listája (Google Forms linkekkel együtt)
app.get("/api/surveys", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, number, title, description, estimated_time, forms_url, updated_at FROM surveys ORDER BY number ASC"
    );
    if (result.rows.length > 0) {
      return res.status(200).json({ surveys: result.rows });
    }
    return res.status(200).json({ surveys: DEFAULT_SURVEYS });
  } catch (err) {
    console.error("Kérdőívek lekérési hiba:", err);
    return res.status(200).json({ surveys: DEFAULT_SURVEYS });
  }
});

// Kitöltési eredmény mentése anonim felhasználóhoz
app.post("/api/responses", async (req, res) => {
  try {
    const { anon_user_token, survey_number, result_summary, raw_answers } = req.body || {};

    if (!String(anon_user_token || "").trim() || !String(survey_number || "").trim() || !String(result_summary || "").trim()) {
      return res.status(400).json({
        error: "Hiányzó adat: anonim azonosító, kérdőívszám és eredmény megadása szükséges.",
      });
    }

    const userLookup = await pool.query(
      "SELECT id FROM users WHERE anon_user_token = $1",
      [String(anon_user_token).trim()]
    );
    const userId = userLookup.rows[0]?.id || null;

    const inserted = await pool.query(
      `INSERT INTO survey_responses (user_id, anon_user_token, survey_number, result_summary, raw_answers, submitted_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, user_id, anon_user_token, survey_number, result_summary, submitted_at`,
      [
        userId,
        String(anon_user_token).trim(),
        String(survey_number).trim(),
        String(result_summary).trim(),
        raw_answers ? JSON.stringify(raw_answers) : null,
      ]
    );

    return res.status(201).json({
      response: inserted.rows[0],
      message: "Kitöltési eredmény elmentve az anonim azonosítóhoz.",
    });
  } catch (err) {
    console.error("Eredménymentési hiba:", err);
    return res.status(500).json({
      error: "Szerverhiba a kitöltési eredmény mentésekor.",
    });
  }
});

// Saját (anonim) kitöltési eredmények lekérése
app.get("/api/responses", async (req, res) => {
  try {
    const token = String(req.query.anon_user_token || "").trim();
    if (!token) {
      return res.status(400).json({ error: "Hiányzó anon_user_token." });
    }

    const rows = await pool.query(
      `SELECT id, user_id, survey_number, result_summary, submitted_at
       FROM survey_responses
       WHERE anon_user_token = $1
       ORDER BY submitted_at DESC`,
      [token]
    );

    return res.status(200).json({ responses: rows.rows });
  } catch (err) {
    console.error("Saját eredmények lekérési hiba:", err);
    return res.status(500).json({ error: "Szerverhiba az eredmények lekérésekor." });
  }
});

// Admin belépés
app.post("/api/admin/login", (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanPassword = String(password || "");

  if (cleanEmail !== ADMIN_EMAIL || cleanPassword !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Hibás admin e-mail-cím vagy jelszó." });
  }

  const token = createAdminToken(cleanEmail);
  return res.status(200).json({
    token,
    adminEmail: cleanEmail,
    message: "Sikeres admin belépés.",
  });
});

// Admin: Google Forms linkek mentése a kérdőívekhez
app.put("/api/admin/surveys", requireAdmin, async (req, res) => {
  try {
    const { surveys } = req.body || {};
    if (!Array.isArray(surveys)) {
      return res.status(400).json({ error: "Érvénytelen kérdőívlista." });
    }

    for (const item of surveys) {
      if (!item?.number) continue;
      const cleanUrl = String(item.forms_url || "").trim();
      await pool.query(
        `INSERT INTO surveys (number, title, description, estimated_time, forms_url, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (number)
         DO UPDATE SET
           forms_url = EXCLUDED.forms_url,
           updated_at = NOW()`,
        [
          String(item.number).trim(),
          String(item.title || `Kérdőív ${item.number}`).trim(),
          String(item.description || "").trim(),
          String(item.estimated_time || "5 perc").trim(),
          cleanUrl,
        ]
      );
    }

    const updated = await pool.query(
      "SELECT id, number, title, description, estimated_time, forms_url, updated_at FROM surveys ORDER BY number ASC"
    );

    return res.status(200).json({
      surveys: updated.rows,
      message: "Google Forms linkek sikeresen elmentve.",
    });
  } catch (err) {
    console.error("Admin kérdőívmentési hiba:", err);
    return res.status(500).json({ error: "Szerverhiba a linkek mentésekor." });
  }
});

// Admin: emberenkénti (anonim azonosító szerinti) kitöltési eredmények
app.get("/api/admin/responses", requireAdmin, async (_req, res) => {
  try {
    const rows = await pool.query(
      `SELECT
         r.id,
         r.user_id,
         r.anon_user_token,
         r.survey_number,
         r.result_summary,
         r.submitted_at,
         s.title AS survey_title
       FROM survey_responses r
       LEFT JOIN surveys s ON s.number = r.survey_number
       ORDER BY r.submitted_at DESC`
    );

    return res.status(200).json({ responses: rows.rows });
  } catch (err) {
    console.error("Admin eredmények lekérési hiba:", err);
    return res.status(500).json({ error: "Szerverhiba az eredmények betöltésekor." });
  }
});

app.use((err, _req, res, _next) => {
  console.error("Kezeletlen szerverhiba:", err);
  res.status(500).json({ error: "Váratlan szerverhiba történt." });
});

app.listen(PORT, () => {
  console.log(`A szerver fut a http://localhost:${PORT} címen`);
});
