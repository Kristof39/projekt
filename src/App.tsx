import { useEffect, useState, type FormEvent } from "react";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "");
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ChevronRight = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path d="m7.5 5 5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Check = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path d="m5 10.4 3.1 3.1L15 6.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const User = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="6.5" r="3" stroke="currentColor" strokeWidth="1.6" />
    <path d="M4.5 16c.5-3 2.4-4.5 5.5-4.5s5 1.5 5.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const Close = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const points = [
  "A kutatási motivációt alakító tényezők megértése",
  "A lelki egyensúly átgondolása az egyetemi életben",
  "Hozzájárulás egy támogatóbb egyetemi környezethez",
];

interface SurveyItem {
  id?: number;
  number: string;
  title: string;
  description: string;
  estimated_time: string;
  forms_url: string;
}

const initialSurveys: SurveyItem[] = [
  { number: "01", title: "Munka–magánélet egyensúly", description: "A szakmai feladatok, a magánélet és a feltöltődés közötti egyensúlyt vizsgálja.", estimated_time: "6 perc", forms_url: "" },
  { number: "02", title: "Kutatási motiváció", description: "Feltárja, mely belső és külső tényezők ösztönzik vagy hátráltatják a kutatómunkát.", estimated_time: "8 perc", forms_url: "" },
  { number: "03", title: "Források és támogatás", description: "A rendelkezésre álló idő, finanszírozás és intézményi erőforrások szerepét méri fel.", estimated_time: "5 perc", forms_url: "" },
  { number: "04", title: "Mentális jóllét", description: "A lelki egyensúly, a stressz és az egyetemi mindennapok kapcsolatára kérdez rá.", estimated_time: "7 perc", forms_url: "" },
  { number: "05", title: "Szakmai kapcsolatok", description: "A mentorálás, a kollégákkal való együttműködés és a szakmai közösség hatását vizsgálja.", estimated_time: "6 perc", forms_url: "" },
  { number: "06", title: "Munkaterhelés", description: "Az oktatási, adminisztratív és kutatási feladatok megoszlásáról ad átfogó képet.", estimated_time: "5 perc", forms_url: "" },
];

interface AnonUser {
  id: number;
  anon_user_token: string;
}

interface QuestionAnswer {
  id: number;
  user_id: number | null;
  anon_user_token?: string;
  survey_number: string;
  survey_title?: string;
  question_text: string;
  answer_text: string;
  submitted_at: string;
}

