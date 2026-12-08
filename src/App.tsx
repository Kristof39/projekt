import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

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

const Grid = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <rect x="3" y="3" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.5" />
    <rect x="12" y="3" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.5" />
    <rect x="3" y="12" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.5" />
    <rect x="12" y="12" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const Document = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path d="M5 2.8h6.4L15 6.4v10.8H5V2.8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M11 3v4h4M7.5 10h5M7.5 13h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const Chart = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path d="M3 17V9h3v8M8.5 17V3h3v14M14 17v-6h3v6M2 17h16" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

const Upload = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 11v5h12v-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Logout = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path d="M8 4H4v12h4M12 6l4 4-4 4M7 10h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const More = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor">
    <circle cx="4" cy="10" r="1.4" />
    <circle cx="10" cy="10" r="1.4" />
    <circle cx="16" cy="10" r="1.4" />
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
  updated_at?: string;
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

function getUserFilterKey(r: QuestionAnswer): string {
  if (r.user_id) return `id:${r.user_id}`;
  if (r.anon_user_token) return `token:${r.anon_user_token}`;
  return "unknown";
}

function formatUserLabel(r: QuestionAnswer): string {
  const shortToken = r.anon_user_token ? `${r.anon_user_token.slice(0, 8)}...` : "ismeretlen";
  if (r.user_id) return `Anonim #${r.user_id} (${shortToken})`;
  return `Anonim (${shortToken})`;
}

interface AdminDashboardProps {
  adminEmail: string | null;
  adminName: string | null;
  surveys: SurveyItem[];
  allResponses: QuestionAnswer[];
  isAdminSaving: boolean;
  adminError: string | null;
  adminMessage: string | null;
  onSaveSurveys: (draft: SurveyItem[]) => Promise<void>;
  onRefreshResponses: () => Promise<void>;
  onLogout: () => void;
}

