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

interface AnonUser {
  id: number;
  anon_user_token: string;
}

interface SavedResponse {
  id: number;
  user_id: number | null;
  anon_user_token?: string;
  survey_number: string;
  survey_title?: string;
  result_summary: string;
  submitted_at: string;
}

export default function App() {
  const [surveys, setSurveys] = useState<SurveyItem[]>(initialSurveys);

  // Anonim felhasználói belépés
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [anonUser, setAnonUser] = useState<AnonUser | null>(() => {
    try {
      const saved = localStorage.getItem("anonUser");
      return saved ? (JSON.parse(saved) as AnonUser) : null;
    } catch {
      return null;
    }
  });

  // Saját kitöltési eredmény rögzítése
  const [isResultOpen, setIsResultOpen] = useState(false);
  const [selectedSurveyNumber, setSelectedSurveyNumber] = useState("01");
  const [resultSummary, setResultSummary] = useState("");
  const [resultStatus, setResultStatus] = useState<string | null>(null);
  const [myResponses, setMyResponses] = useState<SavedResponse[]>([]);

  // Admin fül / panel
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminToken, setAdminToken] = useState<string | null>(() => sessionStorage.getItem("adminToken"));
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminMessage, setAdminMessage] = useState<string | null>(null);
  const [draftSurveys, setDraftSurveys] = useState<SurveyItem[]>(initialSurveys);
  const [allResponses, setAllResponses] = useState<SavedResponse[]>([]);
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
  }, [anonUser]);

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
      setAuthError("Kérjük, érvényes e-mail-címet adjon meg (például proba@proba.hu).");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/anon`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setAuthError(data.error || "Sikertelen belépés.");
        return;
      }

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

  async function handleSaveMyResult(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResultStatus(null);

    if (!anonUser?.anon_user_token) {
      setResultStatus("Előbb lépjen be az anonim azonosítójával.");
      return;
    }
    if (!resultSummary.trim()) {
      setResultStatus("Írja be a kitöltés eredményét vagy összegzését.");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          anon_user_token: anonUser.anon_user_token,
          survey_number: selectedSurveyNumber,
          result_summary: resultSummary.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResultStatus(data.error || "Nem sikerült elmenteni az eredményt.");
        return;
      }
      setMyResponses((prev) => [data.response, ...prev]);
      setResultSummary("");
      setResultStatus(data.message || "Eredmény elmentve.");
    } catch {
      setResultStatus("Hálózati hiba a mentés során.");
    }
  }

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

  async function handleAdminLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdminError(null);
    setAdminMessage(null);

    try {
      const res = await fetch(`${API_URL}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: adminEmail.trim(),
          password: adminPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminError(data.error || "Hibás admin belépési adatok.");
        return;
      }
      setAdminToken(data.token);
      sessionStorage.setItem("adminToken", data.token);
      setAdminPassword("");
      setAdminMessage("Sikeres admin belépés.");
      setDraftSurveys(surveys);
      await loadAdminData(data.token);
    } catch {
      setAdminError("Nem sikerült elérni a szervert.");
    }
  }

  function handleAdminLogout() {
    setAdminToken(null);
    sessionStorage.removeItem("adminToken");
    setAllResponses([]);
    setAdminMessage(null);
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

  function openAdminModal() {
    setIsAdminOpen(true);
    setDraftSurveys(surveys);
    if (adminToken) {
      loadAdminData(adminToken);
    }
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
          <button className="nav-link" type="button" onClick={openAdminModal} style={{ background: "none", border: "none", cursor: "pointer" }}>
            Admin
          </button>
          {anonUser && (
            <button className="nav-link" type="button" onClick={() => setIsResultOpen(true)} style={{ background: "none", border: "none", cursor: "pointer" }}>
              Eredményeim ({myResponses.length})
            </button>
          )}
          <button className="login-button" type="button" onClick={() => setIsLoginOpen(true)}>
            <User />
            {anonUser ? `Anonim #${anonUser.id}` : "Bejelentkezés"}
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
            const href = survey.forms_url && survey.forms_url.trim() ? survey.forms_url.trim() : "#";
            const isExternal = Boolean(survey.forms_url && survey.forms_url.trim());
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

      {/* Anonim belépés modal */}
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
            <p className="login-intro">Lépjen be e-mail-címével és jelszavával. A rendszer ezekből csak anonim hash-azonosítót képez és tárol.</p>
            <form className="login-form" onSubmit={handleLoginSubmit}>
              <label>
                Egyetemi e-mail-cím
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
                  className="login-submit"
                  style={{ width: "auto", padding: "0.5rem 0.9rem" }}
                  onClick={() => {
                    setIsLoginOpen(false);
                    setIsResultOpen(true);
                  }}
                >
                  Kitöltési eredmény rögzítése
                </button>
                <button
                  type="button"
                  onClick={handleAnonLogout}
                  style={{ background: "transparent", border: "1px solid currentColor", borderRadius: "6px", padding: "0.5rem 0.8rem", cursor: "pointer" }}
                >
                  Kilépés
                </button>
              </div>
            )}
            {authError && <p className="login-note" role="alert">{authError}</p>}
            {authMessage && (
              <p className="login-note">
                {authMessage} {anonUser ? `(Anonim ID: #${anonUser.id})` : ""}
              </p>
            )}
            {!authError && !authMessage && (
              <p className="login-note">Sem az e-mail-cím, sem a jelszó nem kerül mentésre az adatbázisba.</p>
            )}
          </section>
        </div>
      )}

      {/* Saját kitöltési eredmények modal */}
      {isResultOpen && (
        <div className="login-overlay" role="presentation" onMouseDown={() => setIsResultOpen(false)}>
          <section
            className="login-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="result-title"
            style={{ maxWidth: "520px" }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="login-close" type="button" aria-label="Ablak bezárása" onClick={() => setIsResultOpen(false)}>
              <Close />
            </button>
            <span className="login-kicker">Anonim ID: #{anonUser?.id}</span>
            <h2 id="result-title">Kitöltési eredmény rögzítése</h2>
            <p className="login-intro">A Google Forms kitöltése után rögzítheti az eredményt az anonim azonosítójához.</p>

            <form className="login-form" onSubmit={handleSaveMyResult}>
              <label>
                Kérdőív témaköre
                <select
                  value={selectedSurveyNumber}
                  onChange={(e) => setSelectedSurveyNumber(e.target.value)}
                  style={{ padding: "0.65rem 0.75rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                >
                  {surveys.map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.number} – {s.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Eredmény / összegzés
                <input
                  type="text"
                  placeholder="pl. Kitöltve – magas motiváció, kiegyensúlyozott terhelés"
                  value={resultSummary}
                  onChange={(e) => setResultSummary(e.target.value)}
                />
              </label>
              <button className="login-submit" type="submit">
                Eredmény mentése <ChevronRight />
              </button>
            </form>

            {resultStatus && <p className="login-note">{resultStatus}</p>}

            <div style={{ marginTop: "1rem" }}>
              <strong style={{ fontSize: "0.9rem" }}>Korábban mentett eredményeid:</strong>
              {myResponses.length === 0 ? (
                <p className="login-note">Még nincs rögzített eredmény.</p>
              ) : (
                <ul style={{ marginTop: "0.4rem", paddingLeft: "1.1rem", fontSize: "0.88rem" }}>
                  {myResponses.map((r) => (
                    <li key={r.id} style={{ marginBottom: "0.35rem" }}>
                      <strong>#{r.survey_number}:</strong> {r.result_summary}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Admin fül / panel modal */}
      {isAdminOpen && (
        <div className="login-overlay" role="presentation" onMouseDown={() => setIsAdminOpen(false)}>
          <section
            className="login-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-title"
            style={{ maxWidth: "680px", maxHeight: "88vh", overflowY: "auto" }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="login-close" type="button" aria-label="Admin panel bezárása" onClick={() => setIsAdminOpen(false)}>
              <Close />
            </button>
            <span className="login-kicker">Adminisztráció</span>
            <h2 id="admin-title">Kérdőív-kezelő és eredmények</h2>

            {!adminToken ? (
              <>
                <p className="login-intro">Jelentkezzen be az állandó admin e-mail-címmel és jelszóval.</p>
                <form className="login-form" onSubmit={handleAdminLogin}>
                  <label>
                    Admin e-mail-cím
                    <input
                      type="email"
                      placeholder="admin@admin.hu"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                    />
                  </label>
                  <label>
                    Admin jelszó
                    <input
                      type="password"
                      placeholder="admin"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                    />
                  </label>
                  <button className="login-submit" type="submit">
                    Admin belépés <ChevronRight />
                  </button>
                </form>
              </>
            ) : (
              <>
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

                <div style={{ marginTop: "1.25rem" }}>
                  <strong style={{ fontSize: "0.95rem" }}>Emberenkénti (anonim azonosító szerinti) eredmények</strong>
                  {allResponses.length === 0 ? (
                    <p className="login-note">Még nincs mentett kitöltési eredmény.</p>
                  ) : (
                    <ul style={{ marginTop: "0.5rem", paddingLeft: "1.1rem", fontSize: "0.88rem" }}>
                      {allResponses.map((r) => (
                        <li key={r.id} style={{ marginBottom: "0.4rem" }}>
                          <strong>Anonim #{r.user_id ?? "?"}</strong> ({r.anon_user_token.slice(0, 10)}…) — Kérdőív #{r.survey_number}: {r.result_summary}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}

            {adminError && <p className="login-note" role="alert">{adminError}</p>}
            {adminMessage && <p className="login-note">{adminMessage}</p>}
          </section>
        </div>
      )}
    </main>
  );
}