export default function App() {
  const [surveys, setSurveys] = useState<SurveyItem[]>(initialSurveys);

  // Egységes bejelentkezés állapotai
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Anonim felhasználó
  const [anonUser, setAnonUser] = useState<AnonUser | null>(() => {
    try {
      const saved = localStorage.getItem("anonUser");
      return saved ? (JSON.parse(saved) as AnonUser) : null;
    } catch {
      return null;
    }
  });
  const [isResultOpen, setIsResultOpen] = useState(false);
  const [myResponses, setMyResponses] = useState<QuestionAnswer[]>([]);

  // Admin állapotok
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(() => sessionStorage.getItem("adminToken"));
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminMessage, setAdminMessage] = useState<string | null>(null);
  const [draftSurveys, setDraftSurveys] = useState<SurveyItem[]>(initialSurveys);
  const [allResponses, setAllResponses] = useState<QuestionAnswer[]>([]);
  const [isAdminSaving, setIsAdminSaving] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/surveys`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.surveys) && data.surveys.length > 0) {
          setSurveys(data.surveys);
          setDraftSurveys(data.surveys);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!anonUser?.anon_user_token) return;
    fetch(`${API_URL}/api/responses?anon_user_token=${encodeURIComponent(anonUser.anon_user_token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.responses)) {
          setMyResponses(data.responses);
        }
      })
      .catch(() => {});
  }, [anonUser, isResultOpen]);

  async function loadAdminData(token: string) {
    try {
      const res = await fetch(`${API_URL}/api/admin/responses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.responses)) {
          setAllResponses(data.responses);
        }
      }
    } catch {}
  }

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError(null);
    setAuthMessage(null);

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail || !password.trim()) {
      setAuthError("Kérjük, adja meg az e-mail-címet és a jelszót is.");
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setAuthError("Kérjük, érvényes e-mail-címet adjon meg.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/anon`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setAuthError(data.error || "Sikertelen belépés.");
        return;
      }

      // Ha ADMIN lépett be: átirányítás az Admin panelre!
      if (data.role === "admin") {
        setAdminToken(data.token);
        sessionStorage.setItem("adminToken", data.token);
        setPassword("");
        setIsLoginOpen(false);
        setDraftSurveys(surveys);
        setIsAdminOpen(true);
        await loadAdminData(data.token);
        return;
      }

      // Ha normál felhasználó lépett be
      setAnonUser(data.user);
      localStorage.setItem("anonUser", JSON.stringify(data.user));
      setAuthMessage(data.message || "Sikeres anonim belépés.");
      setPassword("");
    } catch {
      setAuthError("Nem sikerült elérni a szervert. Ha éppen ébred, próbálja újra fél perc múlva.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleAnonLogout() {
    setAnonUser(null);
    setMyResponses([]);
    localStorage.removeItem("anonUser");
    setAuthMessage("Kilépett az anonim munkamenetből.");
  }

  function handleAdminLogout() {
    setAdminToken(null);
    sessionStorage.removeItem("adminToken");
    setAllResponses([]);
    setIsAdminOpen(false);
  }

  function handleDraftUrlChange(index: number, value: string) {
    setDraftSurveys((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, forms_url: value } : item))
    );
  }

  async function handleSaveSurveys(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!adminToken) return;
    setIsAdminSaving(true);
    setAdminError(null);
    setAdminMessage(null);

    try {
      const res = await fetch(`${API_URL}/api/admin/surveys`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ surveys: draftSurveys }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminError(data.error || "Nem sikerült menteni a linkeket.");
        return;
      }
      if (Array.isArray(data.surveys)) {
        setSurveys(data.surveys);
        setDraftSurveys(data.surveys);
      }
      setAdminMessage(data.message || "Google Forms linkek elmentve.");
    } catch {
      setAdminError("Hálózati hiba a mentés során.");
    } finally {
      setIsAdminSaving(false);
    }
  }

  // Kérdőív URL összeállítása (ha be van lépve a felhasználó, átadjuk a tokent a Formsnak)
