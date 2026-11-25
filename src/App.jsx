import StatusFilter from "./components/StatusFilter.jsx";
import { createPortal } from "react-dom";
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
  Cloud,
  Link2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Clapperboard,
  Target,
  Flag,
  Building2,
  Utensils,
  Upload,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import Modal, { ModalContext } from "./components/Modal.jsx";
import WeekPicker from "./components/WeekPicker.jsx";
import DateInput from "./components/DateInput.jsx";
import Dropdown from "./components/Dropdown.jsx";
import { startCardPointerDrag } from "./lib/dragPreview.js";
import CarouselSlides from "./components/CarouselSlides.jsx";
const ScriptEditor = lazy(() => import("./components/ScriptEditor.jsx"));
import {
  STATUSES,
  STATUS_COLORS,
  uuid,
  nextCode,
  sortContents,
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
import { createDemoWorkspace } from "./lib/demoWorkspace.js";
import { cloudConfigured } from "./lib/supabase.js";
import { mergeWorkspace, sameWorkspace } from "./lib/mergeWorkspace.js";
import { THEME_KEY, readThemePreference, resolvedTheme } from "./lib/theme.js";

const fmt = (d) =>
  d
    ? new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      })
    : "Unscheduled";
const fmtTimestamp = (value) => {
  if (!value || Number.isNaN(Date.parse(value))) return "Not recorded";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value)) + " WIB";
};
function RecordMeta({ createdAt, updatedAt }) {
  return (
    <div className="record-meta">
      <span><strong>Created</strong> {fmtTimestamp(createdAt)}</span>
      <span><strong>Last edited</strong> {fmtTimestamp(updatedAt)}</span>
    </div>
  );
}
const icons = [Utensils, Clapperboard, Flag, Building2];
function Field({ label, children, as: Wrapper = "label" }) {
  return (
    <Wrapper className="field">
      <span>{label}</span>
      {children}
    </Wrapper>
  );
}
function WeeklyTargetInput({ value, onChange }) {
  const [draft, setDraft] = useState(String(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setDraft(String(value));
  }, [value, focused]);
  return (
    <input
      type="number"
      inputMode="numeric"
      min="1"
      max="100"
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={(event) => {
        const raw = event.target.value;
        setDraft(raw);
        const number = Number(raw);
        if (raw !== "" && Number.isInteger(number) && number >= 1 && number <= 100)
          onChange(number);
      }}
      onBlur={() => {
        const number = Number(draft);
        const next = draft === "" || !Number.isFinite(number)
          ? value
          : Math.max(1, Math.min(100, Math.round(number)));
        setDraft(String(next));
        setFocused(false);
        if (next !== value) onChange(next);
      }}
    />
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
function PlanViewSwitch({ calendar, onChange, className = "" }) {
  return (
    <div className={`segmented ${className}`} role="group" aria-label="Content plan view">
      <button type="button" className={!calendar ? "selected" : ""} aria-pressed={!calendar} onClick={() => onChange(false)}>List</button>
      <button type="button" className={calendar ? "selected" : ""} aria-pressed={calendar} onClick={() => onChange(true)}>Calendar</button>
    </div>
  );
}
function Pagination({ page, total, pageSize, onChange, label }) {
  const pageCount = Math.ceil(total / pageSize);
  const [draft, setDraft] = useState(String(page));
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setDraft(String(page));
  }, [page, editing]);
  if (pageCount <= 1) return null;
  const goToDraft = (raw) => {
    const parsed = Number(raw);
    if (raw.trim() && Number.isInteger(parsed)) {
      onChange(Math.max(1, Math.min(pageCount, parsed)));
    } else {
      setDraft(String(page));
    }
    setEditing(false);
  };
  return (
    <nav className="pagination" aria-label={`${label} pages`}>
      <span className="pagination-range">
        Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)}
        {` of ${total} ${label}`}
      </span>
      <div className="pagination-controls">
        <button
          type="button"
          className="pagination-step"
          aria-label="Previous page"
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft size={16} /> <span>Previous</span>
        </button>
        <label className="pagination-jump">
          <span>Page</span>
          <input
            aria-label={`Go to ${label} page`}
            type="number"
            inputMode="numeric"
            min="1"
            max={pageCount}
            value={draft}
            onFocus={() => setEditing(true)}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={(event) => goToDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
              if (event.key === "Escape") {
                event.currentTarget.value = String(page);
                setDraft(String(page));
                event.currentTarget.blur();
              }
            }}
          />
          <span>of {pageCount}</span>
        </label>
        <button
          type="button"
          className="pagination-step"
          aria-label="Next page"
          disabled={page === pageCount}
          onClick={() => onChange(page + 1)}
        >
          <span>Next</span> <ChevronRight size={16} />
        </button>
      </div>
    </nav>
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
function CalendarCardBody({ content, coverIndex }) {
  return (
    <>
      <Cover content={content} index={coverIndex} />
      <span className="id-chip video">{content.code}</span>
      <b>{content.title}</b>
      <small>{content.releaseTime} WIB</small>
      <Status value={content.status} />
    </>
  );
}

