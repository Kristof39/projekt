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

function formatSubmissionTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const timeStr = d.toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit" });
  if (isToday) return `Ma, ${timeStr}`;

  const dateStr = d.toLocaleDateString("hu-HU", { month: "2-digit", day: "2-digit" });
  return `${dateStr} ${timeStr}`;
}

interface AdminDashboardProps {
  adminEmail: string | null;
  adminName: string | null;
  surveys: SurveyItem[];
  allResponses: QuestionAnswer[];
  isAdminSaving: boolean;
  adminError: string | null;
  adminMessage: string | null;
  onSaveSurveys: (draft: SurveyItem[]) => Promise<boolean>;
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
  const [newNumber, setNewNumber] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newFormsUrl, setNewFormsUrl] = useState("");
  const [newEstimatedTime, setNewEstimatedTime] = useState("5 perc");
  const [newDescription, setNewDescription] = useState("");
  const [uploadFormError, setUploadFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftSurveys(surveys);
  }, [surveys]);

  const pageTitle =
    activePage === "overview"
      ? "Áttekintés"
      : activePage === "surveys"
        ? "Kérdőívek"
        : "Kitöltések";

  const activeSurveyCount = useMemo(
    () => surveys.filter((s) => Boolean(s.forms_url && s.forms_url.trim())).length,
    [surveys]
  );

  const uniqueRespondentsCount = useMemo(() => {
    const keys = new Set(allResponses.map(getUserFilterKey));
    return keys.size;
  }, [allResponses]);

  const recentSubmissions = useMemo(() => {
    const seen = new Set<string>();
    const rows: { id: number; respondent: string; surveyName: string; timeText: string }[] = [];

    for (const r of allResponses) {
      const userKey = getUserFilterKey(r);
      const surveyNum = String(r.survey_number || "").trim();
      const minuteKey = r.submitted_at ? String(r.submitted_at).slice(0, 16) : String(r.id);
      const dedupeKey = `${userKey}|${surveyNum}|${minuteKey}`;

      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const matched = surveys.find((s) => String(s.number).trim() === surveyNum);
      rows.push({
        id: r.id,
        respondent: r.user_id
          ? `Anonim #${r.user_id}`
          : r.anon_user_token
            ? `Anonim (${r.anon_user_token.slice(0, 8)}...)`
            : "Anonim kitöltő",
        surveyName: r.survey_title || matched?.title || `Kérdőív #${surveyNum}`,
        timeText: formatSubmissionTime(r.submitted_at),
      });

      if (rows.length >= 6) break;
    }

    return rows;
  }, [allResponses, surveys]);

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

  const openUploadModal = () => {
    const maxNum = surveys.reduce((max, s) => {
      const parsed = parseInt(String(s.number).replace(/\D/g, ""), 10);
      return Number.isFinite(parsed) && parsed > max ? parsed : max;
    }, 0);
    setNewNumber(String(maxNum + 1).padStart(2, "0"));
    setNewTitle("");
    setNewFormsUrl("");
    setNewEstimatedTime("5 perc");
    setNewDescription("");
    setUploadedFile("");
    setUploadFormError(null);
    setShowUpload(true);
  };

  const handleNewSurveySubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setUploadFormError(null);

    const trimmedNumber = newNumber.trim();
    const trimmedTitle = newTitle.trim();
    const trimmedUrl = newFormsUrl.trim();

    if (!trimmedNumber) {
      setUploadFormError("Add meg, hányas számú a kérdőív (pl. 07).");
      return;
    }
    if (!trimmedTitle) {
      setUploadFormError("Add meg, mi a kérdőív címe.");
      return;
    }
    if (!trimmedUrl && !uploadedFile) {
      setUploadFormError("Add meg a Google Forms linket (vagy tölts fel egy fájlt).");
      return;
    }

    const formattedNumber = /^\d+$/.test(trimmedNumber)
      ? trimmedNumber.padStart(2, "0")
      : trimmedNumber;

    const newEntry: SurveyItem = {
      number: formattedNumber,
      title: trimmedTitle,
      description:
        newDescription.trim() || `${trimmedTitle} – kutatási kérdőív kitöltése.`,
      estimated_time: newEstimatedTime.trim() || "5 perc",
      forms_url: trimmedUrl,
    };

    const existingIdx = draftSurveys.findIndex(
      (s) => String(s.number).trim() === formattedNumber
    );

    let updatedList: SurveyItem[];
    if (existingIdx >= 0) {
      updatedList = draftSurveys.map((item, idx) =>
        idx === existingIdx ? { ...item, ...newEntry } : item
      );
    } else {
      updatedList = [...draftSurveys, newEntry].sort((a, b) =>
        String(a.number).localeCompare(String(b.number), "hu", { numeric: true })
      );
    }

    setDraftSurveys(updatedList);
    const saved = await onSaveSurveys(updatedList);
    if (saved) {
      setShowUpload(false);
      setActivePage("surveys");
    }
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
            Kitöltések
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
          <div className="actions">
            <button
              className="period-button"
              type="button"
              onClick={() => onRefreshResponses()}
            >
              Frissítés
            </button>
            <button
              className="admin-upload-button"
              type="button"
              onClick={openUploadModal}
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
                <span>Összes kitöltő</span>
                <strong>{uniqueRespondentsCount}</strong>
                <small>{allResponses.length} mentett válaszsor</small>
              </article>
              <article>
                <span>Bekötött kérdőívek</span>
                <strong>{activeSurveyCount}</strong>
                <small>{surveys.length} kérdőívből</small>
              </article>
              <article>
                <span>Összes válaszsor</span>
                <strong>{allResponses.length}</strong>
                <small>Anonim azonosítóval rögzítve</small>
              </article>
              <article>
                <span>Kérdőív témakörök</span>
                <strong>{surveys.length}</strong>
                <small>Adatbázisban rögzítve</small>
              </article>
            </section>

            <section className="admin-content-grid">
              <article className="admin-card">
                <div className="card-heading">
                  <div>
                    <span className="card-label">KITÖLTÉSEK</span>
                    <h2>Legutóbbi kitöltések</h2>
                  </div>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setActivePage("analysis")}
                  >
                    Összes megtekintése <ChevronRight />
                  </button>
                </div>

                {recentSubmissions.length === 0 ? (
                  <p className="login-note">Még nem érkezett kitöltés az adatbázisba.</p>
                ) : (
                  <div className="survey-table">
                    <div
                      className="table-row table-header"
                      style={{
                        gridTemplateColumns: "1fr 1.4fr 110px",
                        minWidth: "100%",
                      }}
                    >
                      <span>Kitöltő</span>
                      <span>Kérdőív</span>
                      <span>Időpont</span>
                    </div>
                    {recentSubmissions.map((row) => (
                      <div
                        className="table-row"
                        key={row.id}
                        style={{
                          gridTemplateColumns: "1fr 1.4fr 110px",
                          minWidth: "100%",
                        }}
                      >
                        <strong style={{ color: "var(--sze-navy)" }}>{row.respondent}</strong>
                        <span style={{ color: "var(--sze-navy)", fontWeight: 600 }}>
                          {row.surveyName}
                        </span>
                        <span>{row.timeText}</span>
                      </div>
                    ))}
                  </div>
                )}
              </article>

              <article className="admin-card wellbeing-card">
                <div className="card-heading">
                  <div>
                    <span className="card-label">ADATBÁZIS ÁLLAPOT</span>
                    <h2>Kitöltések aránya</h2>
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
                    <p>A Google Forms beküldések automatikusan megjelennek a kitöltések között.</p>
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
              {activePage === "overview" ? (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setActivePage("surveys")}
                >
                  Linkek szerkesztése <ChevronRight />
                </button>
              ) : (
                <button
                  type="button"
                  className="text-button"
                  onClick={openUploadModal}
                >
                  + Új kérdőív hozzáadása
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
              <form className="login-form" style={{ marginTop: "24px" }} onSubmit={handleSaveSubmit}>
                <span className="card-label">GOOGLE FORMS LINKEK (ANON_TOKEN_HELYE)</span>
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
          <section className="analysis-grid">
            <article className="admin-card full-analysis">
              <div className="card-heading">
                <div>
                  <span className="card-label">KITÖLTÉSEK</span>
                  <h2>Kitöltések szűrése emberenként és kérdőívenként</h2>
                </div>
              </div>

              <div className="filter-bar">
                <label>
                  Ember
                  <select
                    value={selectedUserKey}
                    onChange={(e) => setSelectedUserKey(e.target.value)}
                  >
                    <option value="all">Összes felhasználó</option>
                    {userOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Kérdőív
                  <select
                    value={selectedSurveyNum}
                    onChange={(e) => setSelectedSurveyNum(e.target.value)}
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
                  onClick={() => {
                    setSelectedUserKey("all");
                    setSelectedSurveyNum("all");
                  }}
                >
                  Szűrők törlése
                </button>
              </div>

              {groupedBySurvey.length === 0 ? (
                <p className="login-note">Nincs megjeleníthető kitöltés a jelenlegi szűrés mellett.</p>
              ) : (
                <div className="analysis-grid">
                  {groupedBySurvey.map((group) => (
                    <article key={group.surveyNumber} className="admin-card">
                      <span className="card-label">KÉRDŐÍV #{group.surveyNumber}</span>
                      <h2>
                        {group.surveyTitle} ({group.items.length})
                      </h2>
                      <ul className="response-list">
                        {group.items.map((r) => (
                          <li key={r.id}>
                            <strong>{formatUserLabel(r)}</strong> — <em>{r.question_text}</em>:{" "}
                            <strong>{r.answer_text}</strong>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              )}
            </article>
          </section>
        )}
      </section>

      {showUpload && (
        <div className="upload-overlay" onMouseDown={() => setShowUpload(false)}>
          <section
            className="upload-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="login-close"
              type="button"
              onClick={() => setShowUpload(false)}
              aria-label="Bezárás"
            >
              <Close />
            </button>
            <span className="admin-kicker">Új kérdőív rögzítése</span>
            <h2 id="upload-title">Kérdőív feltöltése</h2>
            <p>
              Add meg, hányas számú a kérdőív, mi a címe és mi a Google Forms linkje, majd mentsd el az adatbázisba.
            </p>

            <form className="login-form" onSubmit={handleNewSurveySubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: "12px" }}>
                <label>
                  Hányas számú? *
                  <input
                    type="text"
                    placeholder="pl. 07"
                    required
                    value={newNumber}
                    onChange={(e) => setNewNumber(e.target.value)}
                  />
                </label>

                <label>
                  Mi a kérdőív címe? *
                  <input
                    type="text"
                    placeholder="pl. Oktatói utánpótlás"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                  />
                </label>
              </div>

              <label>
                Google Forms link *
                <input
                  type="url"
                  placeholder="https://docs.google.com/forms/d/e/.../viewform?usp=pp_url&entry.XXXX=ANON_TOKEN_HELYE"
                  value={newFormsUrl}
                  onChange={(e) => setNewFormsUrl(e.target.value)}
                />
              </label>

              <div style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: "12px" }}>
                <label>
                  Becsült idő
                  <input
                    type="text"
                    placeholder="pl. 5 perc"
                    value={newEstimatedTime}
                    onChange={(e) => setNewEstimatedTime(e.target.value)}
                  />
                </label>

                <label>
                  Rövid leírás (opcionális)
                  <input
                    type="text"
                    placeholder="Kártya hátoldalán megjelenő szöveg"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                  />
                </label>
              </div>

              <button
                className={`drop-zone ${uploadedFile ? "has-file" : ""}`}
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  handleFile(event.dataTransfer.files[0]);
                }}
              >
                <span>
                  <Upload />
                </span>
                <strong>
                  {uploadedFile || "Opcionális: húzz ide egy XLSX / CSV / JSON fájlt"}
                </strong>
                <small>
                  {uploadedFile ? "A fájl kiválasztva." : "XLSX, CSV vagy JSON • legfeljebb 10 MB"}
                </small>
              </button>
              <input
                ref={fileInputRef}
                hidden
                type="file"
                accept=".xlsx,.csv,.json"
                onChange={(event) => handleFile(event.target.files?.[0])}
              />

              {uploadFormError && (
                <p className="login-note" role="alert">
                  {uploadFormError}
                </p>
              )}
              {adminError && (
                <p className="login-note" role="alert">
                  {adminError}
                </p>
              )}

              <div className="upload-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowUpload(false)}
                >
                  Mégse
                </button>
                <button
                  type="submit"
                  className="confirm-button"
                  disabled={isAdminSaving || (!newTitle.trim() && !newNumber.trim())}
                >
                  {isAdminSaving ? "Mentés..." : "Mentés az adatbázisba"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default function App() {
  const [surveys, setSurveys] = useState<SurveyItem[]>(initialSurveys);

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
  const [isResultOpen, setIsResultOpen] = useState(false);
  const [myResponses, setMyResponses] = useState<QuestionAnswer[]>([]);

  const [adminToken, setAdminToken] = useState<string | null>(() => sessionStorage.getItem("adminToken"));
  const [adminEmail, setAdminEmail] = useState<string | null>(() => sessionStorage.getItem("adminEmail"));
  const [adminName, setAdminName] = useState<string | null>(() => sessionStorage.getItem("adminName"));
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminMessage, setAdminMessage] = useState<string | null>(null);
  const [allResponses, setAllResponses] = useState<QuestionAnswer[]>([]);
  const [isAdminSaving, setIsAdminSaving] = useState(false);

  const isLoggedIn = Boolean(anonUser || adminToken);

  useEffect(() => {
    fetch(`${API_URL}/api/surveys`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.surveys) && data.surveys.length > 0) {
          setSurveys(data.surveys);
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

  useEffect(() => {
    if (adminToken) {
      loadAdminData(adminToken);
    }
  }, [adminToken]);

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError(null);
    setAuthMessage(null);

    if (isLoggedIn) {
      setAuthError("Már be vagy jelentkezve. Új belépés előtt előbb jelentkezz ki.");
      return;
    }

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

      if (data.role === "admin") {
        setAnonUser(null);
        setMyResponses([]);
        localStorage.removeItem("anonUser");

        setAdminToken(data.token);
        setAdminEmail(data.adminEmail || trimmedEmail);
        setAdminName(data.adminName || null);
        sessionStorage.setItem("adminToken", data.token);
        if (data.adminEmail) sessionStorage.setItem("adminEmail", data.adminEmail);
        if (data.adminName) sessionStorage.setItem("adminName", data.adminName);

        setPassword("");
        setIsLoginOpen(false);
        await loadAdminData(data.token);
        return;
      }

      setAdminToken(null);
      setAdminEmail(null);
      setAdminName(null);
      sessionStorage.removeItem("adminToken");
      sessionStorage.removeItem("adminEmail");
      sessionStorage.removeItem("adminName");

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

  function handleLogout() {
    setAnonUser(null);
    setMyResponses([]);
    localStorage.removeItem("anonUser");

    setAdminToken(null);
    setAdminEmail(null);
    setAdminName(null);
    setAllResponses([]);
    sessionStorage.removeItem("adminToken");
    sessionStorage.removeItem("adminEmail");
    sessionStorage.removeItem("adminName");

    setAuthError(null);
    setAuthMessage("Sikeresen kijelentkezett.");
    setIsLoginOpen(false);
  }

  async function handleSaveSurveys(draftToSave: SurveyItem[]): Promise<boolean> {
    if (!adminToken) return false;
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
        body: JSON.stringify({ surveys: draftToSave }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminError(data.error || "Nem sikerült menteni a kérdőívet.");
        return false;
      }
      if (Array.isArray(data.surveys)) {
        setSurveys(data.surveys);
      }
      setAdminMessage(data.message || "Kérdőív és Google Forms link elmentve.");
      return true;
    } catch {
      setAdminError("Hálózati hiba a mentés során.");
      return false;
    } finally {
      setIsAdminSaving(false);
    }
  }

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

  if (adminToken) {
    return (
      <AdminDashboard
        adminEmail={adminEmail}
        adminName={adminName}
        surveys={surveys}
        allResponses={allResponses}
        isAdminSaving={isAdminSaving}
        adminError={adminError}
        adminMessage={adminMessage}
        onSaveSurveys={handleSaveSurveys}
        onRefreshResponses={() => loadAdminData(adminToken)}
        onLogout={handleLogout}
      />
    );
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
          {anonUser && (
            <button
              className="nav-link"
              type="button"
              onClick={() => setIsResultOpen(true)}
            >
              Válaszaim ({myResponses.length})
            </button>
          )}
          <button
            className="login-button"
            type="button"
            onClick={() => {
              setAuthError(null);
              setIsLoginOpen(true);
            }}
          >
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

      {isLoginOpen && (
        <div className="login-overlay" role="presentation" onMouseDown={() => setIsLoginOpen(false)}>
          <section
            className="login-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="login-close"
              type="button"
              aria-label="Bejelentkezés bezárása"
              onClick={() => setIsLoginOpen(false)}
            >
              <Close />
            </button>
            <span className="login-kicker">Oktatói felület</span>
            <h2 id="login-title">Bejelentkezés</h2>

            {isLoggedIn ? (
              <div>
                <p className="login-intro">
                  Jelenleg be vagy jelentkezve (Anonim ID: #{anonUser?.id}). Másik fiókkal vagy adminként való belépéshez előbb jelentkezz ki.
                </p>
                <button
                  type="button"
                  className="period-button"
                  onClick={handleLogout}
                >
                  Kijelentkezés
                </button>
              </div>
            ) : (
              <>
                <p className="login-intro">
                  Lépjen be e-mail-címével és jelszavával. A rendszer csak anonim hash-azonosítót tárol.
                </p>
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
              </>
            )}

            {authError && (
              <p className="login-note" role="alert">
                {authError}
              </p>
            )}
            {authMessage && <p className="login-note">{authMessage}</p>}
          </section>
        </div>
      )}

      {isResultOpen && anonUser && (
        <div className="login-overlay" role="presentation" onMouseDown={() => setIsResultOpen(false)}>
          <section
            className="login-panel"
            role="dialog"
            aria-modal="true"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="login-close"
              type="button"
              aria-label="Ablak bezárása"
              onClick={() => setIsResultOpen(false)}
            >
              <Close />
            </button>
            <span className="login-kicker">Anonim ID: #{anonUser.id}</span>
            <h2>Mentett válaszaim</h2>
            <p className="login-intro">A Google Formsban beküldött válaszaid kérdésenként rögzítve:</p>

            {myResponses.length === 0 ? (
              <p className="login-note">Még nem érkezett vissza válasz a Google Formsból.</p>
            ) : (
              <ul className="response-list">
                {myResponses.map((r) => (
                  <li key={r.id}>
                    <strong>
                      [Kérdőív #{r.survey_number}] {r.question_text}
                    </strong>
                    <div>{r.answer_text}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