function buildSurveyHref(rawUrl: string) {
  const clean = rawUrl.trim();
  if (!clean) return "#";
  if (!anonUser?.anon_user_token) return clean;

  const encodedToken = encodeURIComponent(anonUser.anon_user_token);

  if (clean.includes("ANON_TOKEN_HELYE")) {
    return clean.replace(/ANON_TOKEN_HELYE/g, encodedToken);
  }

  const separator = clean.includes("?") ? "&" : "?";
  return `${clean}${separator}anon_id=${encodedToken}`;
}
  return (
    <main>
      <nav className="nav shell" aria-label="Fő navigáció">
        <a className="brand" href="#" aria-label="Széchenyi István Egyetem – Kutatói Körkép kezdőlap">
          <span className="university-logo">
            <img src="/szechenyi-istvan-egyetem-logo.png" alt="" />
          </span>
        </a>
        <div className="nav-actions">
          <a className="nav-link" href="#about">A kutatásról</a>
          {adminToken && (
            <button
              className="nav-link"
              type="button"
              onClick={() => {
                setDraftSurveys(surveys);
                setIsAdminOpen(true);
                loadAdminData(adminToken);
              }}
              style={{ background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}
            >
              Admin felület
            </button>
          )}
          {anonUser && (
            <button
              className="nav-link"
              type="button"
              onClick={() => setIsResultOpen(true)}
              style={{ background: "none", border: "none", cursor: "pointer" }}
            >
              Válaszaim ({myResponses.length})
            </button>
          )}
          <button className="login-button" type="button" onClick={() => setIsLoginOpen(true)}>
            <User />
            {anonUser ? `Anonim #${anonUser.id}` : adminToken ? "Admin" : "Bejelentkezés"}
          </button>
        </div>
      </nav>

      <section className="hero shell">
        <div className="hero-copy">
          <div className="eyebrow">
            <span />
            Oktatói kutatási felmérés
          </div>
          <h1>Mi befolyásolja az oktatók kutatási motivációját?</h1>
          <p className="lede">
            Segítsen megérteni, hogyan hat a lelki egyensúly, az egyetemi
            leterheltség és a munkahelyi környezet a kutatási kedvre.
          </p>
          <div className="actions">
            <a className="primary-button" href="#participate">
              Kérdőívek megtekintése <ChevronRight />
            </a>
            <span className="time-note">A kitöltés körülbelül 8–10 perc</span>
          </div>
        </div>

        <div className="visual" aria-label="A kutatási motiváció és a lelki egyensúly kapcsolata">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="balance-card">
            <span className="mini-label">A kutatás fókusza</span>
            <div className="balance-row">
              <div>
                <strong>Kutatás</strong>
                <span>Motiváció</span>
              </div>
              <div className="balance-line"><i /></div>
              <div>
                <strong>Jóllét</strong>
                <span>Lelki egyensúly</span>
              </div>
            </div>
            <div className="insight">
              <span className="insight-icon">i</span>
              <p>Minden nézőpont segít teljesebbé tenni a képet.</p>
            </div>
          </div>
          <span className="dot dot-one" />
          <span className="dot dot-two" />
          <span className="dot dot-three" />
        </div>
      </section>

      <section className="surveys shell" id="participate">
        <div className="surveys-heading">
          <div>
            <span className="section-index">KÉRDŐÍVEK</span>
            <h2>Válasszon témakört</h2>
          </div>
          <p>
            A kérdőívek külön-külön is kitölthetők. Mutasson egy kártyára a
            rövid ismertető megtekintéséhez.
          </p>
        </div>
        <div className="survey-grid">
          {surveys.map((survey) => {
            const isExternal = Boolean(survey.forms_url && survey.forms_url.trim());
            const href = isExternal ? buildSurveyHref(survey.forms_url) : "#";
            return (
              <a
                className="survey-card"
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                key={survey.number}
                aria-label={`${survey.title} kérdőív, ${survey.estimated_time}`}
              >
                <span className="survey-card-inner">
                  <span className="survey-face survey-front">
                    <span className="survey-number">{survey.number}</span>
                    <span className="survey-title">{survey.title}</span>
                    <span className="survey-meta">
                      {survey.estimated_time}
                      <ChevronRight />
                    </span>
                  </span>
                  <span className="survey-face survey-back">
                    <span className="mini-label">Rövid ismertető</span>
                    <span className="survey-description">{survey.description}</span>
                    <span className="survey-start">
                      {isExternal ? "Google Forms megnyitása" : "Kitöltés indítása"} <ChevronRight />
                    </span>
                  </span>
                </span>
              </a>
            );
          })}
        </div>
      </section>

      <section className="study-strip" id="about">
        <div className="shell study-grid">
          <div>
            <span className="section-index">01</span>
            <h2>Miért fontos az Ön nézőpontja?</h2>
          </div>
          <div className="study-copy">
            <p>
              A kutatási érdeklődést ritkán alakítja egyetlen tényező. Válaszai
              segítenek feltárni a személyes jóllét és az oktatói munka
              mindennapi valósága közötti kapcsolatot.
            </p>
            <ul>
              {points.map((point) => (
                <li key={point}><span><Check /></span>{point}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="participate shell">
        <div>
          <span className="mini-label">Bizalmas és önkéntes</span>
          <h2>Tapasztalata hozzájárulhat az érdemi változáshoz.</h2>
        </div>
        <div className="participate-action">
          <p>A válaszokat bizalmasan kezeljük, és kizárólag tudományos kutatási célra használjuk.</p>
          <a className="text-link" href="#participate">
            Kérdőív indítása <ChevronRight />
          </a>
        </div>
      </section>

      <footer className="shell">
        <span>Egyetemi oktatói kutatási projekt</span>
        <span>A részvétel önkéntes</span>
      </footer>

      {/* Egységes Bejelentkezés modal (Felhasználó + Admin) */}
      {isLoginOpen && (
        <div className="login-overlay" role="presentation" onMouseDown={() => setIsLoginOpen(false)}>
          <section
            className="login-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="login-close" type="button" aria-label="Bejelentkezés bezárása" onClick={() => setIsLoginOpen(false)}>
              <Close />
            </button>
            <span className="login-kicker">Oktatói felület</span>
            <h2 id="login-title">Bejelentkezés</h2>
            <p className="login-intro">Lépjen be e-mail-címével és jelszavával. A rendszer csak anonim hash-azonosítót tárol.</p>
            <form className="login-form" onSubmit={handleLoginSubmit}>
              <label>
                E-mail-cím
                <input
                  type="email"
                  placeholder="nev@sze.hu"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                Jelszó
                <input
                  type="password"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <button className="login-submit" type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Belépés..." : "Bejelentkezés"} <ChevronRight />
              </button>
            </form>

            {anonUser && (
              <div style={{ marginTop: "0.75rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={handleAnonLogout}
                  style={{ background: "transparent", border: "1px solid currentColor", borderRadius: "6px", padding: "0.45rem 0.8rem", cursor: "pointer" }}
                >
                  Kilépés az anonim fiókból
                </button>
              </div>
            )}

            {authError && <p className="login-note" role="alert">{authError}</p>}
            {authMessage && (
              <p className="login-note">
                {authMessage} {anonUser ? `(Anonim ID: #${anonUser.id})` : ""}
              </p>
            )}
          </section>
        </div>
      )}

      {/* Saját kérdésenkénti válaszok megtekintése */}
      {isResultOpen && (
        <div className="login-overlay" role="presentation" onMouseDown={() => setIsResultOpen(false)}>
          <section
            className="login-panel"
            role="dialog"
            aria-modal="true"
            style={{ maxWidth: "560px", maxHeight: "85vh", overflowY: "auto" }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="login-close" type="button" aria-label="Ablak bezárása" onClick={() => setIsResultOpen(false)}>
              <Close />
            </button>
            <span className="login-kicker">Anonim ID: #{anonUser?.id}</span>
            <h2>Mentett válaszaim</h2>
            <p className="login-intro">A Google Formsban beküldött válaszaid kérdésenként rögzítve:</p>

            {myResponses.length === 0 ? (
              <p className="login-note">Még nem érkezett vissza válasz a Google Formsból.</p>
            ) : (
              <ul style={{ marginTop: "0.6rem", paddingLeft: "1.1rem", fontSize: "0.88rem" }}>
                {myResponses.map((r) => (
                  <li key={r.id} style={{ marginBottom: "0.55rem" }}>
                    <strong>[Kérdőív #{r.survey_number}] {r.question_text}</strong>
                    <div style={{ opacity: 0.85 }}>{r.answer_text}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Admin felület (automatikusan ide irányít admin belépés után) */}
      {isAdminOpen && adminToken && (
        <div className="login-overlay" role="presentation" onMouseDown={() => setIsAdminOpen(false)}>
          <section
            className="login-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-title"
            style={{ maxWidth: "720px", maxHeight: "88vh", overflowY: "auto" }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="login-close" type="button" aria-label="Admin panel bezárása" onClick={() => setIsAdminOpen(false)}>
              <Close />
            </button>
            <span className="login-kicker">Adminisztráció</span>
            <h2 id="admin-title">Kérdőívek és kérdésenkénti válaszok</h2>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
              <span style={{ fontSize: "0.88rem" }}>Belépve adminként</span>
              <button
                type="button"
                onClick={handleAdminLogout}
                style={{ background: "transparent", border: "1px solid currentColor", borderRadius: "6px", padding: "0.35rem 0.7rem", cursor: "pointer" }}
              >
                Admin kijelentkezés
              </button>
            </div>

            <form className="login-form" onSubmit={handleSaveSurveys}>
              <strong style={{ fontSize: "0.95rem" }}>Google Forms linkek feltöltése / frissítése</strong>
              {draftSurveys.map((s, idx) => (
                <label key={s.number}>
                  {s.number} – {s.title}
                  <input
                    type="url"
                    placeholder="https://docs.google.com/forms/..."
                    value={s.forms_url}
                    onChange={(e) => handleDraftUrlChange(idx, e.target.value)}
                  />
                </label>
              ))}
              <button className="login-submit" type="submit" disabled={isAdminSaving}>
                {isAdminSaving ? "Mentés..." : "Linkek mentése"} <ChevronRight />
              </button>
            </form>

            {adminError && <p className="login-note" role="alert">{adminError}</p>}
            {adminMessage && <p className="login-note">{adminMessage}</p>}

            <div style={{ marginTop: "1.4rem" }}>
              <strong style={{ fontSize: "0.95rem" }}>Beérkezett válaszok kérdésenként ({allResponses.length} db)</strong>
              {allResponses.length === 0 ? (
                <p className="login-note">Még nincs beérkezett válasz.</p>
              ) : (
                <ul style={{ marginTop: "0.5rem", paddingLeft: "1.1rem", fontSize: "0.86rem" }}>
                  {allResponses.map((r) => (
                    <li key={r.id} style={{ marginBottom: "0.55rem" }}>
                      <strong>Anonim #{r.user_id ?? "?"}</strong> — Kérdőív #{r.survey_number}: <em>{r.question_text}</em> → <strong>{r.answer_text}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