function AdminDashboard({
  adminEmail,
  adminName,
  surveys,
  allResponses,
  isAdminSaving,
  adminError,
  adminMessage,
  onSaveSurveys,
  onRefreshResponses,
  onLogout,
}: AdminDashboardProps) {
  const [activePage, setActivePage] = useState<"overview" | "surveys" | "analysis">("overview");
  const [draftSurveys, setDraftSurveys] = useState<SurveyItem[]>(surveys);
  const [selectedUserKey, setSelectedUserKey] = useState<string>("all");
  const [selectedSurveyNum, setSelectedSurveyNum] = useState<string>("all");

  const [uploadedFile, setUploadedFile] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftSurveys(surveys);
  }, [surveys]);

  const pageTitle =
    activePage === "overview"
      ? "Áttekintés"
      : activePage === "surveys"
        ? "Kérdőívek"
        : "Válaszok és elemzések";

  const activeSurveyCount = useMemo(
    () => surveys.filter((s) => Boolean(s.forms_url && s.forms_url.trim())).length,
    [surveys]
  );

  const uniqueRespondentsCount = useMemo(() => {
    const keys = new Set(allResponses.map(getUserFilterKey));
    return keys.size;
  }, [allResponses]);

  const userOptions = useMemo(() => {
    const map = new Map<string, string>();
    allResponses.forEach((r) => {
      const key = getUserFilterKey(r);
      if (!map.has(key)) {
        map.set(key, formatUserLabel(r));
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [allResponses]);

  const surveyOptions = useMemo(() => {
    const map = new Map<string, string>();
    surveys.forEach((s) => {
      const num = String(s.number).trim();
      map.set(num, `${num} – ${s.title}`);
    });
    allResponses.forEach((r) => {
      const num = String(r.survey_number || "").trim();
      if (num && !map.has(num)) {
        map.set(num, r.survey_title ? `${num} – ${r.survey_title}` : `Kérdőív ${num}`);
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [surveys, allResponses]);

  const filteredResponses = useMemo(() => {
    return allResponses.filter((r) => {
      const matchUser = selectedUserKey === "all" || getUserFilterKey(r) === selectedUserKey;
      const matchSurvey =
        selectedSurveyNum === "all" || String(r.survey_number || "").trim() === selectedSurveyNum;
      return matchUser && matchSurvey;
    });
  }, [allResponses, selectedUserKey, selectedSurveyNum]);

  const groupedBySurvey = useMemo(() => {
    const groups = new Map<
      string,
      { surveyNumber: string; surveyTitle: string; items: QuestionAnswer[] }
    >();

    filteredResponses.forEach((r) => {
      const num = String(r.survey_number || "").trim() || "?";
      const matchedSurvey = surveys.find((s) => String(s.number).trim() === num);
      const title = r.survey_title || matchedSurvey?.title || `Kérdőív ${num}`;
      if (!groups.has(num)) {
        groups.set(num, { surveyNumber: num, surveyTitle: title, items: [] });
      }
      groups.get(num)!.items.push(r);
    });

    return Array.from(groups.values());
  }, [filteredResponses, surveys]);

  const surveyRows = useMemo(() => {
    return surveys.map((s) => {
      const countForSurvey = allResponses.filter(
        (r) => String(r.survey_number || "").trim() === String(s.number).trim()
      ).length;
      const hasLink = Boolean(s.forms_url && s.forms_url.trim());
      return {
        ...s,
        responseCount: countForSurvey,
        status: hasLink ? "Aktív" : "Linkre vár",
        updatedText: s.updated_at
          ? new Date(s.updated_at).toLocaleString("hu-HU")
          : "Nincs frissítve",
        rate: Math.min(100, countForSurvey * 10),
      };
    });
  }, [surveys, allResponses]);

  const handleFile = (file?: File) => {
    if (!file) return;
    setUploadedFile(file.name);
  };

  const handleDraftUrlChange = (index: number, value: string) => {
    setDraftSurveys((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, forms_url: value } : item))
    );
  };

  const handleSaveSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onSaveSurveys(draftSurveys);
  };

  const displayName = adminName || adminEmail || "Adminisztrátor";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="admin-app">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <img src="/szechenyi-istvan-egyetem-logo.png" alt="Széchenyi István Egyetem" />
          <span>Kutatói Körkép</span>
        </div>
        <nav className="admin-nav" aria-label="Admin navigáció">
          <button
            type="button"
            className={activePage === "overview" ? "active" : ""}
            onClick={() => setActivePage("overview")}
          >
            <Grid />
            Áttekintés
          </button>
          <button
            type="button"
            className={activePage === "surveys" ? "active" : ""}
            onClick={() => setActivePage("surveys")}
          >
            <Document />
            Kérdőívek
          </button>
          <button
            type="button"
            className={activePage === "analysis" ? "active" : ""}
            onClick={() => setActivePage("analysis")}
          >
            <Chart />
            Válaszok
          </button>
        </nav>
        <div className="admin-profile">
          <span className="profile-avatar">{initials || "AD"}</span>
          <span>
            <strong>{displayName}</strong>
            <small>{adminEmail || "Admin jogosultság"}</small>
          </span>
          <button type="button" onClick={onLogout} aria-label="Kijelentkezés">
            <Logout />
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-header">
          <div>
            <span className="admin-kicker">Adminisztráció</span>
            <h1>{pageTitle}</h1>
          </div>
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <button
              className="period-button"
              type="button"
              onClick={() => onRefreshResponses()}
            >
              Adatok frissítése
            </button>
            <button
              className="admin-upload-button"
              type="button"
              onClick={() => setShowUpload(true)}
            >
              <Upload />
              Kérdőív feltöltése
            </button>
          </div>
        </header>

        {activePage === "overview" && (
          <>
            <section className="metric-grid" aria-label="Fő mutatók">
              <article>
                <span>Összes mentett válaszsor</span>
                <strong>{allResponses.length}</strong>
                <small>{uniqueRespondentsCount} egyedi anonim kitöltőtől</small>
              </article>
              <article>
                <span>Bekötött kérdőívek</span>
                <strong>{activeSurveyCount}</strong>
                <small>{surveys.length} kérdőívből</small>
              </article>
              <article>
                <span>Aktív kitöltők</span>
                <strong>{uniqueRespondentsCount}</strong>
                <small>Anonim azonosítóval rögzítve</small>
              </article>
              <article>
                <span>Kérdőív témakörök</span>
                <strong>{surveys.length}</strong>
                <small>01 – 06 sorszámozással</small>
              </article>
            </section>

            <section className="admin-content-grid">
              <article className="admin-card response-chart-card">
                <div className="card-heading">
                  <div>
                    <span className="card-label">GYORS SZŰRÉS</span>
                    <h2>Beérkezett válaszok emberenként és kérdőívenként</h2>
                  </div>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setActivePage("analysis")}
                  >
                    Teljes nézet <ChevronRight />
                  </button>
                </div>

                <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1rem" }}>
                  <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
                    <span>Ember (anonim azonosító)</span>
                    <select
                      value={selectedUserKey}
                      onChange={(e) => setSelectedUserKey(e.target.value)}
                      style={{ padding: "0.45rem 0.65rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                    >
                      <option value="all">Összes felhasználó</option>
                      {userOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
                    <span>Kérdőív</span>
                    <select
                      value={selectedSurveyNum}
                      onChange={(e) => setSelectedSurveyNum(e.target.value)}
                      style={{ padding: "0.45rem 0.65rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                    >
                      <option value="all">Összes kérdőív</option>
                      {surveyOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  {(selectedUserKey !== "all" || selectedSurveyNum !== "all") && (
                    <button
                      type="button"
                      className="period-button"
                      style={{ alignSelf: "flex-end" }}
                      onClick={() => {
                        setSelectedUserKey("all");
                        setSelectedSurveyNum("all");
                      }}
                    >
                      Szűrők törlése
                    </button>
                  )}
                </div>

                {filteredResponses.length === 0 ? (
                  <p className="login-note">Nincs a kiválasztott szűrésnek megfelelő válasz.</p>
                ) : (
                  <ul style={{ paddingLeft: "1.1rem", fontSize: "0.88rem", maxHeight: "260px", overflowY: "auto" }}>
                    {filteredResponses.map((r) => (
                      <li key={r.id} style={{ marginBottom: "0.55rem" }}>
                        <strong>{formatUserLabel(r)}</strong> — <span>[#{r.survey_number}]</span>{" "}
                        <em>{r.question_text}</em> → <strong>{r.answer_text}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </article>

              <article className="admin-card wellbeing-card">
                <div className="card-heading">
                  <div>
                    <span className="card-label">ADATBÁZIS ÁLLAPOT</span>
                    <h2>Válaszok összesítése</h2>
                  </div>
                  <span className="trend-chip">{allResponses.length} sor</span>
                </div>
                <div className="donut-wrap">
                  <div className="donut">
                    <span>
                      <strong>{uniqueRespondentsCount}</strong>
                      <small>kitöltő</small>
                    </span>
                  </div>
                  <div className="donut-copy">
                    <strong>Élő adatkapcsolat</strong>
                    <p>A Google Forms beküldések automatikusan jelennek meg a válaszok nézetben.</p>
                  </div>
                </div>
              </article>
            </section>
          </>
        )}

        {(activePage === "overview" || activePage === "surveys") && (
          <section className="admin-card survey-table-card">
            <div className="card-heading">
              <div>
                <span className="card-label">KÉRDŐÍVEK</span>
                <h2>{activePage === "surveys" ? "Kérdőívek és Google Forms linkek" : "Kérdőívek állapota"}</h2>
              </div>
              {activePage === "overview" && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setActivePage("surveys")}
                >
                  Linkek szerkesztése <ChevronRight />
                </button>
              )}
            </div>

            <div className="survey-table">
              <div className="table-row table-header">
                <span>Név</span>
                <span>Válaszsorok</span>
                <span>Arány</span>
                <span>Állapot</span>
                <span>Frissítve</span>
                <span />
              </div>
              {surveyRows.map((survey) => (
                <div className="table-row" key={survey.number}>
                  <span className="table-title">
                    <i>
                      <Document />
                    </i>
                    {survey.number} – {survey.title}
                  </span>
                  <span>{survey.responseCount}</span>
                  <span className="rate-cell">
                    <i>
                      <b style={{ width: `${survey.rate}%` }} />
                    </i>
                    {survey.rate}%
                  </span>
                  <span>
                    <b className={`status ${survey.status === "Aktív" ? "active-status" : ""}`}>
                      {survey.status}
                    </b>
                  </span>
                  <span>{survey.updatedText}</span>
                  <button
                    type="button"
                    className="more-button"
                    onClick={() => setActivePage("surveys")}
                    aria-label={`${survey.title} szerkesztése`}
                  >
                    <More />
                  </button>
                </div>
              ))}
            </div>

            {activePage === "surveys" && (
              <form className="login-form" onSubmit={handleSaveSubmit} style={{ marginTop: "1.5rem" }}>
                <strong style={{ fontSize: "0.95rem" }}>
                  Előre kitöltött Google Forms linkek beállítása (ANON_TOKEN_HELYE helyőrzővel)
                </strong>
                {draftSurveys.map((s, idx) => (
                  <label key={s.number}>
                    {s.number} – {s.title}
                    <input
                      type="url"
                      placeholder="https://docs.google.com/forms/d/e/.../viewform?usp=pp_url&entry.XXXX=ANON_TOKEN_HELYE"
                      value={s.forms_url}
                      onChange={(e) => handleDraftUrlChange(idx, e.target.value)}
                    />
                  </label>
                ))}
                <button className="login-submit" type="submit" disabled={isAdminSaving}>
                  {isAdminSaving ? "Mentés..." : "Linkek mentése"} <ChevronRight />
                </button>
                {adminError && (
                  <p className="login-note" role="alert">
                    {adminError}
                  </p>
                )}
                {adminMessage && <p className="login-note">{adminMessage}</p>}
              </form>
            )}
          </section>
        )}

        {activePage === "analysis" && (
          <section className="admin-card">
            <div className="card-heading">
              <div>
                <span className="card-label">RÉSZLETES NÉZET</span>
                <h2>Válaszok szűrése emberenként és kérdőívenként</h2>
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap", marginBottom: "1.2rem" }}>
              <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
                <span>Ember</span>
                <select
                  value={selectedUserKey}
                  onChange={(e) => setSelectedUserKey(e.target.value)}
                  style={{ padding: "0.5rem 0.7rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                >
                  <option value="all">Összes felhasználó</option>
                  {userOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem" }}>
                <span>Kérdőív</span>
                <select
                  value={selectedSurveyNum}
                  onChange={(e) => setSelectedSurveyNum(e.target.value)}
                  style={{ padding: "0.5rem 0.7rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                >
                  <option value="all">Összes kérdőív</option>
                  {surveyOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="period-button"
                style={{ alignSelf: "flex-end" }}
                onClick={() => {
                  setSelectedUserKey("all");
                  setSelectedSurveyNum("all");
                }}
              >
                Szűrők törlése
              </button>
            </div>

            {groupedBySurvey.length === 0 ? (
              <p className="login-note">Nincs megjeleníthető válasz a jelenlegi szűrés mellett.</p>
            ) : (
              <div style={{ display: "grid", gap: "1rem" }}>
                {groupedBySurvey.map((group) => (
                  <article key={group.surveyNumber} className="admin-card">
                    <h3 style={{ marginBottom: "0.6rem" }}>
                      {group.surveyNumber} – {group.surveyTitle} ({group.items.length} válaszsor)
                    </h3>
                    <ul style={{ paddingLeft: "1.1rem", fontSize: "0