export default function App({ accessToken = "", demo = false }) {
  const cloudSync = cloudConfigured && !demo;
  const [data, setData] = useState(null),
    [themePreference, setThemePreference] = useState(readThemePreference),
    [view, setView] = useState("dashboard"),
    [modal, setModal] = useState(null),
    [query, setQuery] = useState(""),
    [ideaUsage, setIdeaUsage] = useState("all"),
    [ideaPage, setIdeaPage] = useState(1),
    [planPage, setPlanPage] = useState(1),
    [filter, setFilter] = useState("All"),
    [sortBy, setSortBy] = useState("id-asc"),
    [statuses, setStatuses] = useState([]),
    [selected, setSelected] = useState([]),
    [week, setWeek] = useState(mondayOf()),
    [calendar, setCalendar] = useState(false),
    [saveState, setSaveState] = useState("loading"),
    [toast, setToast] = useState(""),
    [loadError, setLoadError] = useState(""),
    [saveError, setSaveError] = useState("");
  const timer = useRef(),
    generation = useRef(0),
    skipInitialSave = useRef(false),
    toastTimer = useRef(),
    dragCleanup = useRef(null),
    suppressCalendarClick = useRef(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const theme = resolvedTheme(themePreference, media.matches);
      document.documentElement.dataset.theme = theme;
      document.querySelector('meta[name="theme-color"]')?.setAttribute(
        "content", theme === "dark" ? "#15151d" : "#f9f7ef",
      );
    };
    try { window.localStorage.setItem(THEME_KEY, themePreference); } catch { /* Storage is optional. */ }
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [themePreference]);
  useEffect(() => {
    const name = data?.workspaceName?.trim();
    document.title = name
      ? `${demo ? "Demo · " : ""}${name} — Content Workspace`
      : "Content Workspace";
    return () => { document.title = "Content Workspace"; };
  }, [data?.workspaceName, demo]);
  useEffect(() => setSelected([]), [view]);
  useEffect(() => () => dragCleanup.current?.(), []);
  const notify = (message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 500);
  };
  function reflectSaved(submitted, saved) {
    if (sameWorkspace(submitted, saved)) return;
    setData((latest) => {
      const combined = mergeWorkspace(submitted, latest, saved);
      return sameWorkspace(latest, combined) ? latest : combined;
    });
  }
  useEffect(() => {
    let alive = true;
    loadWorkspace(accessToken, { demo })
      .then((saved) => {
        if (alive) {
          skipInitialSave.current = Boolean(saved);
          setData(saved || (demo ? createDemoWorkspace() : seed()));
        }
      })
      .catch((error) => setLoadError(error.message || "Could not open the workspace."));
    return () => {
      alive = false;
      clearTimeout(toastTimer.current);
    };
  }, [accessToken, demo]);
  useEffect(() => {
    if (!data) return;
    if (skipInitialSave.current) {
      skipInitialSave.current = false;
      setSaveState("saved");
      return;
    }
    if (!data.workspaceName.trim() || !data.profileName.trim()) {
      setSaveState("error");
      return;
    }
    setSaveState("saving");
    const n = ++generation.current;
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () =>
        saveWorkspace(data, accessToken, { demo })
          .then((saved) => {
            reflectSaved(data, saved);
            if (n === generation.current) {
              setSaveState("saved");
              setSaveError("");
            }
          })
          .catch((error) => {
            if (n === generation.current) {
              setSaveState("error");
              setSaveError(error.message);
            }
          }),
      350,
    );
    return () => clearTimeout(timer.current);
  }, [data, accessToken, demo]);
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
      ideas: old.ideas.map((i) =>
        i.id === id ? { ...i, ...patch, updatedAt: new Date().toISOString() } : i,
      ),
    }));
  }
  function toggleSelected(id) {
    setSelected((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
    );
  }
  function requestDelete(kind, ids) {
    setModal({ type: "delete", kind, ids });
  }
  async function deleteSelected() {
    clearTimeout(timer.current);
    ++generation.current;
    const ids = modal.ids;
    const next =
      modal.kind === "idea"
        ? {
            ...data,
            ideas: data.ideas.filter((i) => !ids.includes(i.id)),
            contents: data.contents.filter((c) => !ids.includes(c.ideaId)),
          }
        : {
            ...data,
            contents: data.contents.filter((c) => !ids.includes(c.id)),
          };
    try {
      setSaveState("saving");
      const saved = await saveWorkspace(next, accessToken, { demo });
      skipInitialSave.current = true;
      setData(saved);
      setSaveState("saved");
      setSaveError("");
      setSelected([]);
      setModal(null);
      notify(
        `${ids.length} ${modal.kind === "idea" ? "ideas" : "posts"} deleted.`,
      );
    } catch (error) {
      setSaveState("error");
      setSaveError(error.message);
      notify("Delete failed. Check the error in this dialog.");
    }
  }
  async function resetDemo() {
    if (!demo) return;
    clearTimeout(timer.current);
    ++generation.current;
    try {
      setSaveState("saving");
      const fresh = await saveWorkspace(createDemoWorkspace(), "", { demo: true });
      skipInitialSave.current = true;
      setData(fresh);
      setView("dashboard");
      setQuery("");
      setSelected([]);
      setSaveState("saved");
      setSaveError("");
      setLoadError("");
      setModal(null);
      notify("Demo restored.");
    } catch (error) {
      setSaveState("error");
      setSaveError(error.message || "Could not reset the demo.");
      if (loadError) setLoadError(error.message || "Could not reset the demo.");
    }
  }
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      notify("Copied to clipboard.");
    } catch {
      notify("Clipboard access is blocked. Select the text and copy manually.");
    }
  }
  function addPlan(ideaId) {
    const idea = data.ideas.find((i) => i.id === ideaId);
    if (!idea) return;
    const c = newContent(idea, data.contents);
    setData((old) => ({ ...old, contents: [...old.contents, c] }));
    setModal({ type: "content", id: c.id });
    notify(`${c.code} added to Content Plan.`);
  }
  function changeStatus(c, status) {
    const patch = { status };
    if (["Ready", "Published"].includes(status) && !c.completedAt)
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
    a.download = `${demo ? "demo" : "aditya"}-workspace-${dateKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (loadError)
    return (
      <main className="connect-page">
        <div className="connect-card">
          <h1>Could not open workspace</h1>
          <p>{loadError}</p>
          {demo ? (
            <button className="btn" onClick={resetDemo}>Reset demo</button>
          ) : accessToken ? (
            <button className="btn" onClick={() => {
              window.localStorage.removeItem("aditya-private-workspace-token");
              window.location.assign("/");
            }}>Use another private link</button>
          ) : null}
        </div>
      </main>
    );
  if (!data) return <main className="p-12">Opening workspace…</main>;
  const current = data.contents.find((c) => c.id === modal?.id),
    idea = data.ideas.find((i) => i.id === modal?.id),
    stats = metrics(data, week),
    today = dateKey();
  const coverIndexFor = (ideaId) =>
    Math.max(
      0,
      data.ideas.findIndex((entry) => entry.id === ideaId),
    );
  const ideaPostCounts = new Map();
  for (const content of data.contents) {
    ideaPostCounts.set(
      content.ideaId,
      (ideaPostCounts.get(content.ideaId) || 0) + 1,
    );
  }
  const visibleIdeas = data.ideas.filter((entry) => {
    const count = ideaPostCounts.get(entry.id) || 0;
    return (
      `${entry.code} ${entry.title}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (ideaUsage === "all" ||
        (ideaUsage === "unused" ? count === 0 : count > 0))
    );
  });
  const ideaPageCount = Math.max(1, Math.ceil(visibleIdeas.length / 12));
  const currentIdeaPage = Math.min(ideaPage, ideaPageCount);
  const pageIdeas = visibleIdeas.slice(
    (currentIdeaPage - 1) * 12,
    currentIdeaPage * 12,
  );
  const planned = sortContents(
    data.contents.filter(
      (c) =>
        (!statuses.length || statuses.includes(c.status)) &&
        `${c.code} ${c.title}`.toLowerCase().includes(query.toLowerCase()) &&
        (filter === "All" ||
          (filter === "Unscheduled"
            ? !c.releaseDate
            : filter === "Overdue"
              ? c.releaseDate &&
                c.releaseDate < today &&
                c.status !== "Published"
              : filter === "This week"
                ? inWeek(c.releaseDate, week)
                : c.status === filter)),
    ),
    sortBy,
  );
  const planPageCount = Math.max(1, Math.ceil(planned.length / 15));
  const currentPlanPage = Math.min(planPage, planPageCount);
  const pagePosts = planned.slice(
    (currentPlanPage - 1) * 15,
    currentPlanPage * 15,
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
    if (!data.profileName.trim()) {
      notify("Profile name cannot be empty.");
      return false;
    }
    if (!data.workspaceName.trim()) {
      notify("Workspace name cannot be empty.");
      return false;
    }
    clearTimeout(timer.current);
    ++generation.current;
    try {
      const saved = await saveWorkspace(data, accessToken, { demo });
      reflectSaved(data, saved);
      setSaveState("saved");
      setSaveError("");
      notify("Changes saved.");
      return true;
    } catch (error) {
      setSaveState("error");
      setSaveError(error.message);
      notify("Save failed. This dialog will stay open.");
      return false;
    }
  }
  function moveContent(id, day) {
    const c = data.contents.find((c) => c.id === id);
    if (!c) return;
    updateContent(id, { releaseDate: day });
    notify("Scheduled date updated.");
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
        cloud: cloudSync,
        error: saveError,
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
          <nav>
            {[
              ["dashboard", LayoutDashboard, "Dashboard"],
              ["ideas", Lightbulb, "Idea Bank"],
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
            <p>One space, from inspiration to publication.</p>
            <button onClick={() => setModal({ type: "newIdea" })}>
              Capture idea <ArrowUpRight size={17} />
            </button>
          </div>
          <button
            className="profile"
            aria-label="Open profile and workspace settings"
            onClick={() => setModal({ type: "settings" })}
          >
            <span
              className={`avatar portrait portrait-${data.avatar ?? 0}`}
              style={{
                "--avatar-bg": data.avatarBg || "#efd7af",
                backgroundColor: data.avatarBg || "#efd7af",
              }}
              aria-hidden="true"
            />
            <span className="profile-name">{data.profileName}</span>
          </button>
        </aside>
        <main className="main">
          <div className="page">
            {demo && (
              <div className="demo-banner" role="note">
                <div className="demo-banner-copy">
                  <Sparkles size={18} aria-hidden="true" />
                  <span>
                    <strong>Demo mode</strong> · Sample data saved only in this browser.
                  </span>
                </div>
                <div className="demo-banner-actions">
                  <button type="button" onClick={() => setModal({ type: "resetDemo" })}>
                    Reset demo
                  </button>
                  <a href="/">Private workspace <ArrowUpRight size={15} /></a>
                </div>
              </div>
            )}
            <div className={`page-heading ${view === "plan" ? "plan-heading" : ""}`}>
              <div>
                <h1>
                  {view === "dashboard"
                    ? "Content Overview"
                    : view === "ideas"
                      ? "Idea Bank"
                      : "Content Plan"}
                </h1>
                <p className="subheading">
                  {view === "dashboard"
                    ? "Track progress, set priorities, and plan your next release."
                    : view === "ideas"
                      ? "Capture ideas now. Develop them when inspiration strikes."
                      : "Turn ideas into content ready to publish."}
                </p>
              </div>
              <button
                className="btn primary"
                onClick={() =>
                  setModal({ type: view === "plan" ? "newPlan" : "newIdea" })
                }
              >
                <Plus size={17} />
                {view === "plan" ? "Plan content" : "Add idea"}
              </button>
              {view === "plan" && <PlanViewSwitch calendar={calendar} onChange={(value) => { setCalendar(value); setSelected([]); }} className="mobile-plan-switch" />}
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
                      posts published.
                    </h2>
                    <p>
                      {stats.ready
                        ? `${stats.ready} posts ready for your next release.`
                        : "Start with one idea. Build your creative rhythm."}
                    </p>
                    {period}
                    <button
                      className="text-link"
                      onClick={() => setView("plan")}
                    >
                      Open content plan <ArrowRight size={16} />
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
                    ["Unplanned ideas", stats.idle, Lightbulb, "ideas"],
                    ["In production", stats.active, Film, "plan"],
                    ["Ready to publish", stats.ready, CheckCircle2, "ready"],
                    [
                      "Completed this week",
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
                        setFilter("All");
                        setStatuses(dest === "ready" ? ["Ready"] : []);
                      }}
                    >
                      <div>
                        <span>{label}</span>
                        <Icon size={18} />
                      </div>
                      <strong>{value.toString().padStart(2, "0")}</strong>
                      <small>
                        {n === 3
                          ? "By actual production completion date"
                          : "View details"}{" "}
                        <ArrowUpRight size={13} />
                      </small>
                    </button>
                  ))}
                </div>
                <div className="dashboard-grid">
                  <section className="panel">
                    <div className="section-title">
                      <h2>Production rhythm</h2>
                      <span className="text-xs text-stone-500">4 weeks</span>
                    </div>
                    <div className="legend">
                      <span>
                        <i className="purple-bg" />
                        Production completed
                      </span>
                      <span>
                        <i className="yellow-bg" />
                        Published
                      </span>
                    </div>
                    <p className="chart-help">
                      Bars use actual dates for posts currently Ready or
                      Published. Earlier stages appear in Production pipeline.
                    </p>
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
                    <p className="pipeline-help">
                      Share of all {data.contents.length} posts by current
                      status. A full bar means 100% of posts are in that status.
                    </p>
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
                              setFilter("All");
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
                            <b>
                              {count}
                              <small>
                                {Math.round(
                                  data.contents.length
                                    ? (count / data.contents.length) * 100
                                    : 0,
                                )}
                                %
                              </small>
                            </b>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                  <section className="panel">
                    <div className="section-title">
                      <h2>Needs attention</h2>
                      <AlertCircle size={18} />
                    </div>
                    {attention.length ? (
                      attention.slice(0, 4).map((c) => (
                        <div className="attention-card" key={c.id}>
                          {contentRow(c)}
                          <p className="attention-note">
                            {c.releaseDate < today ? "Overdue · " : ""}
                            {readiness(c)
                              .filter((x) => !x.done)
                              .map((x) => x.label)
                              .join(", ") || "Check publication status"}
                          </p>
                        </div>
                      ))
                    ) : (
                      <Empty
                        icon={CheckCircle2}
                        title="Everything is on track"
                        text="Upcoming posts with missing materials will appear here."
                      />
                    )}
                  </section>
                  <section className="panel">
                    <div className="section-title">
                      <h2>Upcoming releases</h2>
                      <button
                        className="text-link"
                        onClick={() => {
                          setView("plan");
                          setCalendar(true);
                        }}
                      >
                        Calendar <ArrowUpRight size={15} />
                      </button>
                    </div>
                    {upcoming.length ? (
                      upcoming.slice(0, 4).map(contentRow)
                    ) : (
                      <Empty
                        icon={CalendarDays}
                        title="Your next release starts here"
                        text="Schedule posts in Content Plan. Suggested cadence: Tue, Thu, Sat · 19:00 WIB."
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
                      aria-label="Search ideas"
                      placeholder="Search idea title or ID…"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setIdeaPage(1);
                        setSelected([]);
                      }}
                    />
                  </div>
                  <Dropdown
                    label="Filter ideas by usage"
                    className="idea-usage-filter"
                    value={ideaUsage}
                    options={[
                      { value: "all", label: "All ideas" },
                      { value: "unused", label: "Unused · 0 posts" },
                      { value: "used", label: "Used ideas" },
                    ]}
                    onChange={(value) => {
                      setIdeaUsage(value);
                      setIdeaPage(1);
                      setSelected([]);
                    }}
                  />
                  <span className="idea-results text-sm text-stone-500">
                    {ideaUsage === "all" && !query
                      ? `${data.ideas.length} saved ideas`
                      : `${visibleIdeas.length} of ${data.ideas.length} ideas`}
                  </span>
                </div>
                <SelectionBar
                  selected={selected}
                  ids={pageIdeas.map((i) => i.id)}
                  onSelect={setSelected}
                  onDelete={() => requestDelete("idea", selected)}
                  label="ideas"
                  pageOnly={visibleIdeas.length > 12}
                />
                <div className="idea-grid">
                  {pageIdeas.map((i) => (
                      <article
                        className="idea-card"
                        key={i.id}
                        tabIndex={0}
                        aria-label={`Open idea ${i.title}`}
                        onClick={(e) =>
                          cardClick(e, () =>
                            setModal({ type: "idea", id: i.id }),
                          )
                        }
                        onKeyDown={(e) =>
                          cardKey(e, () => setModal({ type: "idea", id: i.id }))
                        }
                      >
                        <label
                          className="select-card"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Select idea ${i.code}`}
                            checked={selected.includes(i.id)}
                            onChange={() => toggleSelected(i.id)}
                          />
                        </label>
                        <button
                          aria-label={`Open ${i.title}`}
                          className="idea-cover-button"
                          onClick={() => setModal({ type: "idea", id: i.id })}
                        >
                          <Cover
                            index={data.ideas.findIndex(
                              (idea) => idea.id === i.id,
                            )}
                            large
                          />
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
                              "No angle yet. Open this idea to develop your approach."}
                          </p>
                          <div className="idea-footer">
                            <span
                              className={`idea-post-count ${(ideaPostCounts.get(i.id) || 0) > 0 ? "has-posts" : "unused"}`}
                            >
                              <Clapperboard
                                size={14}
                                strokeWidth={1.8}
                                aria-hidden="true"
                              />
                              <strong>{ideaPostCounts.get(i.id) || 0}</strong>
                              <span>
                                {(ideaPostCounts.get(i.id) || 0) === 1
                                  ? "planned post"
                                  : "planned posts"}
                              </span>
                            </span>
                            <button
                              aria-label={`Plan ${i.title}`}
                              onClick={() => addPlan(i.id)}
                            >
                              <ArrowUpRight size={18} />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                </div>
                {!visibleIdeas.length && (
                  <Empty
                    icon={Lightbulb}
                    title={
                      ideaUsage === "unused" ? "No unused ideas" : "No ideas found"
                    }
                    text={
                      ideaUsage === "unused"
                        ? "Every idea here already has a content plan. Try another filter or search."
                        : "Try another search or usage filter."
                    }
                  />
                )}
                <Pagination
                  page={currentIdeaPage}
                  total={visibleIdeas.length}
                  pageSize={12}
                  label="ideas"
                  onChange={(page) => {
                    setIdeaPage(page);
                    setSelected([]);
                  }}
                />
              </>
            )}
            {view === "plan" && (
              <>
                <div className="list-toolbar">
                  <div className="search">
                    <Search size={17} />
                    <input
                      aria-label="Search content"
                      placeholder="Search content title or ID…"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setPlanPage(1);
                        setSelected([]);
                      }}
                    />
                  </div>
                  <Dropdown
                    label="Schedule filter"
                    value={filter}
                    onChange={(value) => {
                      setFilter(value);
                      setPlanPage(1);
                      setSelected([]);
                    }}
                    options={["All", "This week", "Overdue", "Unscheduled"].map(
                      (s) => ({ value: s, label: s }),
                    )}
                  />
                  <StatusFilter>
                    <summary>
                      Status {statuses.length ? `(${statuses.length})` : ""}
                    </summary>
                    <div className="filter-options">
                      <div className="filter-options-head">
                        <span>Statuses</span>
                        <button
                          type="button"
                          onClick={() => {
                            setPlanPage(1);
                            setSelected([]);
                            setStatuses(
                              statuses.length === STATUSES.length
                                ? []
                                : [...STATUSES],
                            );
                          }}
                        >
                          {statuses.length === STATUSES.length
                            ? "Unselect all"
                            : "Select all"}
                        </button>
                      </div>
                      {STATUSES.map((status, n) => (
                        <label key={status}>
                          <input
                            type="checkbox"
                            checked={statuses.includes(status)}
                            onChange={(e) => {
                              setPlanPage(1);
                              setSelected([]);
                              setStatuses((old) =>
                                e.target.checked
                                  ? [...old, status]
                                  : old.filter((s) => s !== status),
                              );
                            }}
                          />
                          <Status value={status} />
                        </label>
                      ))}
                    </div>
                  </StatusFilter>
                  {!calendar && (
                    <Dropdown
                      label="Sort content"
                      className="sort-menu"
                      value={sortBy}
                      onChange={(value) => {
                        setSortBy(value);
                        setPlanPage(1);
                        setSelected([]);
                      }}
                      options={[
                        { value: "id-asc", label: "ID · Oldest" },
                        { value: "id-desc", label: "ID · Newest" },
                        { value: "date-asc", label: "Release · Earliest" },
                        { value: "date-desc", label: "Release · Latest" },
                        { value: "updated-desc", label: "Recently updated" },
                      ]}
                    />
                  )}
                  <PlanViewSwitch calendar={calendar} onChange={(value) => { setCalendar(value); setSelected([]); }} className="desktop-plan-switch" />
                </div>
                <SelectionBar
                  selected={selected}
                  ids={(calendar ? data.contents : pagePosts).map((c) => c.id)}
                  onSelect={setSelected}
                  onDelete={() => requestDelete("content", selected)}
                  label="posts"
                  pageOnly={!calendar && planned.length > 15}
                />
                {(calendar || filter === "This week") && (
                  <div className="mb-5"><WeekPicker value={week} onChange={(value) => { setWeek(value); setPlanPage(1); setSelected([]); }} navigation={calendar} /></div>
                )}
                {calendar ? (
                  <div className="calendar-grid">
                    {Array.from({ length: 7 }, (_, n) => {
                      const d = addDays(week, n);
                      return (
                        <section
                          className={`day ${d === today ? "today" : ""}`}
                          key={d}
                          data-date={d}
                        >
                          <div className="day-heading">
                            <div>
                              <p>
                                {new Date(d + "T12:00:00").toLocaleDateString(
                                  "en-GB",
                                  { weekday: "short" },
                                )}
                              </p>
                              <strong>{fmt(d)}</strong>
                            </div>
                            {d === today && (
                              <span className="today-chip">Today</span>
                            )}
                          </div>
                          {planned
                            .filter((c) => c.releaseDate === d)
                            .map((c) => (
                              <button
                                key={c.id}
                                onPointerDown={(e) => {
                                  dragCleanup.current?.();
                                  dragCleanup.current = startCardPointerDrag(
                                    e.currentTarget,
                                    e,
                                    {
                                      onDrop: (day) => {
                                        suppressCalendarClick.current = true;
                                        window.setTimeout(() => {
                                          suppressCalendarClick.current = false;
                                        }, 120);
                                        if (day && day !== c.releaseDate)
                                          moveContent(c.id, day);
                                      },
                                      onEnd: () => {
                                        dragCleanup.current = null;
                                      },
                                    },
                                  );
                                }}
                                className="calendar-item"
                                onClick={(e) => {
                                  if (suppressCalendarClick.current) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    suppressCalendarClick.current = false;
                                    return;
                                  }
                                  openContent(c);
                                }}
                              >
                                <CalendarCardBody
                                  content={c}
                                  coverIndex={data.ideas.findIndex(
                                    (idea) => idea.id === c.ideaId,
                                  )}
                                />
                              </button>
                            ))}
                        </section>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pagePosts.map((c) => (
                      <article
                        className="content-row"
                        key={c.id}
                        tabIndex={0}
                        aria-label={`Open content ${c.title}`}
                        onClick={(e) => cardClick(e, () => openContent(c))}
                        onKeyDown={(e) => cardKey(e, () => openContent(c))}
                      >
                        <label
                          className="select-row"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Select content ${c.code}`}
                            checked={selected.includes(c.id)}
                            onChange={() => toggleSelected(c.id)}
                          />
                        </label>
                        <button
                          className="content-cover-trigger"
                          aria-label={`Open ${c.title}`}
                          onClick={() => openContent(c)}
                        >
                          <Cover
                            content={c}
                            index={data.ideas.findIndex(
                              (idea) => idea.id === c.ideaId,
                            )}
                          />
                        </button>
                        <div className="content-info">
                          <div className="flex gap-2 items-center flex-wrap">
                            <Chip
                              code={c.code}
                              onClick={() => openContent(c)}
                            />
                            <span className="format-chip">
                              {c.format || "Video"} · TikTok
                            </span>
                            <span className="status-inline">
                              <span className="divider">|</span>
                              <Status value={c.status} />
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
                              materials ready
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
                            Upload materials
                          </button>
                        </div>
                      </article>
                    ))}
                    {!planned.length && (
                      <div className="panel">
                        <Empty
                          icon={Film}
                          title="Plan your next story"
                          text="Choose an idea from Idea Bank to start planning. Dashboard metrics reflect your saved records."
                        />
                      </div>
                    )}
                  </div>
                )}
                {!calendar && (
                  <Pagination
                    page={currentPlanPage}
                    total={planned.length}
                    pageSize={15}
                    label="posts"
                    onChange={(page) => {
                      setPlanPage(page);
                      setSelected([]);
                    }}
                  />
                )}
              </>
            )}
            <footer className="page-footer">
              <span>{data.workspaceName.toUpperCase()} / CONTENT WORKSPACE</span>
              <span role="status">
                {saveState === "saved"
                  ? demo
                    ? "✓ Demo saved in this browser"
                    : cloudSync
                      ? "✓ Synced to cloud"
                      : "✓ Saved in this browser"
                  : saveState === "saving"
                    ? "Saving…"
                    : saveError || "Save failed — export a backup before closing"}
              </span>
            </footer>
            {saveState === "error" && (
              <button className="btn" onClick={exportBackup}>
                Download backup now
              </button>
            )}
          </div>
        </main>
        {modal?.type === "newIdea" && (
          <Modal
            title="Capture a new idea"
            subtitle="IDEA BANK"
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
                  updatedAt: new Date().toISOString(),
                };
                if (!i.title) return;
                const next = { ...data, ideas: [...data.ideas, i] };
                clearTimeout(timer.current);
                try {
                  const saved = await saveWorkspace(next, accessToken, { demo });
                  skipInitialSave.current = true;
                  setData(saved);
                  setSaveState("saved");
                  setSaveError("");
                  setModal(null);
                  notify("Idea saved.");
                } catch {
                  setSaveState("error");
                  notify("Idea could not be saved. Please try again.");
                }
              }}
            >
              <Field label="Idea / title">
                <input
                  name="title"
                  required
                  autoFocus
                  placeholder="What has caught your attention?"
                />
              </Field>
              <Field label="Angle">
                <textarea
                  name="angle"
                  placeholder="Your perspective on this topic"
                />
              </Field>
              <Field label="Concept">
                <textarea
                  name="concept"
                  placeholder="How you would present this idea"
                />
              </Field>
              <Field label="References">
                <textarea
                  name="reference"
                  placeholder="Source links or notes (optional)"
                />
              </Field>
            </form>
          </Modal>
        )}
        {modal?.type === "idea" && idea && (
          <Modal
            title={idea.title || "Idea details"}
            subtitle={idea.code}
            onClose={() => setModal(null)}
            wide
          >
            <div className="modal-columns">
              <div>
                {[
                  ["title", "Idea / title"],
                  ["angle", "Angle"],
                  ["concept", "Concept"],
                  ["reference", "References"],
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
                  <h3>Idea Summary</h3>
                  <pre>
                    {summarize(idea) || "Add an idea to generate a summary."}
                  </pre>
                  <button className="btn" onClick={() => copy(summarize(idea))}>
                    <Copy size={15} />
                    Copy summary
                  </button>
                </section>
                <button
                  className="btn primary mt-4 w-full"
                  disabled={!idea.title.trim()}
                  onClick={() => addPlan(idea.id)}
                >
                  Add to Content Plan <ArrowRight size={16} />
                </button>
                <button
                  className="btn danger mt-3 w-full"
                  onClick={() => requestDelete("idea", [idea.id])}
                >
                  Delete idea
                </button>
              </div>
            </div>
            <RecordMeta createdAt={idea.createdAt} updatedAt={idea.updatedAt} />
          </Modal>
        )}
        {modal?.type === "newPlan" && (
          <Modal
            title="Choose an idea to plan"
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
                <Field label="Internal title">
                  <input
                    value={current.title}
                    onChange={(e) =>
                      updateContent(current.id, { title: e.target.value })
                    }
                  />
                </Field>
                <Field label="TikTok format" as="div">
                  <Dropdown
                    label="TikTok format"
                    value={current.format || "Video"}
                    onChange={(value) =>
                      updateContent(current.id, {
                        format: value,
                        status: "Planned",
                      })
                    }
                    options={["Video", "Carousel"].map((value) => ({
                      value,
                      label: value,
                    }))}
                  />
                </Field>
                <Field label="Production status" as="div">
                  <Dropdown
                    label="Production status"
                    value={current.status}
                    onChange={(value) => changeStatus(current, value)}
                    options={STATUSES.filter((s) =>
                      current.format === "Carousel"
                        ? !["Shooting", "Editing"].includes(s)
                        : true,
                    ).map((value) => ({ value, label: value }))}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Scheduled date (WIB)">
                    <DateInput
                      value={current.releaseDate}
                      onChange={(value) =>
                        updateContent(current.id, {
                          releaseDate: value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Scheduled time">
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
                  <Field label="Actual completion date">
                    <DateInput
                      value={current.completedAt}
                      onChange={(value) =>
                        updateContent(current.id, {
                          completedAt: value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Actual publication date">
                    <DateInput
                      value={current.publishedAt}
                      onChange={(value) =>
                        updateContent(current.id, {
                          publishedAt: value,
                        })
                      }
                    />
                  </Field>
                </div>
                <p className="planning-help">
                  Actual dates are filled when marked Ready / Published. Adjust
                  if needed. Publishing is manual.
                </p>
                <UrlField
                  label={
                    current.format === "Carousel"
                      ? "Design assets folder link"
                      : "Footage folder link"
                  }
                  value={current.footageUrl}
                  onSave={(v) => updateContent(current.id, { footageUrl: v })}
                />
                <UrlField
                  label={
                    current.format === "Carousel"
                      ? "Final slides folder link"
                      : "Final video link"
                  }
                  value={current.finalUrl}
                  onSave={(v) => updateContent(current.id, { finalUrl: v })}
                />
              </div>
              <div>
                <Cover
                  content={current}
                  index={coverIndexFor(current.ideaId)}
                  large
                />
                <h3 className="mt-5 mb-3">Publishing checklist</h3>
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
                    Open script
                  </button>
                  <button
                    className="btn w-full"
                    onClick={() => setModal({ type: "upload", id: current.id })}
                  >
                    <ImageIcon size={16} />
                    Upload materials
                  </button>
                </div>
                <div className="source-idea-field">
                  <Field label="Source idea" as="div">
                    <Dropdown
                      label="Source idea"
                      className="source-dropdown"
                      value={current.ideaId}
                      onChange={(value) => {
                        updateContent(current.id, { ideaId: value });
                        notify("Source idea updated.");
                      }}
                      options={data.ideas.map((i) => ({
                        value: i.id,
                        label: `${i.code} · ${i.title}`,
                      }))}
                    />
                  </Field>
                </div>
                <button
                  className="btn danger mt-3 w-full"
                  onClick={() => requestDelete("content", [current.id])}
                >
                  Delete post
                </button>
              </div>
            </div>
            <RecordMeta createdAt={current.createdAt} updatedAt={current.updatedAt} />
          </Modal>
        )}
        {modal?.type === "script" && current && (
          <Modal
            title={`Script · ${current.title}`}
            subtitle={`${current.code} / LOCAL AUTOSAVE`}
            onClose={() => setModal(null)}
            onSaved={() => setModal({ type: "content", id: current.id })}
            primaryLabel="Save & back"
            wide
          >
            <Suspense fallback={<p>Loading editor…</p>}>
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
            title="Upload materials"
            subtitle={`${current.code} / ${current.title}`}
            onClose={() => setModal(null)}
            onSaved={() => setModal({ type: "content", id: current.id })}
            primaryLabel="Save & back"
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
                <Cover
                  content={current}
                  index={coverIndexFor(current.ideaId)}
                  large
                />
                <label className="btn mt-3 cursor-pointer">
                  <Upload size={16} />
                  Choose thumbnail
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
                        notify("Thumbnail saved and set as cover.");
                      } catch (error) {
                        notify(error.message);
                      }
                    }}
                  />
                </label>
                <p className="upload-hint">
                  JPG, PNG, WebP · up to 10 MB. Saved as WebP up to 1920 px.
                  Covers are cropped; downloads retain the image ratio.
                </p>
                {current.thumbnail && (
                  <div className="thumbnail-actions">
                    <a
                      className="btn mt-3"
                      download={`${current.code}-thumbnail.webp`}
                      href={current.thumbnail}
                    >
                      <Download size={15} />
                      Download thumbnail
                    </a>
                    <button
                      className="btn danger"
                      onClick={() =>
                        updateContent(current.id, { thumbnail: "" })
                      }
                    >
                      Remove thumbnail
                    </button>
                  </div>
                )}
              </div>
              <div>
                <Field label="Publication title">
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
                  Copy title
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
                </div>
              </div>
            </div>
          </Modal>
        )}
        {modal?.type === "delete" && (
          <Modal
            title={`Delete ${modal.ids.length} ${modal.kind === "idea" ? "ideas" : "posts"}?`}
            subtitle="CONFIRM DELETE"
            primaryLabel="Delete"
            onPrimary={deleteSelected}
            onClose={() => setModal(null)}
          >
            <p className="delete-copy">
              This removes the selected records from this workspace.{" "}
              {modal.kind === "idea" &&
                `${data.contents.filter((c) => modal.ids.includes(c.ideaId)).length} linked posts will also be deleted.`}{" "}
              Export a backup first if you may need them later.
            </p>
          </Modal>
        )}
        {modal?.type === "resetDemo" && demo && (
          <Modal
            title="Reset demo data?"
            subtitle="DEMO MODE"
            primaryLabel="Reset demo"
            onPrimary={resetDemo}
            onClose={() => setModal(null)}
          >
            <p className="delete-copy">
              This replaces your changes to the sample ideas and posts in this browser.
              Your private workspace is separate and will not change.
            </p>
          </Modal>
        )}
        {modal?.type === "settings" && (
          <Modal
            title="Profile & workspace"
            subtitle="ACCOUNT SETTINGS"
            onClose={() => setModal(null)}
          >
            <Field label="Profile name">
              <input
                maxLength={32}
                required
                value={data.profileName}
                onChange={(e) =>
                  setData({ ...data, profileName: e.target.value })
                }
              />
            </Field>
            <Field label="Workspace name">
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
              {data.workspaceName.length}/24 characters
            </p>
            <Field label="Appearance" as="div">
              <div className="theme-options" role="group" aria-label="Appearance">
                {[
                  ["light", Sun, "Light"],
                  ["dark", Moon, "Dark"],
                  ["system", Monitor, "System"],
                ].map(([value, Icon, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={themePreference === value}
                    onClick={() => setThemePreference(value)}
                  >
                    <Icon size={15} />
                    {label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Profile avatar" as="div">
              <div className="avatar-options">
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    aria-label={`Choose avatar ${n + 1}`}
                    aria-pressed={(data.avatar ?? 0) === n}
                    className={`avatar-option portrait portrait-${n}`}
                    style={{ "--avatar-bg": data.avatarBg || "#efd7af" }}
                    onClick={(e) => {
                      setData({ ...data, avatar: n });
                      if (e.detail) e.currentTarget.blur();
                    }}
                  />
                ))}
              </div>
            </Field>
            <Field label="Avatar background" as="div">
              <div className="avatar-colors">
                {[
                  "#efd7af",
                  "#d8c4eb",
                  "#c8dfd8",
                  "#ffd16a",
                  "#f2bda9",
                  "#bad5ee",
                  "#e8b8cd",
                  "#b8d8a6",
                  "#f7e4a4",
                  "#c5c7ef",
                  "#b7dfdc",
                  "#e8c9b0",
                ].map((color) => (
                  <button
                    key={color}
                    aria-label={`Choose background ${color}`}
                    aria-pressed={(data.avatarBg || "#efd7af") === color}
                    style={{ background: color }}
                    onClick={(e) => {
                      setData({ ...data, avatarBg: color });
                      if (e.detail) e.currentTarget.blur();
                    }}
                  />
                ))}
              </div>
            </Field>
            <Field label="Weekly publishing target">
              <WeeklyTargetInput
                value={data.weeklyTarget}
                onChange={(value) => setData((old) => ({ ...old, weeklyTarget: value }))}
              />
            </Field>
            <div className="summary">
              {cloudSync ? <Cloud size={23} /> : <CloudOff size={23} />}
              <h3 className="mt-3">
                {cloudSync
                  ? "Cloud sync is on"
                  : demo
                    ? "Demo data stays in this browser"
                    : "Data stays in this browser"}
              </h3>
              <p className="text-sm mt-2 mb-4">
                {demo
                  ? "This is a sample workspace for exploring the app. Changes stay on this device; use Reset demo to restore the examples."
                  : cloudSync
                    ? "Changes sync through your private workspace link. Export a backup before replacing or deleting records."
                    : "Local preview mode. Export a backup to move data to your cloud workspace."}
              </p>
              <div className="backup-actions">
                <button className="btn" aria-label="Export backup JSON" onClick={exportBackup}>
                  <Download size={16} />
                  Export backup
                </button>
                <BackupRestore
                  onRestore={(value) => {
                    setData(value);
                    setModal(null);
                    notify("Backup restored.");
                  }}
                  notify={notify}
                />
              </div>
            </div>
            {cloudSync && accessToken && (
              <div className="private-link-card">
                <h3>Open on another device</h3>
                <p>Copy this private link and open it once on your phone or tablet. Keep it to yourself: anyone with the link can edit this workspace.</p>
                <button className="btn" onClick={() => copy(`${window.location.origin}/#workspace=${accessToken}`)}>
                  <Link2 size={16} />
                  Copy private link
                </button>
              </div>
            )}
          </Modal>
        )}
        {toast &&
          createPortal(
            <div className="toast" role="status">
              <Check size={17} />
              {toast}
            </div>,
            modal
              ? document.querySelector("dialog[open]") || document.body
              : document.body,
          )}
      </div>
    </ModalContext.Provider>
  );
}
function SelectionBar({ selected, ids, onSelect, onDelete, label, pageOnly = false }) {
  if (!ids.length) return null;
  const all = ids.every((id) => selected.includes(id));
  return (
    <div className="selection-bar">
      <label>
        <input
          type="checkbox"
          checked={all}
          onChange={() =>
            onSelect(
              all
                ? selected.filter((id) => !ids.includes(id))
                : [...new Set([...selected, ...ids])],
            )
          }
        />{" "}
        {pageOnly ? `Select page ${label}` : `Select all ${label}`}
      </label>
      {selected.length > 0 && (
        <>
          <span>{selected.length} selected</span>
          <button className="btn danger" onClick={onDelete}>
            Delete selected
          </button>
        </>
      )}
    </div>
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
    <>
      <label className="btn cursor-pointer" aria-label="Import backup JSON">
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
                throw Error("Maximum backup size is 50 MB.");
              setPending(validateBackup(JSON.parse(await f.text())));
            } catch (error) {
              notify(error.message || "Unable to read backup.");
            }
            e.target.value = "";
          }}
        />
      </label>
      {pending && (
        <div className="backup-restore-prompt text-sm">
          <p>
            Replace local data with {pending.ideas.length} ideas and{" "}
            {pending.contents.length} posts from this backup? Export your
            current data first if you need to keep it.
          </p>
          <div className="flex gap-2 mt-3">
            <button className="btn" onClick={() => setPending(null)}>
              Cancel
            </button>
            <button className="btn primary" onClick={() => onRestore(pending)}>
              Replace and restore
            </button>
          </div>
        </div>
      )}
    </>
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
          placeholder="Search title or IDEA-…"
          aria-label="Search source ideas"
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
            if (url === null) setError("Enter a valid http or https URL.");
            else onSave(url);
          }}
        />
        {value && (
          <a
            className="icon-btn"
            href={value}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${label}`}
          >
            <FolderOpen size={18} />
          </a>
        )}
      </div>
      {error && <small className="text-red-700">{error}</small>}
    </Field>
  );
}
