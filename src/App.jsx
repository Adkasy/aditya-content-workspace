import { useEffect, useRef, useState, lazy, Suspense } from "react";
import {
  LayoutDashboard,
  Lightbulb,
  CalendarDays,
  Plus,
  Search,
  ArrowUpRight,
  ArrowRight,
  Film,
  FileText,
  Image as ImageIcon,
  FolderOpen,
  Check,
  Copy,
  Download,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Clapperboard,
  Target,
  Flag,
  Building2,
  Utensils,
  Settings,
  Upload,
} from "lucide-react";
import Modal, { ModalContext } from "./components/Modal.jsx";
import WeekPicker from "./components/WeekPicker.jsx";
import CarouselSlides from "./components/CarouselSlides.jsx";
const ScriptEditor = lazy(() => import("./components/ScriptEditor.jsx"));
import {
  STATUSES,
  STATUS_COLORS,
  uuid,
  nextCode,
  summarize,
  newContent,
  seed,
  dateKey,
  mondayOf,
  addDays,
  inWeek,
  metrics,
  readiness,
  safeUrl,
  validateBackup,
} from "./lib/model.js";
import { loadWorkspace, saveWorkspace, makeThumbnail } from "./lib/storage.js";

const fmt = (d) =>
  d
    ? new Date(`${d}T12:00:00`).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      })
    : "Belum dijadwalkan";
const icons = [Utensils, Clapperboard, Flag, Building2];
function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Chip({ code, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`id-chip ${code?.startsWith("IDEA") ? "idea" : "video"}`}
    >
      {code}
      <ArrowUpRight size={11} />
    </button>
  );
}
function Status({ value }) {
  return (
    <span
      className={`status ${STATUS_COLORS[STATUSES.indexOf(value)] || "slate"}`}
    >
      <i />
      {value}
    </span>
  );
}
function Cover({ content, index = 0, large = false }) {
  const Icon = icons[index % 4];
  return content?.thumbnail ? (
    <img
      draggable={false}
      className={`cover ${large ? "large" : ""}`}
      src={content.thumbnail}
      alt={`Thumbnail ${content.title}`}
    />
  ) : (
    <div className={`cover cover-${index % 4} ${large ? "large" : ""}`}>
      <div className="orb" />
      <Icon size={large ? 48 : 30} strokeWidth={1.3} />
      <span>{large ? "IDEA / LAB" : "NO COVER YET"}</span>
    </div>
  );
}

