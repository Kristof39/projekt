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
      `SELECT id, eduid_identifier, full_name, password_hash, role, is_active
       FROM authorized_staff
       WHERE LOWER(TRIM(eduid_identifier)) = $1
       LIMIT 1`,
      [cleanEmail]
    );

    if (staffResult.rows.length > 0) {
      const staff = staffResult.rows[0];
      if (staff.is_active === false) {
        return res.status(403).json({ error: "Ez az admin fiók jelenleg inaktív." });
      }
      if (!verifyStaffPassword(cleanPassword, staff.password_hash)) {
        return res.status(401).json({ error: "Hibás admin jelszó." });
      }
      const token = createAdminToken({
        id: staff.id,
        email: staff.eduid_identifier,
        role: staff.role || "admin",
      });
      return res.status(200).json({
        role: "admin",
        token,
        adminEmail: staff.eduid_identifier,
        adminName: staff.full_name,
        message: "Sikeres admin belépés.",
      });
    }

    const emailHash = buildEmailHash(cleanEmail);
    const anonToken = buildAnonToken(cleanEmail, cleanPassword);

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
        role: "user",
        user: updated.rows[0],
        message: "Üdvözöljük újra! Sikeres anonim belépés.",
      });
    }

    const inserted = await pool.query(
      "INSERT INTO users (email_hash, anon_user_token, created_at, last_login) VALUES ($1, $2, NOW(), NOW()) RETURNING id, anon_user_token, created_at, last_login",
      [emailHash, anonToken]
    );

    return res.status(201).json({
      role: "user",
      user: inserted.rows[0],
      message: "Új anonim azonosító létrehozva és beléptetve.",
    });
  } catch (err) {
    console.error("Auth hiba:", err);
    return res.status(500).json({ error: "Szerverhiba az azonosítás során." });
  }
});

app.get("/api/surveys", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, number, title, description, estimated_time, forms_url, updated_at FROM surveys ORDER BY number ASC"
    );
    return res.status(200).json({ surveys: result.rows.length > 0 ? result.rows : DEFAULT_SURVEYS });
  } catch (err) {
    console.error("Kérdőívek lekérési hiba:", err);
    return res.status(200).json({ surveys: DEFAULT_SURVEYS });
  }
});

app.post("/api/responses/bulk", async (req, res) => {
  try {
    const { secret, anon_user_token, survey_number, answers } = req.body || {};

    if (secret !== WEBHOOK_SECRET) {
      return res.status(401).json({ error: "Érvénytelen webhook kulcs." });
    }

    const token = String(anon_user_token || "").trim();
    const sNum = String(survey_number || "").trim();

    if (!token || !sNum || !Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: "Hiányzó adatok (token, kérdőívszám vagy válaszlista)." });
    }

    const userLookup = await pool.query("SELECT id FROM users WHERE anon_user_token = $1", [token]);
    const userId = userLookup.rows[0]?.id || null;

    let insertedCount = 0;
    for (const item of answers) {
      if (!item?.question) continue;
      const formattedAnswer = Array.isArray(item.answer)
        ? item.answer.join(", ")
        : String(item.answer ?? "").trim();

      await pool.query(
        `INSERT INTO survey_responses (user_id, anon_user_token, survey_number, question_text, answer_text, submitted_at)
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        [userId, token, sNum, String(item.question).trim(), formattedAnswer]
      );
      insertedCount++;
    }

    return res.status(201).json({
      success: true,
      insertedCount,
      message: "Válaszok kérdésenként elmentve.",
    });
  } catch (err) {
    console.error("Bulk mentési hiba:", err);
    return res.status(500).json({ error: "Szerverhiba a válaszok mentésekor." });
  }
});

app.get("/api/responses", async (req, res) => {
  try {
    const token = String(req.query.anon_user_token || "").trim();
    if (!token) return res.status(400).json({ error: "Hiányzó anon_user_token." });

    const rows = await pool.query(
      `SELECT id, user_id, survey_number, question_text, answer_text, submitted_at
       FROM survey_responses
       WHERE anon_user_token = $1
       ORDER BY submitted_at DESC, id ASC`,
      [token]
    );

    return res.status(200).json({ responses: rows.rows });
  } catch (err) {
    console.error("Saját válaszok lekérési hiba:", err);
    return res.status(500).json({ error: "Szerverhiba a válaszok lekérésekor." });
  }
});

app.put("/api/admin/surveys", requireAdmin, async (req, res) => {
  try {
    const { surveys } = req.body || {};
    if (!Array.isArray(surveys)) return res.status(400).json({ error: "Érvénytelen kérdőívlista." });

    for (const item of surveys) {
      const number = String(item?.number || "").trim();
      const title = String(item?.title || "").trim();
      if (!number || !title) continue;

      await pool.query(
        `INSERT INTO surveys (number, title, description, estimated_time, forms_url, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (number)
         DO UPDATE SET
           title = EXCLUDED.title,
           description = CASE WHEN EXCLUDED.description <> '' THEN EXCLUDED.description ELSE surveys.description END,
           estimated_time = CASE WHEN EXCLUDED.estimated_time <> '' THEN EXCLUDED.estimated_time ELSE surveys.estimated_time END,
           forms_url = EXCLUDED.forms_url,
           updated_at = NOW()`,
        [
          number,
          title,
          String(item.description || "").trim(),
          String(item.estimated_time || "5 perc").trim(),
          String(item.forms_url || "").trim(),
        ]
      );
    }

    const updated = await pool.query(
      "SELECT id, number, title, description, estimated_time, forms_url, updated_at FROM surveys ORDER BY number ASC"
    );

    return res.status(200).json({
      surveys: updated.rows,
      message: "Kérdőív és Google Forms link sikeresen elmentve az adatbázisba.",
    });
  } catch (err) {
    console.error("Admin mentési hiba:", err);
    return res.status(500).json({ error: "Szerverhiba a kérdőívek mentésekor." });
  }
});

app.get("/api/admin/responses", requireAdmin, async (_req, res) => {
  try {
    const rows = await pool.query(
      `SELECT r.id, r.user_id, r.anon_user_token, r.survey_number, r.question_text, r.answer_text, r.submitted_at, s.title AS survey_title
       FROM survey_responses r
       LEFT JOIN surveys s ON s.number = r.survey_number
       ORDER BY r.submitted_at DESC, r.id ASC`
    );
    return res.status(200).json({ responses: rows.rows });
  } catch (err) {
    console.error("Admin válaszok lekérési hiba:", err);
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
