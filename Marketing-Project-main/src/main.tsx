import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronRight,
  Clipboard,
  Copy,
  Download,
  FileText,
  FolderKanban,
  Gauge,
  Lightbulb,
  Link2,
  LayoutDashboard,
  MapPin,
  Moon,
  LockKeyhole,
  LogOut,
  PenLine,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Target,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import "./styles.css";
import "./enhancements.css";
import "./app.css";
import "./studio.css";
import "./privacy.css";
import "./diagnostic.css";
import "./phase3.css";
import "./redesign.css";
import { redactText } from "./privacy";
import { exportCareerBrief } from "./pdf";
import { UnifiedCvStudio } from "./unifiedStudio";
import { QuickCheck } from "./QuickCheck";
import { LiveDiagnosticPanel } from "./fitDiagnosis";
import { VacancyFinder } from "./vacancyFinder";
import { extractCvText } from "./lib/importCv";
type Tab =
  | "overview"
  | "cv"
  | "vacancies"
  | "applications"
  | "reports"
  | "settings";
type Job = {
  id: string;
  title: string;
  company: string;
  source: string;
  location: string;
  url?: string;
  description: string;
  status: "Saved" | "Applied" | "Interview" | "Offer" | "Closed";
  savedAt: string;
};
type Toast = { message: string; kind?: "ok" | "error" };
type LocalAccount = { name: string; email: string; passwordHash: string };
const demoCv = `Aruzhan S.\naruzhan.example@gmail.com · +7 701 555 12 34 · linkedin.com/in/aruzhan-s\n\nEDUCATION\nSDU University — BSc Information Systems, expected 2027\n\nEXPERIENCE\nStudent project — Campus Events Platform | Sep 2025 – May 2026\n• Built responsive React interfaces for students and event organisers.\n• Collaborated with 4 teammates using GitHub and weekly planning.\n• Presented product updates in English to a student audience.\n\nSKILLS\nReact, TypeScript, HTML/CSS, Figma, Git, SQL, English (B2)`;
const seedJobs: Job[] = [
  {
    id: "kaspi-frontend",
    title: "Junior Frontend Developer",
    company: "Kaspi.kz",
    source: "hh.kz",
    location: "Almaty · Hybrid",
    description:
      "We are looking for a final-year student or graduate who can build responsive web interfaces with React and TypeScript. You will work with a product team, communicate clearly in English and use Git. Experience with REST APIs is a plus.",
    status: "Interview",
    savedAt: "2 days ago",
  },
  {
    id: "kolesa-product",
    title: "Product Design Intern",
    company: "Kolesa Group",
    source: "LinkedIn",
    location: "Almaty · On-site",
    description:
      "Support a product designer with Figma, user research and clear presentation of interface ideas. English communication and portfolio projects are useful.",
    status: "Applied",
    savedAt: "4 days ago",
  },
  {
    id: "air-astana-analyst",
    title: "IT Business Analyst Trainee",
    company: "Air Astana",
    source: "enbek.kz",
    location: "Almaty · Remote",
    description:
      "We need a student who can communicate clearly, document requirements, work with a team and use Excel or SQL. English is a plus.",
    status: "Saved",
    savedAt: "Today",
  },
  {
    id: "choco-ux",
    title: "UX Research Intern",
    company: "Choco",
    source: "LinkedIn",
    location: "Almaty · Hybrid",
    description:
      "Sample opportunity: help plan interviews, synthesize user feedback and present insights to a product team. Portfolio projects and clear written communication are useful.",
    status: "Applied",
    savedAt: "6 days ago",
  },
  {
    id: "halyk-data",
    title: "Junior Data Analyst",
    company: "Halyk Bank",
    source: "hh.kz",
    location: "Almaty · Hybrid",
    description:
      "Sample opportunity: work with Excel and SQL, prepare clear reporting and support business teams with data-backed answers.",
    status: "Interview",
    savedAt: "1 week ago",
  },
  {
    id: "beeline-support",
    title: "Digital Product Intern",
    company: "Beeline Kazakhstan",
    source: "enbek.kz",
    location: "Almaty · On-site",
    description:
      "Sample opportunity: support product delivery, map customer journeys and collaborate with analysts and designers.",
    status: "Saved",
    savedAt: "Yesterday",
  },
  {
    id: "freedom-qa",
    title: "QA Engineer Intern",
    company: "Freedom Finance",
    source: "hh.kz",
    location: "Almaty · Hybrid",
    description:
      "Sample opportunity: test web flows, document bugs clearly and collaborate with developers in an agile team.",
    status: "Applied",
    savedAt: "3 days ago",
  },
  {
    id: "yandex-ops",
    title: "Operations Analyst Intern",
    company: "Yandex Qazaqstan",
    source: "LinkedIn",
    location: "Astana · Hybrid",
    description:
      "Sample opportunity: organize operational data, build concise reports and communicate findings across teams.",
    status: "Saved",
    savedAt: "Today",
  },
  {
    id: "magnum-marketing",
    title: "Digital Marketing Assistant",
    company: "Magnum",
    source: "hh.kz",
    location: "Almaty · On-site",
    description:
      "Sample opportunity: support campaign reporting, content coordination and performance analysis for digital channels.",
    status: "Offer",
    savedAt: "2 weeks ago",
  },
  {
    id: "bi-group",
    title: "Project Coordinator Intern",
    company: "BI Group",
    source: "enbek.kz",
    location: "Astana · On-site",
    description:
      "Sample opportunity: keep project documentation current, coordinate tasks and prepare meeting notes for a delivery team.",
    status: "Closed",
    savedAt: "3 weeks ago",
  },
  {
    id: "epm-design",
    title: "Junior UX/UI Designer",
    company: "EPAM Kazakhstan",
    source: "LinkedIn",
    location: "Remote · Kazakhstan",
    description:
      "Sample opportunity: create interface concepts in Figma, explain design decisions and refine work from feedback.",
    status: "Saved",
    savedAt: "Yesterday",
  },
  {
    id: "solva-cs",
    title: "Customer Success Associate",
    company: "Solva",
    source: "hh.kz",
    location: "Almaty · Hybrid",
    description:
      "Sample opportunity: support customers, document recurring issues and collaborate with product teams to improve the journey.",
    status: "Closed",
    savedAt: "1 month ago",
  },
];
const uid = () => Math.random().toString(36).slice(2, 9);
const mask = (s: string) =>
  s
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[email hidden]")
    .replace(
      /(?:\+7|8)\s?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/g,
      "[phone hidden]",
    )
    .replace(
      /(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com)\/[\w/-]+/gi,
      "[profile hidden]",
    );
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "CV";
const hashPassword = async (password: string) => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(password),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
};
const storedAccounts = () => {
  try {
    return JSON.parse(
      localStorage.getItem("cvfit.localAccounts") || "[]",
    ) as LocalAccount[];
  } catch {
    return [];
  }
};
function Root() {
  const [workspace, setWorkspace] = useState(location.hash === "#workspace");
  const open = (next: boolean) => {
    history.replaceState(null, "", next ? "#workspace" : location.pathname);
    setWorkspace(next);
  };
  return workspace ? (
    <>
      <button className="back-to-check" onClick={() => open(false)}>← Quick CV check</button>
      <App />
    </>
  ) : (
    <QuickCheck onWorkspace={() => open(true)} />
  );
}
function App() {
  const [account, setAccount] = useState<LocalAccount | null>(() => {
    const email = localStorage.getItem("cvfit.localSession");
    return storedAccounts().find((item) => item.email === email) || null;
  });
  const completeSignIn = (nextAccount: LocalAccount) => {
    localStorage.setItem("cvfit.localSession", nextAccount.email);
    setAccount(nextAccount);
  };
  const signOut = () => {
    localStorage.removeItem("cvfit.localSession");
    setAccount(null);
  };
  return account ? (
    <Workspace account={account} onSignOut={signOut} />
  ) : (
    <AuthScreen onComplete={completeSignIn} />
  );
}
function AuthScreen({
  onComplete,
}: {
  onComplete: (account: LocalAccount) => void;
}) {
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [working, setWorking] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password)
      return setMessage("Enter your email and password.");
    if (mode === "signup" && name.trim().length < 2)
      return setMessage("Add the name you want to use in your workspace.");
    if (password.length < 6)
      return setMessage("Use at least 6 characters for your password.");
    setWorking(true);
    const accounts = storedAccounts();
    const passwordHash = await hashPassword(password);
    const existing = accounts.find((item) => item.email === normalizedEmail);
    if (mode === "signin") {
      if (!existing || existing.passwordHash !== passwordHash) {
        setMessage(
          "That email or password does not match this browser account.",
        );
      } else {
        onComplete(existing);
      }
    } else if (existing) {
      setMessage("An account with this email already exists in this browser.");
    } else {
      const account = {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
      };
      localStorage.setItem(
        "cvfit.localAccounts",
        JSON.stringify([...accounts, account]),
      );
      onComplete(account);
    }
    setWorking(false);
  };
  return (
    <main className="auth-shell">
      <section className="auth-intro">
        <button className="logo" type="button">
          <span>CV</span> Fit <i>Kz</i>
        </button>
        <div>
          <span className="eyebrow">
            <ShieldCheck size={14} /> YOUR PRIVATE SPACE
          </span>
          <h1>
            Apply smarter, <em>not harder.</em>
          </h1>
          
        </div>
        <div className="auth-benefits">
          <span>
            <Check size={15} /> Sample vacancies and reports ready to explore
          </span>
          <span>
            <Check size={15} /> CV details stay in this browser
          </span>
          <span>
            <Check size={15} /> Evidence-first career guidance
          </span>
        </div>
      </section>
      <section className="auth-card">
        <div className="auth-tabs">
          <button
            className={mode === "signup" ? "active" : ""}
            onClick={() => {
              setMode("signup");
              setMessage("");
            }}
          >
            Create account
          </button>
          <button
            className={mode === "signin" ? "active" : ""}
            onClick={() => {
              setMode("signin");
              setMessage("");
            }}
          >
            Sign in
          </button>
        </div>
        <div className="auth-heading">
          <div className="auth-icon">
            <UserRound size={22} />
          </div>
          <h2>{mode === "signup" ? "Let’s get you set up" : "Welcome back"}</h2>
          
        </div>
        <form onSubmit={submit}>
          {mode === "signup" && (
            <label>
              Your name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Aruzhan S."
                autoComplete="name"
              />
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 6 characters"
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
            />
          </label>
          {message && <p className="auth-message">{message}</p>}
          <button className="primary auth-submit" disabled={working}>
            {working
              ? "Please wait…"
              : mode === "signup"
                ? "Create account"
                : "Sign in"}
            <ChevronRight size={16} />
          </button>
        </form>
        <p className="auth-note">
          <LockKeyhole size={14} /> Your account lives only in this browser.
        </p>
      </section>
    </main>
  );
}
function Workspace({
  account,
  onSignOut,
}: {
  account: LocalAccount;
  onSignOut: () => void;
}) {
  const [tab, setTab] = useState<Tab>("overview");
  const [cv, setCv] = useState(
    () => localStorage.getItem("nextstep.cv") || demoCv,
  );
  const [jobs, setJobs] = useState<Job[]>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("nextstep.jobs") || "[]",
      ) as Job[];
      return saved.length >= 8
        ? saved
        : [
            ...saved,
            ...seedJobs.filter(
              (seed) => !saved.some((job) => job.id === seed.id),
            ),
          ];
    } catch {
      return seedJobs;
    }
  });
  const [dark, setDark] = useState(
    () => localStorage.getItem("nextstep.dark") === "1",
  );
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("All sources");
  const [selected, setSelected] = useState<Job | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [cvMode, setCvMode] = useState<"edit" | "preview">("edit");
  const [coverJob, setCoverJob] = useState<Job | null>(null);
  const [cover, setCover] = useState("");
  const [url, setUrl] = useState("");
  useEffect(() => {
    localStorage.setItem("nextstep.cv", cv);
  }, [cv]);
  useEffect(() => {
    localStorage.setItem("nextstep.jobs", JSON.stringify(jobs));
  }, [jobs]);
  useEffect(() => {
    localStorage.setItem("nextstep.dark", dark ? "1" : "0");
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    setTimeout(() => setToast(null), 3600);
  };
  const filtered = useMemo(
    () =>
      jobs.filter(
        (j) =>
          (source === "All sources" || j.source === source) &&
          `${j.title} ${j.company} ${j.location}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [jobs, query, source],
  );
  const score = useMemo(() => {
    let n = 0;
    if (cv.length > 280) n += 25;
    if (/\b(19|20)\d{2}\b/.test(cv)) n += 20;
    if (/[•-]\s/.test(cv)) n += 20;
    if (/\b(react|figma|python|excel|sql|java|typescript)/i.test(cv)) n += 20;
    if (/education|experience|skills/i.test(cv)) n += 15;
    return n;
  }, [cv]);
  const nav = (t: Tab) => {
    setTab(t);
    setSelected(null);
    scrollTo(0, 0);
  };
  const addUrl = async () => {
    if (!url.trim()) {
      notify("Paste a vacancy URL first.", "error");
      return;
    }
    try {
      new URL(url);
    } catch {
      notify("Use a full URL beginning with https://.", "error");
      return;
    }
    try {
      const response = await fetch("/api/fetch-vacancy", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Could not import this vacancy.");
      const job: Job = {
        id: uid(),
        title: data.title || "Untitled vacancy",
        company: data.company || "Company not listed",
        source: data.source || "Imported link",
        location: data.city || "Location not listed",
        url: data.canonicalUrl || url,
        description:
          data.vacancyText || data.text || "No description was returned.",
        status: "Saved",
        savedAt: "Just now",
      };
      setJobs((x) => [job, ...x]);
      setSelected(job);
      setUrl("");
      notify("Vacancy imported. Review the source text before applying.");
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Could not import this link. Add the role manually instead.",
        "error",
      );
    }
  };
  const importFile = async (f: File) => {
    try {
      setCv(await extractCvText(f));
      notify("File imported. Review the extracted text and formatting.");
    } catch {
      notify(
        "We could not read that file. Try a text-based PDF, DOCX, TXT, or MD file.",
        "error",
      );
    }
  };
  const draft = (job: Job) => {
    setCoverJob(job);
    setCover(
      `Dear ${job.company} team,\n\nI am excited to apply for the ${job.title} role. My experience with ${cv.match(/\b(React|TypeScript|Figma|SQL|Python|Excel)\b/i)?.[0] || "the skills described in my CV"} and my student project work make this an opportunity I would value.\n\nI would welcome the chance to discuss how my experience can support your team.\n\nBest regards,\nYour name`,
    );
  };
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="logo" onClick={() => nav("overview")}>
          <span>CV</span> Fit <i>Kz</i>
        </button>
        <div className="profile">
          <div className="avatar">{initials(account.name)}</div>
          <div>
            <b>{account.name}</b>
            <small>Local workspace</small>
          </div>
        </div>
        <nav className="side-nav">
          <small>WORKSPACE</small>
          <NavButton
            active={tab === "overview"}
            icon={<LayoutDashboard />}
            label="Overview"
            onClick={() => nav("overview")}
          />
          <NavButton
            active={tab === "cv"}
            icon={<FileText />}
            label="CV Studio"
            onClick={() => nav("cv")}
          />
          <NavButton
            active={tab === "vacancies"}
            icon={<Search />}
            label="Vacancies"
            onClick={() => nav("vacancies")}
            badge={jobs.length}
          />
          <NavButton
            active={tab === "applications"}
            icon={<BriefcaseBusiness />}
            label="Applications"
            onClick={() => nav("applications")}
          />
          <small>INSIGHTS</small>
          <NavButton
            active={tab === "reports"}
            icon={<Gauge />}
            label="Reports"
            onClick={() => nav("reports")}
          />
          <NavButton
            active={tab === "settings"}
            icon={<Settings />}
            label="Settings"
            onClick={() => nav("settings")}
          />
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-mini">
            <ShieldCheck size={15} />
            <span>
              <b>Private by default</b>
              <small>Contacts stay hidden.</small>
            </span>
          </div>
          <button className="theme-switch" onClick={() => setDark(!dark)}>
            {dark ? <Sun size={15} /> : <Moon size={15} />}{" "}
            {dark ? "Light mode" : "Dark mode"}
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div>
            <span className="mobile-brand">
              CV Fit <i>Kz</i>
            </span>
            <div className="crumb">
              Workspace <ChevronRight size={14} />
              <b>{tab[0].toUpperCase() + tab.slice(1)}</b>
            </div>
          </div>
          <div className="top-actions">
            <span className="version-tag">CV Fit Kz · v2 Workspace</span>
            <button
              onClick={() =>
                notify("Your workspace is stored locally in this browser.")
              }
            >
              <ShieldCheck size={16} /> Private
            </button>
            <button className="icon-btn" onClick={() => setDark(!dark)}>
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button className="sign-out" onClick={onSignOut} title="Sign out">
              <LogOut size={16} /> <span>Sign out</span>
            </button>
            <div className="avatar small">{initials(account.name)}</div>
          </div>
        </header>
        {tab === "overview" && (
          <Overview
            score={score}
            jobs={jobs}
            onNav={nav}
            onDemo={() => nav("cv")}
          />
        )}
        {tab === "cv" && (
          <CVStudioPro
            cv={cv}
            setCv={setCv}
            score={score}
            mode={cvMode}
            setMode={setCvMode}
            importFile={importFile}
            notify={notify}
            onVacancies={() => nav("vacancies")}
          />
        )}{" "}
        {tab === "vacancies" && (
          <Vacancies
            jobs={filtered}
            query={query}
            setQuery={setQuery}
            source={source}
            setSource={setSource}
            url={url}
            setUrl={setUrl}
            addUrl={addUrl}
            select={setSelected}
            update={setJobs}
          />
        )}{" "}
        {tab === "applications" && (
          <Applications jobs={jobs} update={setJobs} onCover={draft} />
        )}{" "}
        {tab === "reports" && <Reports cv={cv} jobs={jobs} score={score} />}{" "}
        {tab === "settings" && (
          <SettingsPanel
            cv={cv}
            setCv={setCv}
            jobs={jobs}
            setJobs={setJobs}
            dark={dark}
            setDark={setDark}
            notify={notify}
          />
        )}{" "}
        {selected && (
          <JobDrawer
            job={selected}
            close={() => setSelected(null)}
            onApply={(s) => {
              setJobs((x) =>
                x.map((j) => (j.id === selected.id ? { ...j, status: s } : j)),
              );
              setSelected(null);
              notify(`Moved ${selected.title} to ${s}.`);
            }}
            onCover={() => {
              draft(selected);
              setSelected(null);
            }}
          />
        )}
        {coverJob && (
          <CoverModal
            job={coverJob}
            cover={cover}
            setCover={setCover}
            close={() => setCoverJob(null)}
            notify={notify}
          />
        )}{" "}
        {toast && (
          <div className={"toast " + (toast.kind || "")}>
            <Check size={16} />
            {toast.message}
          </div>
        )}
      </main>
    </div>
  );
}
function NavButton({
  active,
  icon,
  label,
  onClick,
  badge,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  badge?: number;
}) {
  return (
    <button
      className={"nav-item " + (active ? "active" : "")}
      onClick={onClick}
    >
      {icon}
      <span>{label}</span>
      {badge !== undefined && <em>{badge}</em>}
    </button>
  );
}
function Overview({
  score,
  jobs,
  onNav,
  onDemo,
}: {
  score: number;
  jobs: Job[];
  onNav: (t: Tab) => void;
  onDemo: () => void;
}) {
  return (
    <section className="page">
      <div className="welcome">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} /> WELCOME BACK
          </span>
          <h1>
            What’s next,<br /><em>today?</em>
          </h1>
          
        </div>
        <button className="primary" onClick={onDemo}>
          Open CV Studio <ChevronRight size={17} />
        </button>
      </div>
      <div className="metric-grid">
        <Metric
          icon={<Target />}
          label="CV readiness"
          value={`${score}%`}
          note={
            score >= 80 ? "Ready to review" : "A few improvements available"
          }
          tone="blue"
        />
        <Metric
          icon={<BriefcaseBusiness />}
          label="Active applications"
          value={String(jobs.filter((j) => j.status !== "Closed").length)}
          note="Keep your pipeline moving"
          tone="green"
        />
        <Metric
          icon={<Activity />}
          label="Saved vacancies"
          value={String(jobs.length)}
          note="Across your sources"
          tone="orange"
        />
        <Metric
          icon={<Lightbulb />}
          label="Next best action"
          value="CV Studio"
          note="Add one evidence bullet"
          tone="purple"
        />
      </div>
      <div className="overview-grid">
        <section className="panel next">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">TRY THIS</span>
              <h2>Show off one project.</h2>
            </div>
            <Lightbulb className="panel-icon" />
          </div>
          <p>
            Your best project is hiding in a paragraph. Pull it out into one clear bullet.
          </p>
          <button className="text-link" onClick={() => onNav("cv")}>
            Improve my CV <ChevronRight size={15} />
          </button>
        </section>
        <section className="panel pipeline">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">YOUR APPLICATIONS</span>
              <h2>What needs you?</h2>
            </div>
            <button className="text-link" onClick={() => onNav("applications")}>
              View all
            </button>
          </div>
          {jobs.slice(0, 3).map((j) => (
            <div className="mini-job" key={j.id}>
              <div className="company-mark">{j.company.slice(0, 1)}</div>
              <div>
                <b>{j.title}</b>
                <small>
                  {j.company} · {j.location}
                </small>
              </div>
              <Status status={j.status} />
            </div>
          ))}
        </section>
      </div>
      <section className="panel trust-strip">
        <ShieldCheck />
        <div>
          <b>Evidence-first feedback</b>
          <p>“Not in your CV” never means “you can’t do it.”</p>
        </div>
        <button className="secondary" onClick={() => onNav("reports")}>
          How it works
        </button>
      </section>
    </section>
  );
}
function Metric({
  icon,
  label,
  value,
  note,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  note: string;
  tone: string;
}) {
  return (
    <article className="metric">
      <div className={"metric-icon " + tone}>{icon}</div>
      <small>{label}</small>
      <strong>{value}</strong>
      <span>{note}</span>
    </article>
  );
}
function CVStudio({
  cv,
  setCv,
  score,
  mode,
  setMode,
  importFile,
  notify,
  onVacancies,
}: {
  cv: string;
  setCv: (s: string) => void;
  score: number;
  mode: "edit" | "preview";
  setMode: (m: "edit" | "preview") => void;
  importFile: (f: File) => void;
  notify: (s: string, k?: "ok" | "error") => void;
  onVacancies: () => void;
}) {
  const tips = [
    { ok: cv.length > 280, text: "Enough detail for a useful review." },
    {
      ok: /\b(19|20)\d{2}\b/.test(cv),
      text: "Add dates to each experience or project.",
    },
    {
      ok: /[•-]\s/.test(cv),
      text: "Use short bullet points to improve scanning.",
    },
    {
      ok: /\b(react|figma|python|excel|sql|java|typescript)/i.test(cv),
      text: "Name the tools you genuinely used.",
    },
    {
      ok: /education|experience|skills/i.test(cv),
      text: "Keep clear section headings.",
    },
  ];
  return (
    <section className="page">
      <div className="page-title">
        <div>
          <span className="eyebrow">
            <PenLine size={14} /> CV STUDIO
          </span>
          <h1>Your CV</h1>
          
        </div>
        <div className="button-row">
          <label className="upload-btn">
            <Upload size={16} /> Import text
            <input
              type="file"
              accept=".pdf,.docx,.txt,.md,.text"
              onChange={(e) =>
                e.target.files?.[0] && importFile(e.target.files[0])
              }
            />
          </label>
          <button
            className="secondary"
            onClick={() => {
              setCv("");
              notify("CV cleared.", "error");
            }}
          >
            <Trash2 size={16} /> Clear
          </button>
        </div>
      </div>
      <div className="studio-grid">
        <section className="editor-card">
          <div className="editor-tabs">
            <button
              className={mode === "edit" ? "selected" : ""}
              onClick={() => setMode("edit")}
            >
              Edit text
            </button>
            <button
              className={mode === "preview" ? "selected" : ""}
              onClick={() => setMode("preview")}
            >
              Preview
            </button>
            <span>{cv.length.toLocaleString()} characters</span>
          </div>
          {mode === "edit" ? (
            <textarea
              className="cv-editor"
              value={cv}
              onChange={(e) => setCv(e.target.value)}
              placeholder="Paste your CV here…"
            />
          ) : (
            <pre className="cv-preview">
              {mask(cv) || "Your CV preview will appear here."}
            </pre>
          )}
          <div className="editor-footer">
            <span>
              <ShieldCheck size={15} /> Masking is applied before future
              analysis.
            </span>
            <button
              onClick={() =>
                navigator.clipboard
                  ?.writeText(cv)
                  .then(() => notify("CV copied to clipboard."))
              }
            >
              <Copy size={14} /> Copy
            </button>
          </div>
        </section>
        <aside className="side-card">
          <div className="score-ring">
            <b>{score}</b>
            <small>/100</small>
          </div>
          <h3>How ready is it?</h3>
          
          <div className="tip-list">
            {tips.map((t) => (
              <div className={t.ok ? "tip pass" : "tip todo"} key={t.text}>
                {t.ok ? <Check size={14} /> : <span>!</span>}
                <p>{t.text}</p>
              </div>
            ))}
          </div>
        </aside>
      </div>
      <section className="studio-bottom">
        <div>
          <span className="eyebrow">UP NEXT</span>
          <h2>Match it to a job.</h2>
          
        </div>
        <button className="primary" onClick={onVacancies}>
          Find a vacancy <ChevronRight size={16} />
        </button>
      </section>
    </section>
  );
}
function Vacancies({
  jobs,
  query,
  setQuery,
  source,
  setSource,
  url,
  setUrl,
  addUrl,
  select,
  update,
}: {
  jobs: Job[];
  query: string;
  setQuery: (s: string) => void;
  source: string;
  setSource: (s: string) => void;
  url: string;
  setUrl: (s: string) => void;
  addUrl: () => void;
  select: (j: Job) => void;
  update: React.Dispatch<React.SetStateAction<Job[]>>;
}) {
  const [manualOpen, setManualOpen] = useState(false);
  const [manual, setManual] = useState({
    title: "",
    company: "",
    location: "",
    description: "",
  });
  const addManual = () => {
    if (!manual.title.trim() || !manual.company.trim()) return;
    const job: Job = {
      id: uid(),
      title: manual.title.trim(),
      company: manual.company.trim(),
      location: manual.location.trim() || "Location not listed",
      description: manual.description.trim() || "No description added.",
      source: "Manual entry",
      status: "Saved",
      savedAt: "Just now",
    };
    update((x) => [job, ...x]);
    setManual({ title: "", company: "", location: "", description: "" });
    setManualOpen(false);
  };
  const saved = jobs.filter((j) => j.status === "Saved").length;
  const active = jobs.filter(
    (j) => j.status === "Applied" || j.status === "Interview",
  ).length;
  const sources = new Set(jobs.map((j) => j.source)).size;
  return (
    <section className="page vacancies-page">
      <div className="page-title">
        <div>
          <span className="eyebrow">
            <Search size={14} /> JOBS
          </span>
          <h1>
            Find a job<br /><em>you actually want.</em>
          </h1>
          
        </div>
        <button
          className="primary"
          onClick={() => document.getElementById("vacancy-url")?.focus()}
        >
          <Plus size={16} /> Import a vacancy
        </button>
      </div>
      <section className="vacancy-pulse">
        <article>
          <span>YOUR SHORTLIST</span>
          <strong>{saved}</strong>
          <small>to look at</small>
        </article>
        <article>
          <span>ACTIVE APPLICATIONS</span>
          <strong>{active}</strong>
          <small>in motion</small>
        </article>
        <article>
          <span>SOURCES WATCHED</span>
          <strong>{sources}</strong>
          <small>sites</small>
        </article>
        <div>
          <Sparkles size={18} />
          <p>
            <b>Quality over quantity.</b> Tweak your CV for each job before you apply.
          </p>
        </div>
      </section>
      <section className="vacancy-import">
        <div>
          <span>
            <Link2 size={15} /> ADD FROM A LINK
          </span>
          <b>Bring in a role you found elsewhere.</b>
          <small>Paste an hh.kz or enbek.kz link.</small>
        </div>
        <div className="import-bar">
          <input
            id="vacancy-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste a public vacancy URL"
          />
          <button onClick={addUrl}>Import</button>
        </div>
        <button
          className="manual-add-button"
          onClick={() => setManualOpen((x) => !x)}
        >
          {manualOpen ? "Close manual entry" : "Add manually"}
        </button>
      </section>
      {manualOpen && (
        <section className="manual-vacancy-form">
          <div>
            <span>MANUAL ENTRY</span>
            <h2>Add a job by hand</h2>
            
          </div>
          <div className="manual-fields">
            <input
              value={manual.title}
              onChange={(e) =>
                setManual((x) => ({ ...x, title: e.target.value }))
              }
              placeholder="Job title *"
            />
            <input
              value={manual.company}
              onChange={(e) =>
                setManual((x) => ({ ...x, company: e.target.value }))
              }
              placeholder="Company *"
            />
            <input
              value={manual.location}
              onChange={(e) =>
                setManual((x) => ({ ...x, location: e.target.value }))
              }
              placeholder="Location or work style"
            />
            <textarea
              value={manual.description}
              onChange={(e) =>
                setManual((x) => ({ ...x, description: e.target.value }))
              }
              placeholder="Paste a short job description or your notes"
            />
          </div>
          <button
            className="primary"
            disabled={!manual.title.trim() || !manual.company.trim()}
            onClick={addManual}
          >
            Save vacancy <Check size={15} />
          </button>
        </section>
      )}
      <section className="vacancy-results">
        <div className="vacancy-toolbar">
          <div>
            <h2>Jobs</h2>
            <p>
              {jobs.length} found
            </p>
          </div>
          <div className="filter-row">
            <div className="search-field">
              <Search size={16} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Role, company, or location…"
              />
            </div>
            <select
              aria-label="Filter vacancies by source"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              <option>All sources</option>
              <option>hh.kz</option>
              <option>LinkedIn</option>
              <option>enbek.kz</option>
            </select>
          </div>
        </div>
        {jobs.length === 0 ? (
          <div className="vacancy-empty">
            <Search size={24} />
            <b>No roles match yet.</b>
            <p>
              Nothing here. Try another search or paste a link.
            </p>
          </div>
        ) : (
          <div className="job-grid enhanced-job-grid">
            {jobs.map((j, index) => (
              <article className="job-card enhanced-job-card" key={j.id}>
                <div className="job-card-top">
                  <div className="company-mark large">
                    {j.company.slice(0, 1)}
                  </div>
                  <div>
                    <Status status={j.status} />
                    <small className="fresh-role">
                      {index === 0 ? "NEW" : "SAVED"}
                    </small>
                  </div>
                </div>
                <h3>{j.title}</h3>
                <p className="company-name">{j.company}</p>
                <p className="job-location">
                  <MapPin size={13} />
                  {j.location}
                </p>
                <div className="job-tags">
                  <span>{j.source}</span>
                  <span>Student-friendly</span>
                </div>
                <p className="job-excerpt">
                  {j.description.slice(0, 145)}
                  {j.description.length > 145 ? "…" : ""}
                </p>
                <div className="job-actions">
                  <button className="secondary" onClick={() => select(j)}>
                    Review role <ArrowUpRight size={14} />
                  </button>
                  {j.status === "Saved" ? (
                    <button
                      className="save-role"
                      onClick={() =>
                        update((x) =>
                          x.map((k) =>
                            k.id === j.id ? { ...k, status: "Applied" } : k,
                          ),
                        )
                      }
                    >
                      <BriefcaseBusiness size={14} /> Add to pipeline
                    </button>
                  ) : (
                    <button
                      className="save-role added"
                      onClick={() => select(j)}
                    >
                      <Check size={14} /> In pipeline
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
function Applications({
  jobs,
  update,
  onCover,
}: {
  jobs: Job[];
  update: React.Dispatch<React.SetStateAction<Job[]>>;
  onCover: (j: Job) => void;
}) {
  const ss: ["Saved", "Applied", "Interview", "Offer", "Closed"] = [
    "Saved",
    "Applied",
    "Interview",
    "Offer",
    "Closed",
  ];
  const count = (s: Job["status"]) => jobs.filter((j) => j.status === s).length;
  const active = jobs.filter((j) => j.status !== "Closed").length;
  const applied = count("Applied");
  const interviews = count("Interview");
  const momentum = active
    ? Math.round(((applied + interviews + count("Offer")) / active) * 100)
    : 0;
  const next =
    jobs.find((j) => j.status === "Interview") ||
    jobs.find((j) => j.status === "Applied") ||
    jobs.find((j) => j.status === "Saved");
  const advance = (job: Job) => {
    const at = ss.indexOf(job.status);
    if (at < ss.length - 1)
      update((x) =>
        x.map((k) => (k.id === job.id ? { ...k, status: ss[at + 1] } : k)),
      );
  };
  return (
    <section className="page applications-page">
      <div className="page-title">
        <div>
          <span className="eyebrow">
            <FolderKanban size={14} /> APPLICATIONS
          </span>
          <h1>Your applications</h1>
          
        </div>
        <button
          className="primary"
          onClick={() =>
            document
              .querySelector<HTMLButtonElement>(
                ".kanban-col:first-child .pipeline-card button",
              )
              ?.focus()
          }
        >
          <Plus size={16} /> Review saved roles
        </button>
      </div>
      <section className="pipeline-overview">
        <article>
          <span>ACTIVE PIPELINE</span>
          <strong>{active}</strong>
          <small>{count("Saved")} to look at</small>
        </article>
        <article>
          <span>IN PROGRESS</span>
          <strong>{applied + interviews}</strong>
          <small>
            {applied} applied · {interviews} interview
            {interviews === 1 ? "" : "s"}
          </small>
        </article>
        <article>
          <span>PIPELINE MOMENTUM</span>
          <strong>{momentum}%</strong>
          <div className="momentum-bar">
            <i style={{ width: `${momentum}%` }} />
          </div>
          <small>past saved</small>
        </article>
        <aside className="next-action">
          <div>
            <span>FOCUS NEXT</span>
            <b>{next ? next.title : "Add your first opportunity"}</b>
            <small>
              {next
                ? `${next.company} · ${next.status === "Interview" ? "Get ready to talk" : next.status === "Applied" ? "Time to follow up" : "Tweak your CV for it"}`
                : "Nothing yet."}
            </small>
          </div>
          {next && (
            <button
              className="secondary"
              onClick={() =>
                next.status === "Saved" ? advance(next) : onCover(next)
              }
            >
              {next.status === "Saved" ? "Move to applied" : "Open cover draft"}{" "}
              <ChevronRight size={14} />
            </button>
          )}
        </aside>
      </section>
      <div className="board-heading">
        <div>
          <h2>Board</h2>
          
        </div>
        <span>
          <CalendarDays size={14} /> Stored locally
        </span>
      </div>
      <div className="kanban upgraded-kanban">
        {ss.map((s, index) => (
          <section className={"kanban-col stage-" + s.toLowerCase()} key={s}>
            <div className="kanban-head">
              <div>
                <i>{String(index + 1).padStart(2, "0")}</i>
                <b>{s}</b>
              </div>
              <span>{count(s)}</span>
            </div>
            <div className="kanban-rule" />
            {jobs
              .filter((j) => j.status === s)
              .map((j) => (
                <article className="pipeline-card" key={j.id}>
                  <div className="pipeline-card-top">
                    <div className="company-mark">{j.company.slice(0, 1)}</div>
                    <Status status={j.status} />
                  </div>
                  <b>{j.title}</b>
                  <small>{j.company}</small>
                  <p>
                    <MapPin size={12} />
                    {j.location}
                  </p>
                  <div className="pipeline-meta">
                    <span>{j.source}</span>
                    <span>Saved {j.savedAt}</span>
                  </div>
                  <div className="pipeline-actions">
                    <select
                      aria-label={`Update status for ${j.title}`}
                      value={j.status}
                      onChange={(e) =>
                        update((x) =>
                          x.map((k) =>
                            k.id === j.id
                              ? {
                                  ...k,
                                  status: e.target.value as Job["status"],
                                }
                              : k,
                          ),
                        )
                      }
                    >
                      {ss.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                    {s === "Saved" ? (
                      <button onClick={() => advance(j)}>
                        Move forward <ChevronRight size={13} />
                      </button>
                    ) : (
                      <button onClick={() => onCover(j)}>
                        <PenLine size={13} /> Cover letter
                      </button>
                    )}
                  </div>
                </article>
              ))}
            {count(s) === 0 && (
              <div className="empty-stage">
                <span>+</span>
                <p>
                  {s === "Saved"
                    ? "Nothing saved yet."
                    : "Empty for now."}
                </p>
              </div>
            )}
          </section>
        ))}
      </div>
    </section>
  );
}
function Reports({
  cv,
  jobs,
  score,
}: {
  cv: string;
  jobs: Job[];
  score: number;
}) {
  const stages: Job["status"][] = [
    "Saved",
    "Applied",
    "Interview",
    "Offer",
    "Closed",
  ];
  const total = Math.max(jobs.length, 1);
  const count = (status: Job["status"]) =>
    jobs.filter((job) => job.status === status).length;
  const active = count("Applied") + count("Interview") + count("Offer");
  const responseRate = Math.round(
    ((count("Interview") + count("Offer")) / total) * 100,
  );
  const bySource = ["hh.kz", "LinkedIn", "enbek.kz"].map((source) => ({
    source,
    value: jobs.filter((job) => job.source === source).length,
  }));
  const focus = jobs
    .filter((job) => ["Interview", "Offer", "Applied"].includes(job.status))
    .slice(0, 4);
  const copyReport = () =>
    navigator.clipboard?.writeText(
      `CV Fit Kz · workspace report\nCV readiness: ${score}/100\nOpportunities tracked: ${jobs.length}\nActive pipeline: ${active}\nInterview / offer response rate: ${responseRate}%`,
    );
  return (
    <section className="page reports-page">
      <div className="reports-hero">
        <div>
          <span className="eyebrow">
            <Gauge size={14} /> CAREER REPORT
          </span>
          <h1>
            How’s it <em>going?</em>
          </h1>
          
        </div>
        <div className="report-actions">
          <span>
            <ShieldCheck size={15} /> Private browser data
          </span>
          <button className="secondary" onClick={copyReport}>
            <Clipboard size={16} /> Copy summary
          </button>
        </div>
      </div>
      <section className="report-kpis">
        <article className="report-kpi primary">
          <span>CV READINESS</span>
          <strong>
            {score}
            <small>/100</small>
          </strong>
          <div className="progress">
            <i style={{ width: `${score}%` }} />
          </div>
          <p>
            {score >= 80
              ? "Looking good."
              : "Add a few real examples first."}
          </p>
        </article>
        <article className="report-kpi">
          <span>ACTIVE PIPELINE</span>
          <strong>{active}</strong>
          <p>
            {count("Applied")} applied · {count("Interview")} interviewing ·{" "}
            {count("Offer")} offer
          </p>
        </article>
        <article className="report-kpi">
          <span>RESPONSE RATE</span>
          <strong>
            {responseRate}
            <small>%</small>
          </strong>
          
        </article>
        <article className="report-kpi">
          <span>CV LENGTH</span>
          <strong>
            {cv.trim() ? cv.trim().split(/\s+/).length : 0}
            <small> words</small>
          </strong>
          
        </article>
      </section>
      <section className="report-layout">
        <article className="report-panel funnel-panel">
          <div className="report-panel-heading">
            <div>
              <span>APPLICATION FUNNEL</span>
              <h2>Where things stand</h2>
            </div>
            <small>{jobs.length} roles tracked</small>
          </div>
          <div className="funnel-list">
            {stages.map((stage, index) => (
              <div className="funnel-row" key={stage}>
                <span className={`funnel-index stage-${stage.toLowerCase()}`}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <b>{stage}</b>
                <div>
                  <i
                    style={{
                      width: `${Math.max(8, Math.round((count(stage) / total) * 100))}%`,
                    }}
                  />
                </div>
                <strong>{count(stage)}</strong>
              </div>
            ))}
          </div>
          
        </article>
        <article className="report-panel sources-panel">
          <div className="report-panel-heading">
            <div>
              <span>SOURCE MIX</span>
              <h2>Where you found them</h2>
            </div>
          </div>
          {bySource.map((item) => (
            <div className="source-row" key={item.source}>
              <div>
                <b>{item.source}</b>
                <small>
                  {item.value} opportunity{item.value === 1 ? "" : "ies"}
                </small>
              </div>
              <div>
                <i
                  style={{
                    width: `${Math.max(8, Math.round((item.value / total) * 100))}%`,
                  }}
                />
              </div>
              <strong>{item.value}</strong>
            </div>
          ))}
          <div className="source-note">
            <Lightbulb size={17} />
            <p>
              <b>Tip:</b> stick with the sites that get you replies.
            </p>
          </div>
        </article>
      </section>
      <section className="report-panel focus-panel">
        <div className="report-panel-heading">
          <div>
            <span>PRIORITY QUEUE</span>
            <h2>Needs you</h2>
          </div>
          <span className="demo-chip">Sample workspace data</span>
        </div>
        <div className="focus-list">
          {focus.length ? (
            focus.map((job) => (
              <article key={job.id}>
                <div className="company-mark">{job.company.slice(0, 1)}</div>
                <div>
                  <b>{job.title}</b>
                  <small>
                    {job.company} · {job.location}
                  </small>
                </div>
                <Status status={job.status} />
                <p>
                  {job.status === "Interview"
                    ? "Prepare examples and questions."
                    : job.status === "Offer"
                      ? "Review the offer details and next steps."
                      : "Follow up thoughtfully and keep preparing."}
                </p>
              </article>
            ))
          ) : (
            <p className="empty-report">
              Nothing urgent.
            </p>
          )}
        </div>
      </section>
      <section className="report-panel report-guidance">
        <Target size={24} />
        <div>
          <span>ONE ACTION THIS WEEK</span>
          <h2>
            {count("Interview")
              ? "Prepare two evidence-based interview stories."
              : count("Applied")
                ? "Follow up on your strongest submitted application."
                : "Tailor your CV to one saved role."}
          </h2>
          
        </div>
        <ShieldCheck size={24} />
      </section>
    </section>
  );
}
function SettingsPanel({
  cv,
  setCv,
  jobs,
  setJobs,
  dark,
  setDark,
  notify,
}: {
  cv: string;
  setCv: (s: string) => void;
  jobs: Job[];
  setJobs: React.Dispatch<React.SetStateAction<Job[]>>;
  dark: boolean;
  setDark: (b: boolean) => void;
  notify: (s: string, k?: "ok" | "error") => void;
}) {
  return (
    <section className="page narrow">
      <div className="page-title">
        <div>
          <span className="eyebrow">
            <Settings size={14} /> SETTINGS
          </span>
          <h1>Settings</h1>
          
        </div>
      </div>
      <section className="settings-list">
        <article>
          <div>
            <b>Appearance</b>
            
          </div>
          <button className="secondary" onClick={() => setDark(!dark)}>
            {dark ? <Sun size={15} /> : <Moon size={15} />}{" "}
            {dark ? "Light mode" : "Dark mode"}
          </button>
        </article>
        <article>
          <div>
            <b>Export workspace</b>
            
          </div>
          <button
            className="secondary"
            onClick={() => {
              const b = new Blob([JSON.stringify({ cv, jobs }, null, 2)], {
                type: "application/json",
              });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(b);
              a.download = "cv-fit-kz-workspace.json";
              a.click();
              notify("Workspace export downloaded.");
            }}
          >
            <Download size={15} /> Export
          </button>
        </article>
        <article>
          <div>
            <b>Delete local data</b>
            
          </div>
          <button
            className="danger"
            onClick={() => {
              setCv("");
              setJobs([]);
              notify("Local workspace data deleted.", "error");
            }}
          >
            <Trash2 size={15} /> Delete data
          </button>
        </article>
      </section>
    </section>
  );
}
function Status({ status }: { status: Job["status"] }) {
  return (
    <span className={"status-pill " + status.toLowerCase()}>{status}</span>
  );
}
function JobDrawer({
  job,
  close,
  onApply,
  onCover,
}: {
  job: Job;
  close: () => void;
  onApply: (s: Job["status"]) => void;
  onCover: () => void;
}) {
  return (
    <div className="drawer-backdrop" onClick={close}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={close}>
          <X />
        </button>
        <span className="eyebrow">
          {job.source} · {job.location}
        </span>
        <h2>{job.title}</h2>
        <p className="company-name">{job.company}</p>
        <div className="drawer-copy">
          <b>Vacancy description</b>
          <p>{job.description}</p>
          <b>Next steps</b>
          <p>
            Check what they want, tweak your CV, apply.
          </p>
        </div>
        <div className="drawer-actions">
          <button className="primary" onClick={() => onApply("Applied")}>
            Mark as applied
          </button>
          <button className="secondary" onClick={onCover}>
            Draft cover letter
          </button>
        </div>
      </aside>
    </div>
  );
}
function CoverModal({
  job,
  cover,
  setCover,
  close,
  notify,
}: {
  job: Job;
  cover: string;
  setCover: (s: string) => void;
  close: () => void;
  notify: (s: string) => void;
}) {
  return (
    <div className="modal-backdrop">
      <section className="cover-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">COVER LETTER</span>
            <h2>{job.title}</h2>
            <p>{job.company}</p>
          </div>
          <button className="close" onClick={close}>
            <X />
          </button>
        </div>
        <p className="modal-note">
          <ShieldCheck size={15} /> Built from your CV only. Read it before sending.
        </p>
        <textarea value={cover} onChange={(e) => setCover(e.target.value)} />
        <div className="modal-actions">
          <button
            className="secondary"
            onClick={() =>
              navigator.clipboard
                ?.writeText(cover)
                .then(() => notify("Cover letter copied."))
            }
          >
            <Copy size={15} /> Copy
          </button>
          <button
            className="primary"
            onClick={() => notify("Cover letter saved in this browser.")}
          >
            Save draft <Check size={15} />
          </button>
        </div>
      </section>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Root />);

function CVStudioPro({
  cv,
  setCv,
  score,
  mode,
  setMode,
  importFile,
  notify,
  onVacancies,
}: {
  cv: string;
  setCv: (s: string) => void;
  score: number;
  mode: "edit" | "preview";
  setMode: (m: "edit" | "preview") => void;
  importFile: (f: File) => void;
  notify: (s: string, k?: "ok" | "error") => void;
  onVacancies: () => void;
}) {
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [vacancy, setVacancy] = useState(
    () => localStorage.getItem("nextstep.vacancy") || "",
  );
  const [language, setLanguage] = useState("EN");
  const [employer, setEmployer] = useState("KZ Tech / Startup");
  const [analysis, setAnalysis] = useState<any>(null);
  const [analysing, setAnalysing] = useState(false);
  const [fetchingVacancy, setFetchingVacancy] = useState(false);
  const [fetchUrl, setFetchUrl] = useState("");
  const [savedAnalyses, setSavedAnalyses] = useState<any[]>(() =>
    JSON.parse(sessionStorage.getItem("nextstep.analyses") || "[]"),
  );
  const [compareMode, setCompareMode] = useState(false);
  const [importedVacancy, setImportedVacancy] = useState<any>(null);
  const [pickingId, setPickingId] = useState<string | null>(null);
  const [importError, setImportError] = useState("");
  const [privacyOn, setPrivacyOn] = useState(true);
  const [customRedactions, setCustomRedactions] = useState("");
  const [showRedacted, setShowRedacted] = useState(false);
  useEffect(() => {
    localStorage.setItem("nextstep.vacancy", vacancy);
  }, [vacancy]);
  useEffect(() => {
    sessionStorage.setItem(
      "nextstep.analyses",
      JSON.stringify(savedAnalyses.slice(-5)),
    );
  }, [savedAnalyses]);
  const redacted = redactText(
    cv,
    customRedactions.split(",").map((x) => x.trim()),
  );
  const shred = () => {
    setCv("");
    localStorage.clear();
    sessionStorage.clear();
    setShowRedacted(false);
    notify("Your CV and local session data were shredded.", "error");
  };
  const importVacancy = async (urlOverride?: string) => {
    const target = (urlOverride || fetchUrl).trim();
    if (!target) {
      setImportError("Paste a vacancy URL first.");
      return null;
    }
    setFetchingVacancy(true);
    setImportError("");
    try {
      const r = await fetch("/api/fetch-vacancy", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: target }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not import this vacancy.");
      setVacancy(d.vacancyText || d.text || "");
      setImportedVacancy(d);
      if (
        /bank|банк|kaspi|halyk|forte|jusan|bcc|freedom|kcell|beeline|air astana/i.test(
          d.company || "",
        )
      )
        setEmployer("Almaty Corporate / Bank");
      if (/[А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(d.vacancyText || d.text || ""))
        setLanguage("RU");
      notify(`Imported ${d.title || "vacancy"} from ${d.source || "source"}.`);
      return d;
    } catch (e) {
      setImportError(
        e instanceof Error
          ? e.message
          : "Could not import this vacancy. Paste the description below.",
      );
      return null;
    } finally {
      setFetchingVacancy(false);
    }
  };
  const runAnalysis = async (vacancyOverride?: string) => {
    const vac = vacancyOverride ?? vacancy;
    if (!vac.trim()) {
      notify("Pick or paste a vacancy first.", "error");
      return;
    }
    setAnalysing(true);
    try {
      const payload = {
        redactedCv: privacyOn ? redacted.text : cv,
        vacancy: vac,
        language,
        employer,
      };
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed");
      if (vacancyOverride) setVacancy(vacancyOverride);
      setAnalysis(data);
      setSavedAnalyses((x) =>
        [
          ...x,
          {
            id: uid(),
            role: vac.split(/\n/)[0] || "Target role",
            vacancy: vac,
            analysis: data,
            createdAt: new Date().toISOString(),
          },
        ].slice(-5),
      );
      setActiveStep(3);
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Analysis failed. Start the API with npm run dev:api.",
        "error",
      );
    } finally {
      setAnalysing(false);
    }
  };
  return (
    <section className="page">
      <nav className="guided-steps" aria-label="CV workflow">
        <button
          className={activeStep === 1 ? "active" : ""}
          onClick={() => setActiveStep(1)}
        >
          <strong>1</strong>
          <span>
            <b>Your CV & Privacy</b>
            
          </span>
        </button>
        <button
          className={activeStep === 2 ? "active" : ""}
          onClick={() => setActiveStep(2)}
        >
          <strong>2</strong>
          <span>
            <b>Target Vacancy</b>
            
          </span>
        </button>
        <button
          className={activeStep === 3 ? "active" : ""}
          onClick={() => analysis && setActiveStep(3)}
          disabled={!analysis}
        >
          <strong>3</strong>
          <span>
            <b>Fit Diagnosis</b>
            
          </span>
        </button>
      </nav>
      <div className="page-title">
        <div>
          <span className="eyebrow">
            <PenLine size={14} /> YOUR CV
          </span>
          <h1>Make a CV that sounds like you.</h1>
          
        </div>
        <div className="button-row">
          <label className="upload-btn">
            <Upload size={16} /> Upload CV
            <input
              type="file"
              accept=".pdf,.docx,.txt,.md,.text"
              onChange={(e) =>
                e.target.files?.[0] && importFile(e.target.files[0])
              }
            />
          </label>
        </div>
      </div>
      {activeStep === 1 && (
        <>
          <section className="privacy-shield">
            <div>
              <span className="eyebrow">
                <ShieldCheck size={14} /> PRIVACY
              </span>
              <b>{privacyOn ? "Your details are hidden" : "Your details are visible"}</b>
              
            </div>
            <div className="privacy-controls">
              <button
                className={privacyOn ? "toggle on" : "toggle"}
                onClick={() => setPrivacyOn(!privacyOn)}
              >
                <i />
              </button>
              <button
                className="secondary"
                onClick={() => setShowRedacted(!showRedacted)}
              >
                {showRedacted ? "Hide preview" : "See what gets sent"}
              </button>
              <button className="danger" onClick={shred}>
                <Trash2 size={14} /> Delete my CV
              </button>
            </div>
          </section>
          {showRedacted && (
            <section className="redacted-panel">
              <div>
                <b>Redacted text sent for analysis</b>
                <small>
                  {redacted.matches.length} hidden. Add more words, comma-separated.
                </small>
              </div>
              <input
                value={customRedactions}
                onChange={(e) => setCustomRedactions(e.target.value)}
                placeholder="Optional: add a surname, school, or username"
              />
              <pre>{privacyOn ? redacted.text : cv}</pre>
            </section>
          )}
        </>
      )}
      {activeStep === 2 && (
        <>
          <VacancyFinder
            cv={cv}
            busyId={pickingId}
            onUse={async (v) => {
              setPickingId(v.id);
              const d = await importVacancy(v.url);
              setPickingId(null);
              if (d)
                document
                  .querySelector(".analysis-controls")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            onCheck={async (v) => {
              setPickingId(v.id);
              const d = await importVacancy(v.url);
              if (d) await runAnalysis(d.vacancyText || d.text || "");
              setPickingId(null);
            }}
          />
          <section className="analysis-controls">
            <div>
              <span className="eyebrow">OR PASTE ONE YOURSELF</span>
              <h2>{importedVacancy ? "Your chosen vacancy" : "Have a link or text?"}</h2>
              {importedVacancy && (
                <div className="imported-vacancy-card">
                  <div>
                    <b>{importedVacancy.title}</b>
                    <small>
                      {importedVacancy.company || ""}
                      {importedVacancy.city ? " · " + importedVacancy.city : ""}
                    </small>
                  </div>
                  <span>Imported from {importedVacancy.source || "hh.kz"}</span>
                  {importedVacancy.keySkills?.length > 0 && (
                    <div className="imported-skills">
                      {importedVacancy.keySkills.map((s: string) => (
                        <i key={s}>{s}</i>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <textarea
                value={vacancy}
                onChange={(e) => setVacancy(e.target.value)}
                placeholder="Paste the vacancy text here…"
              />
              <button
                className="secondary clipboard-import"
                onClick={async () => {
                  try {
                    setVacancy(await navigator.clipboard.readText());
                    notify("Pasted vacancy text from clipboard.");
                  } catch {
                    notify(
                      "Clipboard access was blocked. Use Ctrl+V in the textarea.",
                      "error",
                    );
                  }
                }}
              >
                Paste from Clipboard
              </button>
              <div className="control-row">
                <label>
                  Output language
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option value="KZ">Қазақша (KZ)</option>
                    <option value="RU">Русский (RU)</option>
                    <option value="EN">English (EN)</option>
                  </select>
                </label>
                <label>
                  Employer context
                  <select
                    value={employer}
                    onChange={(e) => setEmployer(e.target.value)}
                  >
                    <option>Almaty Corporate / Bank</option>
                    <option>KZ Tech / Startup</option>
                    <option>International Remote</option>
                  </select>
                </label>
                <button
                  className="primary"
                  onClick={() => runAnalysis()}
                  disabled={analysing}
                >
                  {analysing ? "Analyzing…" : "Analyze with evidence"}
                </button>
              </div>
            </div>
            <div className="url-import">
              <Link2 size={16} />
              <input
                value={fetchUrl}
                onChange={(e) => setFetchUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") importVacancy();
                }}
                placeholder="Paste hh.kz / enbek.kz vacancy URL"
              />
              <button onClick={() => importVacancy()} disabled={fetchingVacancy}>
                {fetchingVacancy ? "Importing…" : "Import Vacancy"}
              </button>
            </div>
            {importError && (
              <div className="import-error">
                {importError}
                <button
                  className="secondary"
                  onClick={async () => {
                    try {
                      setVacancy(await navigator.clipboard.readText());
                      notify("Pasted vacancy text from clipboard.");
                    } catch {
                      notify(
                        "Clipboard access was blocked. Use Ctrl+V in the textarea.",
                        "error",
                      );
                    }
                  }}
                >
                  Paste from Clipboard
                </button>
              </div>
            )}
          </section>
        </>
      )}
      {activeStep === 3 && (
        <>
          {analysis && (
            <LiveDiagnosticPanel
              analysis={analysis}
              redactedCv={redacted.text}
              role={vacancy.split(/\n/)[0] || "Target role"}
              notify={notify}
              cv={cv}
              setCv={setCv}
              language={language}
            />
          )}
          {compareMode && (
            <ComparePanel
              items={savedAnalyses}
              setAnalysis={setAnalysis}
              setVacancy={setVacancy}
            />
          )}
        </>
      )}
      {activeStep === 1 && (
        <UnifiedCvStudio
          cv={cv}
          setCv={setCv}
          notify={notify}
          language={language}
          employer={employer}
        />
      )}
      <div className="studio-nav">
        <button
          className={compareMode ? "active" : ""}
          onClick={() => setCompareMode(!compareMode)}
        >
          <Activity size={15} /> Compare target roles
        </button>
        <span>{score}/100 readiness</span>
      </div>
      {activeStep === 1 && (
        <section className="studio-bottom">
          <div>
            <span className="eyebrow">UP NEXT</span>
            <h2>Match it to a job.</h2>
            
          </div>
          <button className="primary" onClick={() => { setActiveStep(2); scrollTo(0, 0); }}>
            Add a vacancy <ChevronRight size={16} />
          </button>
        </section>
      )}
    </section>
  );
}

function ResumeBlock({ title, text }: { title: string; text: string }) {
  return (
    <section className="resume-block">
      <b>{title}</b>
      <p>{text}</p>
    </section>
  );
}
function wrapCanvas(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = String(text).split(/\s+/);
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
}
function ComparePanel({
  items,
  setAnalysis,
  setVacancy,
}: {
  items: any[];
  setAnalysis: (x: any) => void;
  setVacancy: (x: string) => void;
}) {
  const counts = new Map<string, number>();
  for (const item of items)
    for (const req of item.analysis?.requirements || [])
      if (req.status === "missing" || req.status === "weak")
        counts.set(req.text, (counts.get(req.text) || 0) + 1);
  const recurring = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return (
    <section className="compare-panel">
      <div className="compare-head">
        <div>
          <span className="eyebrow">
            <Activity size={14} /> COMPARE JOBS
          </span>
          <h2>What keeps coming up</h2>
          <p>
            {items.length} of 5 checks saved.
          </p>
        </div>
      </div>
      {items.length === 0 ? (
        <div className="empty-state">
          <FolderKanban />
          <p>Check a job to see it here.</p>
        </div>
      ) : (
        <>
          <div className="compare-summary">
            {recurring.length ? (
              recurring.slice(0, 4).map(([text, count]) => (
                <article key={text}>
                  <strong>
                    {count} / {items.length}
                  </strong>
                  <span>
                    vacancies mention <b>{text}</b> as weak or missing
                  </span>
                </article>
              ))
            ) : (
              <p>Nothing repeats yet.</p>
            )}
          </div>
          <div className="saved-role-list">
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setAnalysis(item.analysis);
                  setVacancy(item.vacancy);
                }}
              >
                <span>
                  <b>{item.role}</b>
                  <small>{new Date(item.createdAt).toLocaleString()}</small>
                </span>
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function DiagnosticPanel({
  analysis,
  redactedCv,
  role,
  notify,
}: {
  analysis: any;
  redactedCv: string;
  role: string;
  notify: (s: string, k?: "ok" | "error") => void;
}) {
  const [selected, setSelected] = useState(
    analysis.requirements?.[0]?.id || "",
  );
  const [accepted, setAccepted] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Record<string, "yes" | "no">>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [generated, setGenerated] = useState<Record<string, string>>({});
  const [shared, setShared] = useState<string | null>(null);
  const active =
    analysis.requirements?.find((x: any) => x.id === selected) ||
    analysis.requirements?.[0];
  const submitHonesty = async (req: any) => {
    try {
      const response = await fetch("/api/honesty-bullet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ skill: req.text, notes: notes[req.id] }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setGenerated((x) => ({ ...x, [req.id]: data.bullet }));
      notify("Draft bullet generated. Verify every detail before keeping it.");
    } catch (e) {
      notify(
        e instanceof Error ? e.message : "Could not create the bullet.",
        "error",
      );
    }
  };
  const copy = (text: string) =>
    navigator.clipboard
      ?.writeText(text)
      .then(() => notify("Copied to clipboard."));
  const shareCard = async (edit: any) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#f7f9fd";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#14213d";
    ctx.font = "700 34px Arial";
    ctx.fillText("CV Fit KZ", 70, 90);
    ctx.font = "600 26px Arial";
    ctx.fillText(role.slice(0, 42), 70, 160);
    ctx.fillStyle = "#a53f3f";
    ctx.font = "22px Arial";
    ctx.fillText("BEFORE", 70, 270);
    ctx.fillStyle = "#7d3434";
    wrapCanvas(
      ctx,
      edit.originalBullet || "Not evidenced in CV",
      70,
      315,
      900,
      32,
    );
    ctx.fillStyle = "#26734e";
    ctx.font = "22px Arial";
    ctx.fillText("AFTER · TRUTHFUL EDIT", 70, 560);
    ctx.fillStyle = "#e4f4e9";
    ctx.fillRect(65, 595, 950, 210);
    ctx.fillStyle = "#1e6545";
    wrapCanvas(ctx, accepted[edit.id] || edit.suggestedEdit, 90, 650, 880, 32);
    ctx.fillStyle = "#8490a5";
    ctx.font = "18px Arial";
    ctx.fillText("Anonymized peer check · verify before using", 70, 1240);
    const url = canvas.toDataURL("image/png");
    setShared(url);
    const link = document.createElement("a");
    link.download = "cv-fit-peer-check.png";
    link.href = url;
    link.click();
    notify("Peer Check PNG downloaded.");
  };
  return (
    <section className="diagnostic">
      <div className="diagnostic-head">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={14} /> RESULTS
          </span>
          <h2>Here’s how you match.</h2>
          <button
            className="secondary brief-button"
            onClick={() =>
              exportCareerBrief(role, analysis)
                .then(() => notify("Career Centre Brief PDF downloaded."))
                .catch(() => notify("Could not create the PDF.", "error"))
            }
          >
            <Download size={14} /> Export Career Centre Brief (PDF)
          </button>
          <p>
            
            <b>
              {analysis.demoMode
                ? "Demo mode"
                : `Live Analysis (${analysis.provider === "groq" ? "Groq" : "Gemini"})`}
            </b>
          </p>
        </div>
        {analysis.realityCheck?.flagged && (
          <div className="reality-flag">
            <span>⚠ Vacancy reality check</span>
            <p>{analysis.realityCheck.message}</p>
          </div>
        )}
      </div>
      <div className="evidence-grid">
        <div className="requirements-list">
          <div className="evidence-title">
            VACANCY REQUIREMENTS{" "}
            <span>
              {analysis.summary?.strong || 0} strong ·{" "}
              {analysis.summary?.weak || 0} weak ·{" "}
              {analysis.summary?.missing || 0} missing
            </span>
          </div>
          {(analysis.requirements || []).map((req: any) => (
            <button
              className={
                "requirement-card " + (selected === req.id ? "selected" : "")
              }
              key={req.id}
              onClick={() => setSelected(req.id)}
            >
              <span className={"req-dot " + req.status} />
              <span>
                <b>{req.text}</b>

              </span>
              <ChevronRight size={15} />
            </button>
          ))}
        </div>
        <div className="cv-evidence">
          <div className="evidence-title">
            REDACTED CV TEXT <span>source text</span>
          </div>
          <pre>
            {active?.evidenceQuote ? (
              <>
                {redactedCv.slice(
                  0,
                  Math.max(0, redactedCv.indexOf(active.evidenceQuote)),
                )}
                <mark>{active.evidenceQuote}</mark>
                {redactedCv.slice(
                  redactedCv.indexOf(active.evidenceQuote) +
                    active.evidenceQuote.length,
                )}
              </>
            ) : (
              redactedCv
            )}
          </pre>
          {active && (
            <div className="explanation">
              <b>{active.text}</b>
              <p>{active.reason}</p>
              <small>From the job: “{active.vacancyQuote}”</small>
            </div>
          )}
        </div>
      </div>
      <div className="diff-section">
        <div className="evidence-title">
          TOP IMPACT EDITS <span>grounded in your source text</span>
        </div>
        <div className="diff-grid">
          {(analysis.topEdits || []).slice(0, 3).map((edit: any) => (
            <article className="diff-card" key={edit.id}>
              <span className="diff-label">ORIGINAL BULLET</span>
              <p className="original">{edit.originalBullet}</p>
              <span className="diff-label">TRY THIS</span>
              <p className="suggested">
                {accepted[edit.id] || edit.suggestedEdit}
              </p>
              <p className="why">
                <b>Why:</b> {edit.why}
              </p>
              <div>
                <button
                  className="secondary"
                  onClick={() => copy(edit.suggestedEdit)}
                >
                  <Copy size={13} /> Copy edit
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    setAccepted((x) => ({
                      ...x,
                      [edit.id]: edit.suggestedEdit,
                    }));
                    notify("Edit accepted into your working draft.");
                  }}
                >
                  {accepted[edit.id] ? "Accepted" : "Accept into draft"}
                </button>
                <button className="secondary" onClick={() => shareCard(edit)}>
                  Share for Peer Check
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="honesty-section">
        <div className="evidence-title">
          HONESTY GUARD <span>for missing requirements</span>
        </div>
        {(analysis.requirements || [])
          .filter((r: any) => r.status === "missing")
          .map((req: any) => (
            <article className="honesty-card" key={req.id}>
              <div>
                <b>
                  Did you ever use {req.text} in coursework, a lab, hackathon,
                  or personal project?
                </b>
                <p>
                  We only use what you tell us. Nothing made up.
                </p>
              </div>
              {!answers[req.id] && (
                <div className="honesty-actions">
                  <button
                    className="secondary"
                    onClick={() =>
                      setAnswers((x) => ({ ...x, [req.id]: "yes" }))
                    }
                  >
                    Yes, I have an example
                  </button>
                  <button
                    className="secondary"
                    onClick={() =>
                      setAnswers((x) => ({ ...x, [req.id]: "no" }))
                    }
                  >
                    No, this is a gap
                  </button>
                </div>
              )}
              {answers[req.id] === "yes" && (
                <div className="honesty-input">
                  <textarea
                    value={notes[req.id] || ""}
                    onChange={(e) =>
                      setNotes((x) => ({ ...x, [req.id]: e.target.value }))
                    }
                    placeholder="Write rough notes: where you used it and what you did…"
                  />
                  <button
                    className="primary"
                    onClick={() => submitHonesty(req)}
                    disabled={!notes[req.id]?.trim()}
                  >
                    Make truthful bullet
                  </button>
                  {generated[req.id] && (
                    <p className="generated-bullet">{generated[req.id]}</p>
                  )}
                </div>
              )}
              {answers[req.id] === "no" && (
                <div className="gap-tip">
                  <b>Honest cover letter tip</b>
                  <p>
                    You can acknowledge that {req.text} is not yet evidenced in
                    your CV. Emphasize adjacent projects you do have and your
                    plan to learn the missing area, without claiming experience
                    you do not have.
                  </p>
                </div>
              )}
            </article>
          ))}
      </div>
    </section>
  );
}