export default function App() {
  const [data, setData] = useState(null),
    [view, setView] = useState("dashboard"),
    [modal, setModal] = useState(null),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("Semua"),
    [statuses, setStatuses] = useState([]),
    [undo, setUndo] = useState(null),
    [week, setWeek] = useState(mondayOf()),
    [calendar, setCalendar] = useState(false),
    [saveState, setSaveState] = useState("loading"),
    [toast, setToast] = useState(""),
    [loadError, setLoadError] = useState("");
  const timer = useRef(),
    generation = useRef(0),
    toastTimer = useRef();
  const notify = (message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3500);
  };
  useEffect(() => {
    let alive = true;
    loadWorkspace()
      .then((saved) => {
        if (alive) setData(saved || seed());
      })
      .catch(() =>
        setLoadError(
          "Penyimpanan browser tidak bisa dibuka. Coba browser normal dengan penyimpanan situs diizinkan.",
        ),
      );
    return () => {
      alive = false;
      clearTimeout(toastTimer.current);
    };
  }, []);
  useEffect(() => {
    if (!data) return;
    if (!data.workspaceName.trim()) {
      setSaveState("error");
      return;
    }
    setSaveState("saving");
    const n = ++generation.current;
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () =>
        saveWorkspace(data)
          .then(() => {
            if (n === generation.current) setSaveState("saved");
          })
          .catch(() => setSaveState("error")),
      350,
    );
    return () => clearTimeout(timer.current);
  }, [data]);
  useEffect(() => {
    const guard = (e) => {
      if (saveState === "saving" || saveState === "error") {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [saveState]);
  function updateContent(id, patch) {
    setData((old) => ({
      ...old,
      contents: old.contents.map((c) =>
        c.id === id
          ? { ...c, ...patch, updatedAt: new Date().toISOString() }
          : c,
      ),
    }));
  }
  function updateIdea(id, patch) {
    setData((old) => ({
      ...old,
      ideas: old.ideas.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    }));
  }
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      notify("Disalin ke clipboard.");
    } catch {
      notify("Clipboard diblokir browser. Pilih teks lalu copy manual.");
    }
  }
  function addPlan(ideaId) {
    const idea = data.ideas.find((i) => i.id === ideaId);
    if (!idea) return;
    const c = newContent(idea, data.contents);
    setData((old) => ({ ...old, contents: [...old.contents, c] }));
    setModal({ type: "content", id: c.id });
    notify(`${c.code} ditambahkan ke Content Plan.`);
  }
  function changeStatus(c, status) {
    const patch = { status };
    if (["Siap Tayang", "Published"].includes(status) && !c.completedAt)
      patch.completedAt = dateKey();
    if (status === "Published" && !c.publishedAt) patch.publishedAt = dateKey();
    if (c.status === "Published" && status !== "Published")
      patch.publishedAt = "";
    updateContent(c.id, patch);
  }
  function exportBackup() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `aditya-workspace-${dateKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (loadError)
    return (
      <main className="p-12">
        <h1>Penyimpanan tidak tersedia</h1>
        <p>{loadError}</p>
      </main>
    );
  if (!data) return <main className="p-12">Membuka workspace…</main>;
  const current = data.contents.find((c) => c.id === modal?.id),
    idea = data.ideas.find((i) => i.id === modal?.id),
    stats = metrics(data, week),
    today = dateKey();
  const planned = data.contents.filter(
    (c) =>
      (!statuses.length || statuses.includes(c.status)) &&
      `${c.code} ${c.title}`.toLowerCase().includes(query.toLowerCase()) &&
      (filter === "Semua" ||
        (filter === "Belum dijadwalkan"
          ? !c.releaseDate
          : filter === "Terlambat"
            ? c.releaseDate && c.releaseDate < today && c.status !== "Published"
            : filter === "Minggu ini"
              ? inWeek(c.releaseDate, week)
              : c.status === filter)),
  );
  const upcoming = data.contents
    .filter((c) => c.releaseDate && c.status !== "Published")
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
  const attention = data.contents.filter(
    (c) =>
      c.status !== "Published" &&
      ((c.releaseDate && c.releaseDate < today) ||
        (c.releaseDate &&
          c.releaseDate <= addDays(today, 7) &&
          readiness(c).some((x) => !x.done))),
  );
  function openContent(c) {
    setModal({ type: "content", id: c.id });
  }
  async function saveNow() {
    if (!data.workspaceName.trim()) {
      notify("Nama workspace tidak boleh kosong.");
      return false;
    }
    clearTimeout(timer.current);
    try {
      await saveWorkspace(data);
      setSaveState("saved");
      return true;
    } catch {
      setSaveState("error");
      notify("Penyimpanan gagal. Modal tetap terbuka.");
      return false;
    }
  }
  function moveContent(id, day) {
    const c = data.contents.find((c) => c.id === id);
    if (!c) return;
    setUndo({ id, date: c.releaseDate });
    updateContent(id, { releaseDate: day });
    notify("Tanggal tayang diperbarui.");
  }
  function cardClick(e, fn) {
    if (!e.target.closest("button,a,input,select,textarea,label")) fn();
  }
  function cardKey(e, fn) {
    if (e.target === e.currentTarget && ["Enter", " "].includes(e.key)) {
      e.preventDefault();
      fn();
    }
  }
  const period = <WeekPicker value={week} onChange={setWeek} />;
  const contentRow = (c) => (
    <div className="compact-row" key={c.id}>
      <div>
        <Chip code={c.code} onClick={() => openContent(c)} />
        <button
          className="block text-left font-semibold mt-2"
          onClick={() => openContent(c)}
        >
          {c.title}
        </button>
        <p className="text-xs text-stone-500 mt-1">
          {fmt(c.releaseDate)} {c.releaseDate && `${c.releaseTime} WIB`}
        </p>
      </div>
      <Status value={c.status} />
    </div>
  );
  return (
    <ModalContext.Provider
      value={{
        type: modal?.type,
        status: saveState,
        save: saveNow,
        back: ["script", "upload"].includes(modal?.type)
          ? () => setModal({ type: "content", id: modal.id })
          : null,
      }}
    >
      <div className="app-shell">
        <aside className="sidebar">
          <a
            className="wordmark"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setView("dashboard");
            }}
          >
            {data.workspaceName}
            <span>CONTENT WORKSPACE</span>
          </a>
          <p className="eyebrow nav-label">YOUR STUDIO</p>
          <nav>
            {[
              ["dashboard", LayoutDashboard, "Dashboard"],
              ["ideas", Lightbulb, "Bank Ideas"],
              ["plan", CalendarDays, "Content Plan"],
            ].map(([id, Icon, label]) => (
              <button
                key={id}
                onClick={() => {
                  setView(id);
                  setQuery("");
                }}
                className={view === id ? "active" : ""}
              >
                <Icon size={19} />
                {label}
                {view === id && <span className="nav-dot" />}
              </button>
            ))}
          </nav>
          <div className="sidebar-note">
            <Sparkles size={24} />
            <strong>
              Make room for
              <br />
              your next idea.
            </strong>
            <p>Satu tempat, dari inspirasi sampai publikasi.</p>
            <button onClick={() => setModal({ type: "newIdea" })}>
              Catat ide <ArrowUpRight size={17} />
            </button>
          </div>
          <button
            className="profile"
            onClick={() => setModal({ type: "settings" })}
          >
            <span className="avatar">{data.workspaceName.slice(0, 1)}</span>
            <span>
              {data.workspaceName}
              <small>Personal workspace</small>
            </span>
            <Settings size={16} />
          </button>
        </aside>
        <main className="main">
          <header className="topbar">
            <span>
              <span className="live-dot" /> Personal studio
            </span>
            <button
              onClick={() => setModal({ type: "settings" })}
              className="local-status"
            >
              <CloudOff size={14} /> Lokal di browser
            </button>
          </header>
          <div className="page">
            <div className="page-heading">
              <div>
                <p className="eyebrow">CREATE WITH INTENTION</p>
                <h1>
                  {view === "dashboard"
                    ? "Content Overview"
                    : view === "ideas"
                      ? "Bank Ideas"
                      : "Content Plan"}
                </h1>
                <p className="subheading">
                  {view === "dashboard"
                    ? "Ruang untuk melihat progres, menentukan fokus, dan terus berkarya."
                    : view === "ideas"
                      ? "Tangkap idenya sekarang. Kembangkan saat waktunya tepat."
                      : "Dari sebuah ide menjadi konten yang siap dibagikan."}
                </p>
              </div>
              <button
                className="btn primary"
                onClick={() =>
                  setModal({ type: view === "plan" ? "newPlan" : "newIdea" })
                }
              >
                <Plus size={17} />
                {view === "plan" ? "Rencanakan konten" : "Tambah ide"}
              </button>
            </div>
            {view === "dashboard" && (
              <>
                <div className="hero">
                  <div className="hero-copy">
                    <p className="eyebrow">YOUR WEEK, IN FOCUS</p>
                    <h2>
                      {stats.published}
                      <span> / {data.weeklyTarget}</span>
                      <br />
                      konten sudah tayang.
                    </h2>
                    <p>
                      {stats.ready
                        ? `${stats.ready} konten siap untuk giliran berikutnya.`
                        : "Mulai dari satu ide. Bangun ritme lo minggu ini."}
                    </p>
                    {period}
                    <button
                      className="text-link"
                      onClick={() => setView("plan")}
                    >
                      Buka content plan <ArrowRight size={16} />
                    </button>
                  </div>
                  <div className="hero-art" aria-hidden="true">
                    <div className="story-sun" />
                    <div className="story-orbit" />
                    <div className="story-sheet">
                      <span>STORYBOARD</span>
                      <i />
                      <i />
                      <div className="story-play">▷</div>
                      <div className="story-lines">
                        <i />
                        <i />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="metrics">
                  {[
                    ["Ide belum direncanakan", stats.idle, Lightbulb, "ideas"],
                    ["Dalam produksi", stats.active, Film, "plan"],
                    ["Stok siap tayang", stats.ready, CheckCircle2, "ready"],
                    [
                      "Selesai minggu ini",
                      stats.completed,
                      Target,
                      "completed",
                    ],
                  ].map(([label, value, Icon, dest], n) => (
                    <button
                      key={label}
                      className={`metric ${n === 0 ? "highlight" : ""}`}
                      onClick={() => {
                        setView(dest === "ideas" ? "ideas" : "plan");
                        setFilter("Semua");
                        setStatuses(dest === "ready" ? ["Siap Tayang"] : []);
                      }}
                    >
                      <div>
                        <span>{label}</span>
                        <Icon size={18} />
                      </div>
                      <strong>{value.toString().padStart(2, "0")}</strong>
                      <small>
                        {n === 3
                          ? "Berdasarkan tanggal selesai produksi"
                          : "Lihat detail"}{" "}
                        <ArrowUpRight size={13} />
                      </small>
                    </button>
                  ))}
                </div>
                <div className="dashboard-grid">
                  <section className="panel">
                    <div className="section-title">
                      <h2>Ritme produksi</h2>
                      <span className="text-xs text-stone-500">4 minggu</span>
                    </div>
                    <div className="legend">
                      <span>
                        <i className="purple-bg" />
                        Selesai produksi
                      </span>
                      <span>
                        <i className="yellow-bg" />
                        Published
                      </span>
                    </div>
                    <div className="chart">
                      {[-3, -2, -1, 0].map((n) => {
                        const w = addDays(week, n * 7),
                          m = metrics(data, w),
                          max = Math.max(
                            data.weeklyTarget,
                            ...[-3, -2, -1, 0].flatMap((x) => {
                              const s = metrics(data, addDays(week, x * 7));
                              return [s.completed, s.published];
                            }),
                          );
                        return (
                          <div className="chart-group" key={n}>
                            <div className="bars">
                              <div>
                                <span>{m.completed}</span>
                                <i
                                  className="purple-bg"
                                  style={{
                                    height: `${Math.max(3, (m.completed / max) * 110)}px`,
                                  }}
                                />
                              </div>
                              <div>
                                <span>{m.published}</span>
                                <i
                                  className="yellow-bg"
                                  style={{
                                    height: `${Math.max(3, (m.published / max) * 110)}px`,
                                  }}
                                />
                              </div>
                            </div>
                            <small>{fmt(w)}</small>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                  <section className="panel">
                    <div className="section-title">
                      <h2>Production pipeline</h2>
                      <Film size={18} />
                    </div>
                    <div className="space-y-3 mt-5">
                      {STATUSES.map((s, n) => {
                        const count = data.contents.filter(
                          (c) => c.status === s,
                        ).length;
                        return (
                          <button
                            className="pipeline-row"
                            key={s}
                            onClick={() => {
                              setView("plan");
                              setFilter("Semua");
                              setStatuses([s]);
                            }}
                          >
                            <span>{s}</span>
                            <div>
                              <i
                                className={STATUS_COLORS[n] + "-bg"}
                                style={{
                                  width: `${data.contents.length ? (count / data.contents.length) * 100 : 0}%`,
                                }}
                              />
                            </div>
                            <b>{count}</b>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                  <section className="panel">
                    <div className="section-title">
                      <h2>Butuh perhatian</h2>
                      <AlertCircle size={18} />
                    </div>
                    {attention.length ? (
                      attention.slice(0, 4).map((c) => (
                        <div key={c.id}>
                          {contentRow(c)}
                          <p className="attention-note">
                            {c.releaseDate < today ? "Jadwal terlewat · " : ""}
                            {readiness(c)
                              .filter((x) => !x.done)
                              .map((x) => x.label)
                              .join(", ") || "Periksa status tayang"}
                          </p>
                        </div>
                      ))
                    ) : (
                      <Empty
                        icon={CheckCircle2}
                        title="Semua terkendali"
                        text="Konten mendekati jadwal dengan materi belum lengkap akan muncul di sini."
                      />
                    )}
                  </section>
                  <section className="panel">
                    <div className="section-title">
                      <h2>Rencana tayang</h2>
                      <button
                        className="text-link"
                        onClick={() => {
                          setView("plan");
                          setCalendar(true);
                        }}
                      >
                        Kalender <ArrowUpRight size={15} />
                      </button>
                    </div>
                    {upcoming.length ? (
                      upcoming.slice(0, 4).map(contentRow)
                    ) : (
                      <Empty
                        icon={CalendarDays}
                        title="Panggung berikutnya masih kosong"
                        text="Tentukan jadwal lewat Content Plan. Target ritme: Selasa, Kamis, Sabtu · 19.00 WIB."
                      />
                    )}
                  </section>
                </div>
              </>
            )}
            {view === "ideas" && (
              <>
                <div className="list-toolbar">
                  <div className="search">
                    <Search size={17} />
                    <input
                      aria-label="Cari ide"
                      placeholder="Cari judul atau ID ide…"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                  <span className="text-sm text-stone-500">
                    {data.ideas.length} ide tersimpan
                  </span>
                </div>
                <div className="idea-grid">
                  {data.ideas
                    .filter((i) =>
                      `${i.code} ${i.title}`
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                    )
                    .map((i, n) => (
                      <article
                        className="idea-card"
                        key={i.id}
                        tabIndex={0}
                        aria-label={`Buka ide ${i.title}`}
                        onClick={(e) =>
                          cardClick(e, () =>
                            setModal({ type: "idea", id: i.id }),
                          )
                        }
                        onKeyDown={(e) =>
                          cardKey(e, () => setModal({ type: "idea", id: i.id }))
                        }
                      >
                        <button
                          aria-label={`Buka ${i.title}`}
                          className="idea-cover-button"
                          onClick={() => setModal({ type: "idea", id: i.id })}
                        >
                          <Cover index={n} large />
                        </button>
                        <div className="p-5">
                          <Chip
                            code={i.code}
                            onClick={() => setModal({ type: "idea", id: i.id })}
                          />
                          <button
                            className="block text-left mt-3"
                            onClick={() => setModal({ type: "idea", id: i.id })}
                          >
                            <h2>{i.title}</h2>
                          </button>
                          <p className="text-sm text-stone-500 mt-2 line-clamp-2">
                            {i.angle ||
                              "Angle belum ditulis. Buka untuk mengembangkan ide."}
                          </p>
                          <div className="idea-footer">
                            <span>
                              {
                                data.contents.filter((c) => c.ideaId === i.id)
                                  .length
                              }{" "}
                              konten direncanakan
                            </span>
                            <button
                              aria-label={`Rencanakan ${i.title}`}
                              onClick={() => addPlan(i.id)}
                            >
                              <ArrowUpRight size={18} />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                </div>
                <p className="footnote">
                  Empat topik awal berasal dari pembahasan sebelumnya. Angle,
                  konsep, dan script belum dianggap final.
                </p>
              </>
            )}
            {view === "plan" && (
              <>
                <div className="list-toolbar">
                  <div className="search">
                    <Search size={17} />
                    <input
                      aria-label="Cari konten"
                      placeholder="Cari judul atau ID konten…"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                  <select
                    aria-label="Filter konten"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    {[
                      "Semua",
                      "Minggu ini",
                      "Terlambat",
                      "Belum dijadwalkan",
                    ].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <details className="status-filters">
                    <summary>
                      Status {statuses.length ? `(${statuses.length})` : ""}
                    </summary>
                    <div className="filter-options">
                      {STATUSES.map((status, n) => (
                        <label key={status}>
                          <input
                            type="checkbox"
                            checked={statuses.includes(status)}
                            onChange={(e) =>
                              setStatuses((old) =>
                                e.target.checked
                                  ? [...old, status]
                                  : old.filter((s) => s !== status),
                              )
                            }
                          />
                          <Status value={status} />
                        </label>
                      ))}
                      <button
                        className="text-link"
                        onClick={() => setStatuses([])}
                      >
                        Clear filters
                      </button>
                    </div>
                  </details>
                  <div className="segmented">
                    <button
                      className={!calendar ? "selected" : ""}
                      onClick={() => setCalendar(false)}
                    >
                      List
                    </button>
                    <button
                      className={calendar ? "selected" : ""}
                      onClick={() => setCalendar(true)}
                    >
                      Kalender
                    </button>
                  </div>
                </div>
                {(calendar || filter === "Minggu ini") && (
                  <div className="mb-5">{period}</div>
                )}
                {calendar ? (
                  <div className="calendar-grid">
                    {Array.from({ length: 7 }, (_, n) => {
                      const d = addDays(week, n);
                      return (
                        <section
                          className={`day ${d === today ? "today" : ""}`}
                          key={d}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            moveContent(
                              e.dataTransfer.getData("text/content-id"),
                              d,
                            );
                          }}
                        >
                          <p>
                            {new Date(d + "T12:00:00").toLocaleDateString(
                              "id-ID",
                              { weekday: "short" },
                            )}
                          </p>
                          <strong>{fmt(d)}</strong>
                          {d === today && (
                            <span className="today-chip">Today</span>
                          )}
                          {planned
                            .filter((c) => c.releaseDate === d)
                            .map((c) => (
                              <button
                                key={c.id}
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData(
                                    "text/content-id",
                                    c.id,
                                  );
                                  e.dataTransfer.effectAllowed = "move";
                                  e.dataTransfer.setDragImage(
                                    e.currentTarget,
                                    Math.min(
                                      70,
                                      e.currentTarget.offsetWidth / 2,
                                    ),
                                    35,
                                  );
                                }}
                                className="calendar-item"
                                onClick={() => openContent(c)}
                              >
                                <Cover content={c} index={0} />
                                <span className="id-chip video">{c.code}</span>
                                <b>{c.title}</b>
                                <small>{c.releaseTime} WIB</small>
                                <Status value={c.status} />
                              </button>
                            ))}
                        </section>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {planned.map((c, n) => (
                      <article
                        className="content-row"
                        key={c.id}
                        tabIndex={0}
                        aria-label={`Buka konten ${c.title}`}
                        onClick={(e) => cardClick(e, () => openContent(c))}
                        onKeyDown={(e) => cardKey(e, () => openContent(c))}
                      >
                        <button
                          aria-label={`Buka ${c.title}`}
                          onClick={() => openContent(c)}
                        >
                          <Cover content={c} index={n} />
                        </button>
                        <div className="content-info">
                          <div className="flex gap-2 items-center flex-wrap">
                            <Chip
                              code={c.code}
                              onClick={() => openContent(c)}
                            />
                            <Status value={c.status} />
                            <span className="format-chip">
                              {c.format || "Video"} · TikTok
                            </span>
                          </div>
                          <button
                            className="text-left"
                            onClick={() => openContent(c)}
                          >
                            <h2>{c.title}</h2>
                          </button>
                          <p>
                            {fmt(c.releaseDate)}{" "}
                            {c.releaseDate && `· ${c.releaseTime} WIB`}{" "}
                            <span>
                              · {readiness(c).filter((r) => r.done).length}/5
                              materi siap
                            </span>
                          </p>
                        </div>
                        <div className="content-actions">
                          <button
                            className="btn"
                            onClick={() =>
                              setModal({ type: "script", id: c.id })
                            }
                          >
                            <FileText size={15} />
                            Script
                          </button>
                          <button
                            className="btn"
                            onClick={() =>
                              setModal({ type: "upload", id: c.id })
                            }
                          >
                            <ImageIcon size={15} />
                            Materi upload
                          </button>
                          <button
                            className="icon-btn"
                            aria-label={`Edit ${c.title}`}
                            onClick={() => openContent(c)}
                          >
                            <ArrowUpRight size={20} />
                          </button>
                        </div>
                      </article>
                    ))}
                    {!planned.length && (
                      <div className="panel">
                        <Empty
                          icon={Film}
                          title="Siapkan cerita berikutnya"
                          text="Pilih ide dari Bank Ideas untuk mulai planning. Semua progres di dashboard mengikuti data yang lo isi."
                        />
                        <button
                          className="btn primary mx-auto mt-4"
                          onClick={() => setModal({ type: "newPlan" })}
                        >
                          <Plus size={16} />
                          Rencanakan konten
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
            {undo && (
              <div className="undo-banner">
                Tanggal tayang dipindahkan.
                <button
                  className="btn"
                  onClick={() => {
                    updateContent(undo.id, { releaseDate: undo.date });
                    setUndo(null);
                  }}
                >
                  Undo
                </button>
                <button onClick={() => setUndo(null)}>Dismiss</button>
              </div>
            )}
            <footer className="page-footer">
              <span>ADITYA / CONTENT WORKSPACE</span>
              <span role="status">
                {saveState === "saved"
                  ? "✓ Tersimpan di browser ini"
                  : saveState === "saving"
                    ? "Menyimpan…"
                    : "Gagal menyimpan — export backup sebelum menutup"}
              </span>
            </footer>
            {saveState === "error" && (
              <button className="btn" onClick={exportBackup}>
                Download backup sekarang
              </button>
            )}
          </div>
        </main>
        {modal?.type === "newIdea" && (
          <Modal
            title="Tangkap ide baru"
            subtitle="BANK IDEAS"
            onClose={() => setModal(null)}
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                const i = {
                  id: uuid(),
                  code: nextCode(data.ideas, "IDEA"),
                  title: form.get("title").trim(),
                  angle: form.get("angle").trim(),
                  concept: form.get("concept").trim(),
                  reference: form.get("reference").trim(),
                  createdAt: new Date().toISOString(),
                };
                if (!i.title) return;
                const next = { ...data, ideas: [...data.ideas, i] };
                clearTimeout(timer.current);
                try {
                  await saveWorkspace(next);
                  setData(next);
                  setModal(null);
                  notify("Ide disimpan.");
                } catch {
                  setSaveState("error");
                  notify("Ide belum tersimpan. Coba Save lagi.");
                }
              }}
            >
              <Field label="Ide / judul">
                <input
                  name="title"
                  required
                  autoFocus
                  placeholder="Hal apa yang lagi bikin lo penasaran?"
                />
              </Field>
              <Field label="Angle">
                <textarea
                  name="angle"
                  placeholder="Sudut pandang yang mau dibawa"
                />
              </Field>
              <Field label="Konsep">
                <textarea
                  name="concept"
                  placeholder="Gambaran cara menyampaikan ide"
                />
              </Field>
              <Field label="Referensi">
                <textarea
                  name="reference"
                  placeholder="Link atau catatan sumber (opsional)"
                />
              </Field>
              <button className="btn primary" type="submit">
                <Plus size={16} />
                Simpan ide
              </button>
            </form>
          </Modal>
        )}
        {modal?.type === "idea" && idea && (
          <Modal
            title={idea.title || "Detail ide"}
            subtitle={idea.code}
            onClose={() => setModal(null)}
            wide
          >
            <div className="modal-columns">
              <div>
                {[
                  ["title", "Ide / judul"],
                  ["angle", "Angle"],
                  ["concept", "Konsep"],
                  ["reference", "Referensi"],
                ].map(([k, label]) => (
                  <Field label={label} key={k}>
                    {k === "title" ? (
                      <input
                        value={idea[k]}
                        onChange={(e) =>
                          updateIdea(idea.id, { [k]: e.target.value })
                        }
                      />
                    ) : (
                      <textarea
                        value={idea[k]}
                        onChange={(e) =>
                          updateIdea(idea.id, { [k]: e.target.value })
                        }
                      />
                    )}
                  </Field>
                ))}
              </div>
              <div>
                <section className="summary">
                  <p className="eyebrow">READY FOR YOUR AI AGENT</p>
                  <h3>Rangkuman Ide</h3>
                  <pre>
                    {summarize(idea) || "Isi ide untuk mulai merangkum."}
                  </pre>
                  <button className="btn" onClick={() => copy(summarize(idea))}>
                    <Copy size={15} />
                    Copy rangkuman
                  </button>
                </section>
                <button
                  className="btn primary mt-4 w-full"
                  disabled={!idea.title.trim()}
                  onClick={() => addPlan(idea.id)}
                >
                  Masukkan ke Content Plan <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </Modal>
        )}
        {modal?.type === "newPlan" && (
          <Modal
            title="Pilih ide untuk direncanakan"
            subtitle="CONTENT PLAN"
            onClose={() => setModal(null)}
          >
            <IdeaPicker ideas={data.ideas} onSelect={addPlan} />
          </Modal>
        )}
        {modal?.type === "content" && current && (
          <Modal
            title={current.title}
            subtitle={current.code}
            onClose={() => setModal(null)}
            wide
          >
            <div className="modal-columns">
              <div>
                <Field label="Judul internal">
                  <input
                    value={current.title}
                    onChange={(e) =>
                      updateContent(current.id, { title: e.target.value })
                    }
                  />
                </Field>
                <Field label="Format TikTok">
                  <select
                    value={current.format || "Video"}
                    onChange={(e) =>
                      updateContent(current.id, {
                        format: e.target.value,
                        status: "Direncanakan",
                      })
                    }
                  >
                    <option>Video</option>
                    <option>Carousel</option>
                  </select>
                </Field>
                <Field label="Status produksi">
                  <select
                    value={current.status}
                    onChange={(e) => changeStatus(current, e.target.value)}
                  >
                    {STATUSES.filter((s) =>
                      current.format === "Carousel"
                        ? !["Shooting", "Editing"].includes(s)
                        : !["Desain", "Review"].includes(s),
                    ).map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Rencana tayang (WIB)">
                    <input
                      type="date"
                      value={current.releaseDate}
                      onChange={(e) =>
                        updateContent(current.id, {
                          releaseDate: e.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Jam tayang">
                    <input
                      type="time"
                      value={current.releaseTime}
                      onChange={(e) =>
                        updateContent(current.id, {
                          releaseTime: e.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Selesai produksi aktual">
                    <input
                      type="date"
                      value={current.completedAt}
                      onChange={(e) =>
                        updateContent(current.id, {
                          completedAt: e.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Tayang aktual">
                    <input
                      type="date"
                      value={current.publishedAt}
                      onChange={(e) =>
                        updateContent(current.id, {
                          publishedAt: e.target.value,
                        })
                      }
                    />
                  </Field>
                </div>
                <p className="planning-help">
                  Tanggal aktual otomatis terisi saat Siap Tayang / Published.
                  Sesuaikan bila perlu. Upload tetap manual.
                </p>
                <UrlField
                  label={
                    current.format === "Carousel"
                      ? "Link folder bahan desain"
                      : "Link folder footage"
                  }
                  value={current.footageUrl}
                  onSave={(v) => updateContent(current.id, { footageUrl: v })}
                />
                <UrlField
                  label={
                    current.format === "Carousel"
                      ? "Link folder slide final"
                      : "Link video final"
                  }
                  value={current.finalUrl}
                  onSave={(v) => updateContent(current.id, { finalUrl: v })}
                />
              </div>
              <div>
                <Cover content={current} large />
                <h3 className="mt-5 mb-3">Checklist siap tayang</h3>
                {readiness(current).map((r) => (
                  <div className="check-row" key={r.label}>
                    {r.done ? (
                      <CheckCircle2 size={17} className="text-teal-700" />
                    ) : (
                      <span className="empty-check" />
                    )}
                    {r.label}
                  </div>
                ))}
                <div className="space-y-2 mt-5">
                  <button
                    className="btn w-full"
                    onClick={() => setModal({ type: "script", id: current.id })}
                  >
                    <FileText size={16} />
                    Buka script
                  </button>
                  <button
                    className="btn w-full"
                    onClick={() => setModal({ type: "upload", id: current.id })}
                  >
                    <ImageIcon size={16} />
                    Materi upload
                  </button>
                </div>
                <p className="source-idea-label">Sumber ide</p>
                <Chip
                  code={data.ideas.find((i) => i.id === current.ideaId)?.code}
                  onClick={() => setModal({ type: "idea", id: current.ideaId })}
                />
              </div>
            </div>
          </Modal>
        )}
        {modal?.type === "script" && current && (
          <Modal
            title={`Script · ${current.title}`}
            subtitle={`${current.code} / AUTOSAVE LOKAL`}
            onClose={() => setModal(null)}
            wide
          >
            <Suspense fallback={<p>Membuka editor…</p>}>
              <ScriptEditor
                key={current.id}
                content={current}
                onChange={(p) => updateContent(current.id, p)}
                copy={copy}
                notify={notify}
              />
            </Suspense>
          </Modal>
        )}
        {modal?.type === "upload" && current && (
          <Modal
            title="Materi upload"
            subtitle={`${current.code} / ${current.title}`}
            onClose={() => setModal(null)}
            wide
          >
            {current.format === "Carousel" && (
              <CarouselSlides
                content={current}
                onChange={(p) => updateContent(current.id, p)}
                notify={notify}
              />
            )}
            <div className="modal-columns">
              <div>
                <Cover content={current} large />
                <label className="btn mt-3 cursor-pointer">
                  <Upload size={16} />
                  Pilih thumbnail
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const thumbnail = await makeThumbnail(file);
                        updateContent(current.id, { thumbnail });
                        notify(
                          "Thumbnail disimpan dan digunakan sebagai cover.",
                        );
                      } catch (error) {
                        notify(error.message);
                      }
                    }}
                  />
                </label>
                <p className="text-xs text-stone-500 mt-2">
                  JPG, PNG, WebP · maks. 10 MB. Disimpan sebagai WebP hingga
                  1920 px. Cover menampilkan crop; download mempertahankan rasio
                  gambar.
                </p>
                {current.thumbnail && (
                  <>
                    <a
                      className="btn mt-3"
                      download={`${current.code}-thumbnail.webp`}
                      href={current.thumbnail}
                    >
                      <Download size={15} />
                      Download thumbnail
                    </a>
                    <button
                      className="text-link mt-3"
                      onClick={() =>
                        updateContent(current.id, { thumbnail: "" })
                      }
                    >
                      Hapus thumbnail
                    </button>
                  </>
                )}
              </div>
              <div>
                <Field label="Judul publikasi">
                  <input
                    value={current.uploadTitle}
                    onChange={(e) =>
                      updateContent(current.id, { uploadTitle: e.target.value })
                    }
                  />
                </Field>
                <button
                  className="btn mb-5"
                  disabled={!current.uploadTitle}
                  onClick={() => copy(current.uploadTitle)}
                >
                  <Copy size={15} />
                  Copy judul
                </button>
                <Field label="Caption">
                  <textarea
                    rows={8}
                    value={current.caption}
                    onChange={(e) =>
                      updateContent(current.id, { caption: e.target.value })
                    }
                  />
                </Field>
                <div className="flex gap-2 flex-wrap">
                  <button
                    className="btn"
                    disabled={!current.caption}
                    onClick={() => copy(current.caption)}
                  >
                    <Copy size={15} />
                    Copy caption
                  </button>
                  <button
                    className="btn primary"
                    onClick={() =>
                      copy(
                        [current.uploadTitle, current.caption]
                          .filter(Boolean)
                          .join("\n\n"),
                      )
                    }
                  >
                    Copy semua teks
                  </button>
                </div>
              </div>
            </div>
          </Modal>
        )}
        {modal?.type === "settings" && (
          <Modal
            title="Workspace settings"
            subtitle="PERSONAL STUDIO"
            onClose={() => setModal(null)}
          >
            <Field label="Nama workspace">
              <input
                maxLength={24}
                required
                value={data.workspaceName}
                onChange={(e) =>
                  setData({ ...data, workspaceName: e.target.value })
                }
              />
            </Field>
            <p className="text-xs text-stone-500 mb-5">
              {data.workspaceName.length}/24 karakter
            </p>
            <Field label="Target publikasi per minggu">
              <input
                type="number"
                min="1"
                max="100"
                value={data.weeklyTarget}
                onChange={(e) =>
                  setData({
                    ...data,
                    weeklyTarget: Math.max(
                      1,
                      Math.min(100, Number(e.target.value) || 1),
                    ),
                  })
                }
              />
            </Field>
            <div className="summary">
              <CloudOff size={23} />
              <h3 className="mt-3">Data ada di browser ini</h3>
              <p className="text-sm mt-2 mb-4">
                Belum terhubung ke Supabase. Data tidak berpindah antarperangkat
                dan bisa hilang jika penyimpanan situs dibersihkan. Export
                backup untuk menyimpan salinan.
              </p>
              <button className="btn" onClick={exportBackup}>
                <Download size={16} />
                Export backup JSON
              </button>
              <BackupRestore
                onRestore={(value) => {
                  setData(value);
                  setModal(null);
                  notify("Backup dipulihkan.");
                }}
                notify={notify}
              />
            </div>
          </Modal>
        )}
        {toast && (
          <div className="toast" role="status">
            <Check size={17} />
            {toast}
          </div>
        )}
      </div>
    </ModalContext.Provider>
  );
}
function Empty({ icon: Icon, title, text }) {
  return (
    <div className="empty">
      <Icon size={30} strokeWidth={1.3} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
function BackupRestore({ onRestore, notify }) {
  const [pending, setPending] = useState(null);
  return (
    <div className="mt-4">
      <label className="btn cursor-pointer">
        <Upload size={15} />
        Import backup
        <input
          className="sr-only"
          type="file"
          accept="application/json,.json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              if (f.size > 50 * 1024 * 1024)
                throw Error("Backup maksimal 50 MB.");
              setPending(validateBackup(JSON.parse(await f.text())));
            } catch (error) {
              notify(error.message || "Backup gagal dibaca.");
            }
            e.target.value = "";
          }}
        />
      </label>
      {pending && (
        <div className="mt-3 text-sm">
          <p>
            Ganti data lokal dengan {pending.ideas.length} ide dan{" "}
            {pending.contents.length} konten dari backup? Export data sekarang
            dahulu jika masih diperlukan.
          </p>
          <div className="flex gap-2 mt-3">
            <button className="btn" onClick={() => setPending(null)}>
              Batal
            </button>
            <button className="btn primary" onClick={() => onRestore(pending)}>
              Ganti dan pulihkan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
function IdeaPicker({ ideas, onSelect }) {
  const [q, setQ] = useState("");
  return (
    <>
      <div className="search mb-4">
        <Search size={16} />
        <input
          autoFocus
          placeholder="Cari judul atau IDEA-…"
          aria-label="Cari sumber ide"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        {ideas
          .filter(
            (i) =>
              `${i.code} ${i.title}`.toLowerCase().includes(q.toLowerCase()) &&
              i.title.trim(),
          )
          .map((i) => (
            <button
              className="picker-row"
              key={i.id}
              onClick={() => onSelect(i.id)}
            >
              <span className="id-chip idea">{i.code}</span>
              <strong>{i.title}</strong>
              <ArrowRight size={16} />
            </button>
          ))}
      </div>
    </>
  );
}
function UrlField({ label, value, onSave }) {
  const [draft, setDraft] = useState(value),
    [error, setError] = useState("");
  return (
    <Field label={label}>
      <div className="flex gap-2">
        <input
          type="url"
          value={draft}
          placeholder="https://drive.google.com/…"
          onChange={(e) => {
            setDraft(e.target.value);
            setError("");
          }}
          onBlur={() => {
            const url = safeUrl(draft);
            if (url === null)
              setError("Masukkan link http atau https yang valid.");
            else onSave(url);
          }}
        />
        {value && (
          <a
            className="icon-btn"
            href={value}
            target="_blank"
            rel="noreferrer"
            aria-label={`Buka ${label}`}
          >
            <FolderOpen size={18} />
          </a>
        )}
      </div>
      {error && <small className="text-red-700">{error}</small>}
    </Field>
  );
}
