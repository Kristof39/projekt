const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const port = process.env.PORT || 8000;

// Neon PostgreSQL kapcsolat (környezeti változókkal felülírható)
const pool = new Pool({
  host:
    process.env.DB_HOST ||
    'ep-nameless-paper-bdq65uq3-pooler.c-8.us-east-2.aws.neon.tech',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'neondb_owner',
  password: process.env.DB_PASSWORD || 'npg_FVdk9ZAa7Wpx',
  database: process.env.DB_NAME || 'neondb',
  ssl:
    process.env.DB_SSL === 'false'
      ? false
      : { rejectUnauthorized: false },
});

app.use(cors());
app.use(express.json());

// Alap útvonalak
app.post('/summarize', (req, res) => {
  const ertekek = req.body;
  res.json(parseInt(ertekek.value1, 10) + parseInt(ertekek.value2, 10));
});

app.post('/testpost', (req, res) => {
  const { ertek } = req.body;
  console.log('Kapott érték:', ertek);
  res.json({ success: true, kapottErtek: ertek });
});

// Adatbázis kapcsolat ellenőrzése
app.get('/api/test-db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      success: true,
      message: 'Sikeres adatbázis kapcsolat!',
      time: result.rows[0].now,
    });
  } catch (err) {
    console.error('Adatbázis hiba:', err);
    res.status(500).json({
      success: false,
      error: 'Nem sikerült csatlakozni az adatbázishoz',
    });
  }
});

// Aktív kérdőívek lekérése a questionnaires táblából
app.get('/api/questionnaires', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, title, description, questions_schema, is_active, created_at
       FROM public.questionnaires
       WHERE is_active = true
       ORDER BY id ASC`
    );
    res.json({ success: true, questionnaires: result.rows });
  } catch (err) {
    console.error('Hiba a kérdőívek lekérésekor:', err);
    res.status(500).json({
      success: false,
      error: 'Nem sikerült betölteni a kérdőíveket',
    });
  }
});

// Válaszok mentése a submissions táblába (anonim user_id kezeléssel)
app.post('/api/submissions', async (req, res) => {
  const { questionnaire_id, answers, anon_token } = req.body;

  const qId = Number(questionnaire_id);
  if (!Number.isInteger(qId) || qId <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Érvénytelen questionnaire_id',
    });
  }

  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return res.status(400).json({
      success: false,
      error: 'Érvénytelen answers formátum',
    });
  }

  const normalizedToken =
    typeof anon_token === 'string' && /^[a-f0-9]{64}$/i.test(anon_token.trim())
      ? anon_token.trim().toLowerCase()
      : crypto.randomBytes(32).toString('hex');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const qCheck = await client.query(
      'SELECT id FROM public.questionnaires WHERE id = $1 AND is_active = true',
      [qId]
    );
    if (qCheck.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: 'A megadott kérdőív nem található vagy inaktív',
      });
    }

    const userResult = await client.query(
      `INSERT INTO public.users (anon_user_token)
       VALUES ($1)
       ON CONFLICT (anon_user_token)
       DO UPDATE SET last_login = CURRENT_TIMESTAMP
       RETURNING id, anon_user_token`,
      [normalizedToken]
    );

    const userId = userResult.rows[0].id;

    const submissionResult = await client.query(
      `INSERT INTO public.submissions (user_id, questionnaire_id, answers, status)
       VALUES ($1, $2, $3::jsonb, 'submitted')
       RETURNING id, user_id, questionnaire_id, submitted_at, status`,
      [userId, qId, JSON.stringify(answers)]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'A válasz sikeresen mentve az adatbázisba.',
      anon_token: userResult.rows[0].anon_user_token.trim(),
      submission: submissionResult.rows[0],
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Hiba a válasz mentésekor:', err);
    res.status(500).json({
      success: false,
      error: 'Nem sikerült menteni a választ',
    });
  } finally {
    client.release();
  }
});

app.listen(port, () => {
  console.log(`A szerver fut a http://localhost:${port} címen`);
});
