import { useState, type FormEvent } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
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

const surveys = [
  {
    number: "01",
    title: "Munka–magánélet egyensúly",
    description: "A szakmai feladatok, a magánélet és a feltöltődés közötti egyensúlyt vizsgálja.",
    time: "6 perc",
  },
  {
    number: "02",
    title: "Kutatási motiváció",
    description: "Feltárja, mely belső és külső tényezők ösztönzik vagy hátráltatják a kutatómunkát.",
    time: "8 perc",
  },
  {
    number: "03",
    title: "Források és támogatás",
    description: "A rendelkezésre álló idő, finanszírozás és intézményi erőforrások szerepét méri fel.",
    time: "5 perc",
  },
  {
    number: "04",
    title: "Mentális jóllét",
    description: "A lelki egyensúly, a stressz és az egyetemi mindennapok kapcsolatára kérdez rá.",
    time: "7 perc",
  },
  {
    number: "05",
    title: "Szakmai kapcsolatok",
    description: "A mentorálás, a kollégákkal való együttműködés és a szakmai közösség hatását vizsgálja.",
    time: "6 perc",
  },
  {
    number: "06",
    title: "Munkaterhelés",
    description: "Az oktatási, adminisztratív és kutatási feladatok megoszlásáról ad átfogó képet.",
    time: "5 perc",
  },
];

interface AnonUser {
  id: number;
  anon_user_token: string;
}

export default function App() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [anonUser, setAnonUser] = useState<AnonUser | null>(null);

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
      setAuthMessage(data.message || "Sikeres anonim belépés.");
      setPassword("");
    } catch {
      setAuthError("Nem sikerült elérni a szervert. Ha éppen ébred, próbálja újra fél perc múlva.");
    } finally {
      setIsSubmitting(false);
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
          {surveys.map((survey) => (
            <a
              className="survey-card"
              href="#"
              key={survey.number}
              aria-label={`${survey.title} kérdőív, ${survey.time}`}
            >
              <span className="survey-card-inner">
                <span className="survey-face survey-front">
                  <span className="survey-number">{survey.number}</span>
                  <span className="survey-title">{survey.title}</span>
                  <span className="survey-meta">
                    {survey.time}
                    <ChevronRight />
                  </span>
                </span>
                <span className="survey-face survey-back">
                  <span className="mini-label">Rövid ismertető</span>
                  <span className="survey-description">{survey.description}</span>
                  <span className="survey-start">
                    Kitöltés indítása <ChevronRight />
                  </span>
                </span>
              </span>
            </a>
          ))}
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
          <a className="text-link" href="#">
            Kérdőív indítása <ChevronRight />
          </a>
        </div>
      </section>

      <footer className="shell">
        <span>Egyetemi oktatói kutatási projekt</span>
        <span>A részvétel önkéntes</span>
      </footer>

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
            <p className="login-intro">Lépjen be e-mail-címével és jelszavával. A rendszer ezekből csak egy anonim hash-azonosítót képez és tárol.</p>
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
    </main>
  );
}
