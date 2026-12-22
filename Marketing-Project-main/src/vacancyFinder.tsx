import { useEffect, useMemo, useRef, useState } from "react";
import {
  Briefcase,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from "lucide-react";
import "./vacancyFinder.css";

export type HhVacancy = {
  id: string;
  title: string;
  company: string;
  logo: string;
  city: string;
  salary: { from: number | null; to: number | null; currency: string } | null;
  url: string;
  experience: string;
  workFormats: string[];
  employment: string;
  publishedAt: string;
  snippet: string;
  internship: boolean;
};

const CITIES: Array<[string, string]> = [
  ["40", "All Kazakhstan"],
  ["160", "Almaty"],
  ["159", "Astana"],
  ["205", "Shymkent"],
  ["177", "Karaganda"],
  ["154", "Aktobe"],
  ["153", "Atyrau"],
  ["152", "Aktau"],
  ["181", "Pavlodar"],
  ["194", "Oskemen"],
];
const EXPERIENCE: Array<[string, string]> = [
  ["", "Any"],
  ["noExperience", "No experience"],
  ["between1And3", "1–3 years"],
  ["between3And6", "3–6 years"],
  ["moreThan6", "6+ years"],
];
const FORMATS: Array<[string, string]> = [
  ["", "Any"],
  ["REMOTE", "Remote"],
  ["HYBRID", "Hybrid"],
  ["ON_SITE", "On-site"],
];
const EMPLOYMENT: Array<[string, string]> = [
  ["", "Any"],
  ["FULL", "Full-time"],
  ["PART", "Part-time"],
  ["PROJECT", "Project"],
];
const PERIODS: Array<[string, string]> = [
  ["", "Any time"],
  ["1", "Today"],
  ["3", "3 days"],
  ["7", "Week"],
  ["30", "Month"],
];
const EXP_LABEL: Record<string, string> = {
  noExperience: "No experience",
  between1And3: "1–3 years",
  between3And6: "3–6 years",
  moreThan6: "6+ years",
};
const FORMAT_LABEL: Record<string, string> = { REMOTE: "Remote", HYBRID: "Hybrid", ON_SITE: "On-site" };

// Skills we look for in the CV and in vacancy titles.
const SKILLS: Array<[string, RegExp]> = [
  ["Java", /\bjava\b(?!\s*script)/i],
  ["Spring", /\bspring\b/i],
  ["Python", /\bpython\b/i],
  ["Django", /\bdjango\b/i],
  ["FastAPI", /\bfastapi\b/i],
  ["JavaScript", /\bjavascript\b|\bjs\b/i],
  ["TypeScript", /\btypescript\b/i],
  ["React", /\breact\b/i],
  ["Vue", /\bvue\b/i],
  ["Angular", /\bangular\b/i],
  ["Node.js", /\bnode(\.js)?\b/i],
  ["Go", /\bgolang\b|\bgo\b(?=\s*\(|,|\s+developer|\s+разработчик)/i],
  ["C#", /c#|\.net\b/i],
  ["C++", /c\+\+/i],
  ["PHP", /\bphp\b/i],
  ["Kotlin", /\bkotlin\b/i],
  ["Swift", /\bswift\b|\bios\b/i],
  ["Flutter", /\bflutter\b/i],
  ["Android", /\bandroid\b/i],
  ["SQL", /\bsql\b|postgres|mysql/i],
  ["Docker", /\bdocker\b/i],
  ["DevOps", /\bdevops\b|kubernetes/i],
  ["QA", /\bqa\b|тестиров|tester|selenium|playwright/i],
  ["Data", /\bdata\b|аналитик данных|data analyst|power bi|tableau/i],
  ["ML / AI", /\bml\b|machine learning|\bai\b|\bllm\b|\brag\b|нейросет/i],
  ["Figma / UI", /figma|\bui\b|\bux\b|дизайн/i],
  ["1C", /\b1[сc]\b/i],
  ["Marketing", /marketing|маркетинг|\bsmm\b|\bseo\b/i],
  ["Excel", /\bexcel\b/i],
];
const ROLES: Array<[string, RegExp]> = [
  ["Frontend", /front-?end|фронтенд/i],
  ["Backend", /back-?end|бэкенд|бекенд/i],
  ["Fullstack", /full-?stack|фулстек/i],
  ["Data analyst", /data analyst|аналитик/i],
  ["QA", /\bqa\b|тестировщик/i],
  ["Designer", /designer|дизайнер/i],
];

const skillsIn = (text: string) => SKILLS.filter(([, re]) => re.test(text)).map(([name]) => name);
const isJunior = (cv: string) =>
  /student|студент|expected 20\d\d|intern|стаж[её]р|trainee|junior|bachelor|бакалавр|university|университет/i.test(cv) &&
  !/\b([3-9]|\d{2})\+?\s*(years|лет|года)\b/i.test(cv);

// A rough fit from the title (and snippet when the hh API gives one) against the CV.
function fitOf(v: HhVacancy, cvSkills: string[], junior: boolean) {
  const text = `${v.title} ${v.snippet}`;
  const matched = skillsIn(text).filter((s) => cvSkills.includes(s));
  let score = matched.length >= 3 ? 90 : matched.length === 2 ? 80 : matched.length === 1 ? 65 : 30;
  if (/developer|разработчик|engineer|инженер|программист/i.test(text) && matched.length === 0 && cvSkills.length) score = 40;
  if (junior) {
    if (v.experience === "noExperience" || v.internship || /intern|стаж|junior|trainee|джун/i.test(v.title)) score += 10;
    if (v.experience === "between3And6") score -= 25;
    if (v.experience === "moreThan6") score -= 40;
    if (/senior|lead|head|руководител|сеньор|лид/i.test(v.title)) score -= 20;
  }
  return { score: Math.max(5, Math.min(99, score)), matched };
}

const money = (s: HhVacancy["salary"]) => {
  if (!s) return "";
  const cur = s.currency === "KZT" ? "₸" : s.currency === "USD" ? "$" : s.currency === "EUR" ? "€" : s.currency === "RUR" ? "₽" : s.currency;
  const f = (n: number) => n.toLocaleString("ru-RU");
  if (s.from && s.to) return `${f(s.from)}–${f(s.to)} ${cur}`;
  if (s.from) return `from ${f(s.from)} ${cur}`;
  if (s.to) return `up to ${f(s.to)} ${cur}`;
  return "";
};
const ago = (iso: string) => {
  const t = Date.parse(iso);
  if (!t) return "";
  const days = Math.floor((Date.now() - t) / 86400000);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`;
};

export function VacancyFinder({
  cv,
  onUse,
  onCheck,
  busyId,
}: {
  cv: string;
  onUse: (v: HhVacancy) => void;
  onCheck: (v: HhVacancy) => void;
  busyId: string | null;
}) {
  const cvSkills = useMemo(() => skillsIn(cv), [cv]);
  const junior = useMemo(() => isJunior(cv), [cv]);
  const suggestions = useMemo(() => {
    const roles = ROLES.filter(([, re]) => re.test(cv)).map(([n]) => n);
    return [...new Set([...roles, ...cvSkills])].slice(0, 7);
  }, [cv, cvSkills]);

  // Start from the strongest skill in the CV (more results than a role word).
  const [text, setText] = useState(cvSkills[0] || suggestions[0] || "");
  const [area, setArea] = useState("40");
  const [experience, setExperience] = useState(junior ? "noExperience" : "");
  const [workFormat, setWorkFormat] = useState("");
  const [employment, setEmployment] = useState("");
  const [period, setPeriod] = useState("");
  const [salary, setSalary] = useState("");
  const [onlyWithSalary, setOnlyWithSalary] = useState(false);
  const [sort, setSort] = useState<"best" | "publication_time" | "salary_desc">("best");
  const [showFilters, setShowFilters] = useState(true);

  const [items, setItems] = useState<HhVacancy[]>([]);
  const [found, setFound] = useState(0);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  const load = async (nextPage = 0) => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/search-vacancies", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text,
          area,
          experience,
          workFormat,
          employment,
          period,
          salary: Number(salary) || 0,
          onlyWithSalary,
          orderBy: sort === "best" ? "relevance" : sort,
          page: nextPage,
        }),
      });
      const data = await response.json();
      if (id !== requestId.current) return;
      if (!response.ok) throw new Error(data.error || "Could not load vacancies.");
      setItems((old) => (nextPage === 0 ? data.items : [...old, ...data.items]));
      setFound(data.found);
      setPages(data.pages);
      setPage(nextPage);
      setSource(data.source);
    } catch (e) {
      if (id === requestId.current) setError(e instanceof Error ? e.message : "Could not load vacancies.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  // Search again shortly after any filter changes.
  useEffect(() => {
    const t = window.setTimeout(() => load(0), 450);
    return () => window.clearTimeout(t);
  }, [text, area, experience, workFormat, employment, period, salary, onlyWithSalary, sort]);

  const scored = useMemo(() => {
    const list = items.map((v) => ({ v, fit: fitOf(v, cvSkills, junior) }));
    return sort === "best" ? [...list].sort((a, b) => b.fit.score - a.fit.score) : list;
  }, [items, cvSkills, junior, sort]);
  const activeFilters = [experience, workFormat, employment, period, salary, onlyWithSalary ? "y" : "", area !== "40" ? area : ""].filter(Boolean).length;

  const seg = (value: string, set: (v: string) => void, options: Array<[string, string]>) => (
    <div className="vf-seg">
      {options.map(([v, label]) => (
        <button key={v || "any"} className={value === v ? "on" : ""} onClick={() => set(v)}>
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <section className="vf">
      <div className="vf-head">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} /> JOBS FOR YOU
          </span>
          <h2>Pick a real vacancy</h2>
        </div>
        <span className="vf-live">
          <i /> Live from hh.kz
        </span>
      </div>

      <div className="vf-search">
        <Search size={18} />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Job title or skill, e.g. Java developer"
          aria-label="Search vacancies"
        />
        <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="City">
          {CITIES.map(([id, name]) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>
        <button className={`vf-filter-btn ${showFilters ? "on" : ""}`} onClick={() => setShowFilters(!showFilters)}>
          <SlidersHorizontal size={16} /> Filters {activeFilters > 0 && <b>{activeFilters}</b>}
        </button>
      </div>

      {suggestions.length > 0 && (
        <div className="vf-suggest">
          <span>From your CV:</span>
          {suggestions.map((s) => (
            <button key={s} className={text === s ? "on" : ""} onClick={() => setText(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      {showFilters && (
        <div className="vf-filters">
          <div className="vf-field">
            <span>Experience</span>
            {seg(experience, setExperience, EXPERIENCE)}
          </div>
          <div className="vf-field">
            <span>Work format</span>
            {seg(workFormat, setWorkFormat, FORMATS)}
          </div>
          <div className="vf-field">
            <span>Employment</span>
            {seg(employment, setEmployment, EMPLOYMENT)}
          </div>
          <div className="vf-field">
            <span>Posted</span>
            {seg(period, setPeriod, PERIODS)}
          </div>
          <div className="vf-field vf-salary">
            <span>Salary from</span>
            <div>
              <input
                inputMode="numeric"
                value={salary}
                onChange={(e) => setSalary(e.target.value.replace(/\D/g, "").slice(0, 9))}
                placeholder="e.g. 300000"
              />
              <em>₸</em>
              <button className={`vf-check ${onlyWithSalary ? "on" : ""}`} onClick={() => setOnlyWithSalary(!onlyWithSalary)}>
                Only with salary
              </button>
            </div>
          </div>
          <div className="vf-field">
            <span>Sort by</span>
            {seg(sort, (v) => setSort(v as any), [
              ["best", "Best match"],
              ["publication_time", "Newest"],
              ["salary_desc", "Salary"],
            ])}
          </div>
        </div>
      )}

      <div className="vf-meta">
        <b>{loading && !items.length ? "Searching…" : `${found.toLocaleString("ru-RU")} vacancies`}</b>
        {cvSkills.length > 0 && <span>Matched against your skills: {cvSkills.slice(0, 6).join(", ")}</span>}
      </div>

      {error && <p className="vf-error">{error}</p>}

      <div className={`vf-list ${loading ? "loading" : ""}`}>
        {scored.map(({ v, fit }) => {
          const level = fit.score >= 75 ? "high" : fit.score >= 50 ? "mid" : "low";
          return (
            <article key={v.id} className="vf-card">
              <div className="vf-card-top">
                <div className="vf-logo">
                  {v.logo ? <img src={v.logo} alt="" loading="lazy" /> : <Briefcase size={20} />}
                </div>
                <div className="vf-title">
                  <h3>{v.title}</h3>
                  <p>{v.company}</p>
                </div>
                <div className={`vf-fit ${level}`} title="Rough match from the job title and your CV skills">
                  <b>{fit.score}%</b>
                  <span>{level === "high" ? "Great fit" : level === "mid" ? "Good fit" : "Stretch"}</span>
                </div>
              </div>
              <div className="vf-tags">
                {money(v.salary) && (
                  <span className="money"><Wallet size={13} /> {money(v.salary)}</span>
                )}
                <span><MapPin size={13} /> {v.city}</span>
                {v.experience && <span>{EXP_LABEL[v.experience] || v.experience}</span>}
                {v.workFormats.map((f) => (
                  <span key={f} className={f === "REMOTE" ? "remote" : ""}>{FORMAT_LABEL[f] || f}</span>
                ))}
                {v.internship && <span>Internship</span>}
                {v.publishedAt && <span><Clock size={13} /> {ago(v.publishedAt)}</span>}
              </div>
              {v.snippet && <p className="vf-snippet">{v.snippet}</p>}
              {fit.matched.length > 0 && (
                <div className="vf-matched">
                  {fit.matched.map((s) => (
                    <i key={s}>✓ {s}</i>
                  ))}
                </div>
              )}
              <div className="vf-actions">
                <button className="vf-primary" disabled={!!busyId} onClick={() => onCheck(v)}>
                  {busyId === v.id ? <Loader2 size={15} className="vf-spin" /> : <Sparkles size={15} />}
                  {busyId === v.id ? "Checking…" : "Check my fit"}
                </button>
                <button className="vf-ghost" disabled={!!busyId} onClick={() => onUse(v)}>
                  Use this vacancy
                </button>
                <a className="vf-link" href={v.url} target="_blank" rel="noreferrer">
                  hh.kz <ExternalLink size={13} />
                </a>
              </div>
            </article>
          );
        })}
        {loading && !items.length &&
          [0, 1, 2, 3].map((i) => <div key={i} className="vf-card vf-skeleton" />)}
      </div>

      {!loading && !error && items.length === 0 && (
        <p className="vf-empty">No vacancies found. Try fewer filters or another keyword.</p>
      )}
      {page + 1 < pages && items.length > 0 && (
        <button className="vf-more" disabled={loading} onClick={() => load(page + 1)}>
          {loading ? "Loading…" : "Show more"}
        </button>
      )}
      {source === "web" && <p className="vf-note">Read from hh.kz’s public search page.</p>}
    </section>
  );
}
