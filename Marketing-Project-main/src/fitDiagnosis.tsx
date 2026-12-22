import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Lightbulb,
  Maximize2,
  MessageCircle,
  Minimize2,
  Target,
  Check,
  CheckCircle2,
  CircleDashed,
  Copy,
  Download,
  Highlighter,
  LockKeyhole,
  Sparkles,
  Star,
  TrendingUp,
  Undo2,
  Wand2,
  X,
} from "lucide-react";
import { exportCareerBrief } from "./pdf";
import "./fitDiagnosis.css";

type Status = "strong" | "weak" | "missing" | "added";
type Mode = "direct" | "transferable" | "gap_kit";

const STATUS: Record<Status, { label: string; color: string; icon: any }> = {
  strong: { label: "Strong", color: "#0aac23", icon: CheckCircle2 },
  weak: { label: "Weak", color: "#fbb315", icon: AlertTriangle },
  missing: { label: "Missing", color: "#dc3c3d", icon: CircleDashed },
  added: { label: "Added", color: "#3157d5", icon: Sparkles },
};

const CATEGORIES: Array<[string, RegExp]> = [
  ["Languages", /english|russian|kazakh|ielts|toefl|\b[abc][12]\b|язык|англ|русск|казах|қазақ/i],
  ["Soft skills", /team|communicat|leader|present|collaborat|problem|responsib|attention|stakeholder|коммуник|команд|ответствен/i],
  ["Experience", /\d+\+?\s*(years?|лет|год)|degree|bachelor|master|graduat|diploma|высшее|образован|университет/i],
  ["Tools", /git|jira|figma|docker|excel|postman|ci\/cd|kubernetes|aws|azure|gcp|linux|confluence|notion|1c|power ?bi|tableau/i],
];
const categoryOf = (text: string) =>
  CATEGORIES.find(([, re]) => re.test(text))?.[0] || "Core skills";

const STOP = new Set(
  "and or the with for from into using use of to in on a an be is are as at by experience knowledge basic basics strong good understanding ability skills skill work working years year junior senior middle team requirements required plus nice have will responsive automated automation testing excellent solid proven familiarity familiar hands-on confident fluent advanced web applications application development interfaces".split(
    " ",
  ),
);
const keywordsFrom = (texts: string[]) => {
  const found = new Map<string, string>();
  for (const t of texts) {
    for (const raw of t.match(/[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі][\w.+#/-]*/g) || []) {
      const word = raw.replace(/[.,/-]+$/, "");
      const key = word.toLowerCase();
      const techy = /[A-Z]/.test(word.slice(0, 1)) || /[.+#\d]/.test(word);
      if (word.length < 2 || STOP.has(key) || !techy) continue;
      if (!found.has(key)) found.set(key, word);
    }
  }
  return [...found.values()].slice(0, 24);
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pct = (n: number) => Math.round(n * 100);

/* ---------------- charts ---------------- */

function ScoreRing({ value, label }: { value: number; label: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = value >= 75 ? STATUS.strong.color : value >= 50 ? STATUS.weak.color : STATUS.missing.color;
  return (
    <div className="fd-ring" role="img" aria-label={`${label}: ${value}%`}>
      <svg viewBox="0 0 128 128">
        <circle cx="64" cy="64" r={r} className="fd-ring-track" />
        <circle
          cx="64"
          cy="64"
          r={r}
          stroke={color}
          strokeDasharray={`${(value / 100) * c} ${c}`}
          className="fd-ring-value"
        />
      </svg>
      <div>
        <strong>{value}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

function StatusBar({ counts, total }: { counts: Record<Status, number>; total: number }) {
  const order: Status[] = ["strong", "added", "weak", "missing"];
  return (
    <>
      <div className="fd-stack" role="img" aria-label="Requirements by status">
        {order
          .filter((s) => counts[s] > 0)
          .map((s) => (
            <i
              key={s}
              style={{ flexGrow: counts[s], background: STATUS[s].color }}
              data-tip={`${STATUS[s].label}: ${counts[s]} of ${total}`}
            />
          ))}
      </div>
      <ul className="fd-legend">
        {order.map((s) => {
          const Icon = STATUS[s].icon;
          return (
            <li key={s}>
              <Icon size={14} color={STATUS[s].color} />
              <span>{STATUS[s].label}</span>
              <b>{counts[s]}</b>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function CategoryBars({ rows }: { rows: Array<{ name: string; score: number; n: number }> }) {
  return (
    <div className="fd-cats">
      {rows.map((r) => (
        <div key={r.name} className="fd-cat" data-tip={`${r.name}: ${r.score}% across ${r.n} requirement${r.n === 1 ? "" : "s"}`}>
          <span>{r.name}</span>
          <div className="fd-cat-track">
            <i style={{ width: `${Math.max(r.score, 3)}%` }} />
          </div>
          <b>{r.score}%</b>
        </div>
      ))}
    </div>
  );
}

function Projection({ now, weakFixed, allFixed }: { now: number; weakFixed: number; allFixed: number }) {
  const rows = [
    ["Today", now],
    ["Fix weak ones", weakFixed],
    ["Fix every gap", allFixed],
  ] as const;
  return (
    <div className="fd-proj">
      {rows.map(([name, v], i) => (
        <div key={name} className="fd-cat" data-tip={`${name}: ${v}%`}>
          <span>{name}</span>
          <div className="fd-cat-track">
            <i className={i === 0 ? "now" : "future"} style={{ width: `${Math.max(v, 3)}%` }} />
          </div>
          <b>{v}%</b>
        </div>
      ))}
      <p className="fd-proj-gain">
        <TrendingUp size={15} /> Up to <b>+{allFixed - now}</b> points
      </p>
    </div>
  );
}

function Locked({ isPro, onUnlock, title, children }: { isPro: boolean; onUnlock: () => void; title: string; children: any }) {
  if (isPro) return children;
  return (
    <div className="fd-locked">
      <div className="fd-locked-preview" aria-hidden="true">
        {children}
      </div>
      <div className="fd-locked-overlay">
        <LockKeyhole size={18} />
        <b>{title}</b>
        <button onClick={onUnlock}>Unlock Detailed</button>
      </div>
    </div>
  );
}

/* ---------------- CV document ---------------- */

const HEADINGS = [
  "ТЕХНИЧЕСКИЕ НАВЫКИ", "КЛЮЧЕВЫЕ НАВЫКИ", "ОПЫТ РАБОТЫ", "ОПЫТ", "ОБРАЗОВАНИЕ", "НАВЫКИ", "ПРОЕКТЫ",
  "ЯЗЫКИ", "О СЕБЕ", "ДОСТИЖЕНИЯ", "СЕРТИФИКАТЫ", "КУРСЫ", "КОНТАКТЫ",
  "ЖҰМЫС ТӘЖІРИБЕСІ", "ТӘЖІРИБЕ", "БІЛІМ", "ДАҒДЫЛАР", "ЖОБАЛАР",
  "EXPERIENCE & PROJECTS", "WORK EXPERIENCE", "PROFESSIONAL EXPERIENCE", "EXPERIENCE", "EDUCATION",
  "TECHNICAL SKILLS", "SKILLS", "PROJECTS", "SUMMARY", "PROFILE", "ABOUT ME", "LANGUAGES",
  "CERTIFICATIONS", "CERTIFICATES", "ACHIEVEMENTS", "AWARDS", "COURSES",
];
const HEADING_RE = new RegExp(
  `(^|[\\s.;:])(${HEADINGS.map(escapeRe).join("|")})(?=\\s|$)`,
  "g",
);

// PDF import often loses line breaks. Put sections, bullets and "Label: ..." lists back on their own lines.
function reflow(raw: string) {
  let t = raw.replace(/\r/g, "");
  t = t.replace(HEADING_RE, (_, pre, h) => `${pre.trim() ? pre : ""}\n\n${h}\n`);
  t = t.replace(/\s*[•●▪]\s*/g, "\n• ");
  t = t
    .split("\n")
    .map((line) =>
      line.length > 140
        ? // "Label:" or "Two words:" where the second word is lowercase ("Базы данных:", "Soft skills:").
          // Not after "/", "&" or ",", so "Python / FastAPI:" in a sentence stays put.
          line.replace(
            /(?<![/&,])\s(?=[A-ZА-ЯЁӘҒҚҢӨҰҮҺІ][\p{L}()+#.-]*(?: [a-zа-яёәғқңөұүһі][\p{L}()+#.-]*)?:\s)/gu,
            "\n",
          )
        : line,
    )
    .join("\n");
  return t.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

type Range = { start: number; end: number; status: Status; active: boolean };
function findRanges(doc: string, items: Array<{ quote: string; status: Status; active: boolean }>) {
  const out: Range[] = [];
  for (const it of items) {
    const words = it.quote.replace(/^[•\-*]\s*/, "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    // Whitespace-tolerant, so a quote still matches after line breaks were changed.
    const m = new RegExp(words.map(escapeRe).join("[\\s•]+"), "i").exec(doc);
    if (m) out.push({ start: m.index, end: m.index + m[0].length, status: it.status, active: it.active });
  }
  // Active highlight wins where marks overlap.
  return out.sort((a, b) => Number(a.active) - Number(b.active));
}

function CvDocument({
  text,
  activeQuote,
  highlights,
  showAll,
  expanded,
}: {
  text: string;
  activeQuote?: string;
  highlights: Array<{ quote: string; status: Status }>;
  showAll: boolean;
  expanded: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const doc = useMemo(() => reflow(text || ""), [text]);
  const ranges = useMemo(
    () =>
      findRanges(
        doc,
        highlights
          .filter((h) => h.quote && (showAll || h.quote === activeQuote))
          .map((h) => ({ ...h, active: h.quote === activeQuote })),
      ),
    [doc, highlights, showAll, activeQuote],
  );
  useEffect(() => {
    // Scroll only the CV box, never the page.
    const box = ref.current;
    const mark = box?.querySelector<HTMLElement>(".fd-mark.active");
    if (!box || !mark) return;
    const top = mark.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3), behavior: "smooth" });
  }, [activeQuote, expanded]);

  const statusAt = (i: number) => {
    let hit: Range | undefined;
    for (const r of ranges) if (i >= r.start && i < r.end) hit = r;
    return hit;
  };
  const paint = (line: string, offset: number) => {
    const parts: any[] = [];
    let buf = "";
    let cur: Range | undefined;
    const flush = (key: number) => {
      if (!buf) return;
      parts.push(
        cur ? (
          <mark key={key} className={`fd-mark ${cur.status} ${cur.active ? "active" : ""}`}>
            {buf}
          </mark>
        ) : (
          buf
        ),
      );
      buf = "";
    };
    for (let i = 0; i < line.length; i++) {
      const r = statusAt(offset + i);
      if (r !== cur) {
        flush(i);
        cur = r;
      }
      buf += line[i];
    }
    flush(line.length);
    return parts;
  };

  let offset = 0;
  let first = true;
  return (
    <div className={`fd-doc ${expanded ? "expanded" : ""}`} ref={ref}>
      {doc.split("\n").map((line, i) => {
        const start = offset;
        offset += line.length + 1;
        const t = line.trim();
        const lead = line.length - line.trimStart().length;
        if (!t) return <div key={i} className="fd-doc-gap" />;
        if (first) {
          first = false;
          // A short first line is the name; a long one is a summary sentence.
          if (t.length <= 60) return <h4 key={i} className="fd-doc-name">{paint(t, start + lead)}</h4>;
        }
        if (HEADINGS.includes(t.toUpperCase()) || (/^[A-ZА-ЯЁӘҒҚҢӨҰҮҺІ0-9 &/·-]{3,}$/.test(t) && t.length < 40))
          return <h5 key={i}>{t}</h5>;
        if (/^[•\-*▪●]\s*/.test(t)) {
          const body = t.replace(/^[•\-*▪●]\s*/, "");
          return (
            <p key={i} className="fd-doc-bullet">
              {paint(body, start + lead + (t.length - body.length))}
            </p>
          );
        }
        const label = /^([^:]{2,30}):\s/.exec(t);
        if (label)
          return (
            <p key={i} className="fd-doc-row">
              <b>{label[1]}:</b> {paint(t.slice(label[0].length), start + lead + label[0].length)}
            </p>
          );
        return <p key={i}>{paint(t, start + lead)}</p>;
      })}
    </div>
  );
}

/* ---------------- panel ---------------- */

export function LiveDiagnosticPanel({
  analysis,
  redactedCv,
  role,
  notify,
  cv,
  setCv,
  language,
}: {
  analysis: any;
  redactedCv: string;
  role: string;
  notify: (s: string, k?: "ok" | "error") => void;
  cv: string;
  setCv: (s: string) => void;
  language: string;
}) {
  const reqs: any[] = analysis.requirements || [];
  const [tier, setTier] = useState<"free" | "detailed">("free");
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [selected, setSelected] = useState(reqs[0]?.id || "");
  const [showAll, setShowAll] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [mode, setMode] = useState<Record<string, Mode>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [adjacent, setAdjacent] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState<string | null>(null);
  const [added, setAdded] = useState<Record<string, { previous: string }>>({});
  const [rating, setRating] = useState<number | null>(null);

  const isPro = tier === "detailed";
  const unlock = () => {
    setTier("detailed");
    notify("Detailed report unlocked (demo, no payment).");
  };
  const statusFor = (r: any): Status => (added[r.id] ? "added" : r.status);
  const active = reqs.find((r) => r.id === selected) || reqs[0];

  /* ---- numbers for the charts ---- */
  const counts = useMemo(() => {
    const c: Record<Status, number> = { strong: 0, weak: 0, missing: 0, added: 0 };
    reqs.forEach((r) => c[statusFor(r)]++);
    return c;
  }, [reqs, added]);
  const total = reqs.length || 1;
  const scoreOf = (strong: number, weak: number) => pct((strong + weak * 0.5) / total);
  const score = scoreOf(counts.strong + counts.added, counts.weak);
  const weakFixed = scoreOf(counts.strong + counts.added + counts.weak, 0);
  const categories = useMemo(() => {
    const groups = new Map<string, any[]>();
    reqs.forEach((r) => {
      const k = categoryOf(r.text);
      groups.set(k, [...(groups.get(k) || []), r]);
    });
    return [...groups.entries()]
      .map(([name, items]) => {
        const strong = items.filter((r) => ["strong", "added"].includes(statusFor(r))).length;
        const weak = items.filter((r) => statusFor(r) === "weak").length;
        return { name, n: items.length, score: pct((strong + weak * 0.5) / items.length) };
      })
      .sort((a, b) => b.n - a.n);
  }, [reqs, added]);
  const keywords = useMemo(() => {
    const lower = (cv || "").toLowerCase();
    return keywordsFrom(reqs.map((r) => r.text)).map((k) => ({
      word: k,
      found: new RegExp(`(^|[^\\w])${escapeRe(k.toLowerCase())}([^\\w]|$)`).test(lower),
    }));
  }, [reqs, cv]);
  const gaps = reqs.filter((r) => ["missing", "weak"].includes(statusFor(r)));
  const visible = filter === "all" ? reqs : reqs.filter((r) => statusFor(r) === filter);
  const highlights = reqs
    .filter((r) => r.evidenceQuote)
    .map((r) => ({ quote: r.evidenceQuote, status: statusFor(r) }));
  const edits: any[] = analysis.topEdits || [];

  /* ---- actions ---- */
  const addToCv = (id: string, bullet: string, skill: string) => {
    const clean = bullet.replace(/^[-•]\s*/, "").trim();
    if (!clean) return;
    let next = cv;
    if (skill && !new RegExp(`\\b${escapeRe(skill)}\\b`, "i").test(cv))
      next = /^SKILLS\s*$/im.test(next)
        ? next.replace(/^(SKILLS\s*)$/im, `$1\n${skill}`)
        : `${next}\n\nSKILLS\n${skill}`;
    if (!next.toLowerCase().includes(clean.toLowerCase()))
      next = /^(EXPERIENCE(?: & PROJECTS)?\s*)$/im.test(next)
        ? next.replace(/^(EXPERIENCE(?: & PROJECTS)?\s*)$/im, `$1\n• ${clean}`)
        : `${next}\n\nEXPERIENCE & PROJECTS\n• ${clean}`;
    setAdded((x) => ({ ...x, [id]: { previous: cv } }));
    setCv(next);
    setOpenId(null);
    notify("Added to your CV.");
  };
  const undo = (id: string) => {
    const item = added[id];
    if (!item) return;
    setCv(item.previous);
    setAdded((x) => {
      const n = { ...x };
      delete n[id];
      return n;
    });
    notify("Undone.");
  };
  const generate = async (req: any) => {
    const m = mode[req.id] || "direct";
    if (m !== "gap_kit" && !notes[req.id]?.trim()) {
      notify("Write a few words first.", "error");
      return;
    }
    setLoading(req.id);
    try {
      const response = await fetch("/api/honesty-bullet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          skill: req.text,
          notes: notes[req.id] || "",
          context: "",
          adjacentTool: adjacent[req.id] || "",
          mode: m,
          language: language || "EN",
          cvStrengths: cv.slice(0, 1600),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not write a suggestion.");
      setResult((x) => ({ ...x, [req.id]: data }));
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not write a suggestion.", "error");
    } finally {
      setLoading(null);
    }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([cv], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "cv-fit-kz-tailored-cv.txt";
    link.click();
    URL.revokeObjectURL(url);
    notify("CV downloaded.");
  };
  const rate = (v: number) => {
    setRating(v);
    sessionStorage.setItem("nextstep.fitDiagnosisRating", String(v));
    notify("Thanks!");
  };

  /* ---- gap wizard ---- */
  // Plain function (not a component) so inputs keep focus while typing.
  const gapWizard = (req: any) => {
    const m = mode[req.id];
    const res = result[req.id];
    const step = res ? 3 : m ? 2 : 1;
    const options: Array<[Mode, string, string]> = [
      ["direct", "Yes, I’ve used it", "Turn it into a bullet"],
      ["transferable", "Something similar", "Show a related skill"],
      ["gap_kit", "Not yet", "Get honest wording"],
    ];
    return (
      <div className="fd-wizard">
        <ol className="fd-steps">
          {["Choose", "Tell us", "Use it"].map((s, i) => (
            <li key={s} className={step > i + 1 ? "done" : step === i + 1 ? "on" : ""}>
              <span>{step > i + 1 ? <Check size={12} /> : i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        <div className="fd-options">
          {options.map(([key, title, sub]) => (
            <button
              key={key}
              className={m === key ? "on" : ""}
              onClick={() => {
                setMode((x) => ({ ...x, [req.id]: key }));
                setResult((x) => ({ ...x, [req.id]: undefined }));
              }}
            >
              <b>{title}</b>
              <small>{sub}</small>
            </button>
          ))}
        </div>
        {m === "transferable" && (
          <input
            value={adjacent[req.id] || ""}
            onChange={(e) => setAdjacent((x) => ({ ...x, [req.id]: e.target.value }))}
            placeholder="Which similar tool? e.g. MySQL"
          />
        )}
        {m && m !== "gap_kit" && (
          <textarea
            value={notes[req.id] || ""}
            onChange={(e) => setNotes((x) => ({ ...x, [req.id]: e.target.value }))}
            placeholder="Where did you use it and what did you do? A few words is enough."
          />
        )}
        {m && (
          <button className="fd-go" disabled={loading === req.id} onClick={() => generate(req)}>
            <Wand2 size={15} /> {loading === req.id ? "Writing…" : m === "gap_kit" ? "Write honest answers" : "Write my bullet"}
          </button>
        )}
        {res?.bullet && (
          <div className="fd-result">
            <p>{res.bullet}</p>
            <div>
              <button className="fd-go" onClick={() => addToCv(req.id, res.bullet, res.skillKeyword || req.text)}>
                <Check size={15} /> Add to CV
              </button>
              <button className="fd-ghost" onClick={() => navigator.clipboard?.writeText(res.bullet).then(() => notify("Copied."))}>
                <Copy size={14} /> Copy
              </button>
            </div>
          </div>
        )}
        {res?.coverLetterLine && (
          <div className="fd-result">
            <small>Cover letter</small>
            <p>{res.coverLetterLine}</p>
            <small>If they ask in the interview</small>
            <p>{res.interviewAnswer}</p>
          </div>
        )}
      </div>
    );
  };

  const scoreFor = (r: any) =>
    statusFor(r) === "added"
      ? 80
      : Number.isFinite(Number(r.matchScore)) && r.matchScore !== undefined
        ? Math.round(Number(r.matchScore))
        : statusFor(r) === "strong"
          ? 85
          : statusFor(r) === "weak"
            ? 45
            : 0;
  const overview = analysis.overview || {};

  /* ---- full analysis of one requirement ---- */
  const analysisBlock = (r: any) => {
    const st = statusFor(r);
    const sc = scoreFor(r);
    return (
      <div className="fd-analysis">
        <div className="fd-meter">
          <div>
            <span>How well your CV proves it</span>
            <b>{sc}%</b>
          </div>
          <div className="fd-meter-track">
            <i style={{ width: `${Math.max(sc, 2)}%`, background: STATUS[st].color }} />
          </div>
        </div>
        <div className="fd-quotes">
          <div>
            <small>The job says</small>
            <p>“{r.vacancyQuote || r.text}”</p>
          </div>
          <div className={r.evidenceQuote ? "has" : "none"}>
            <small>Your CV says</small>
            <p>{r.evidenceQuote ? `“${r.evidenceQuote}”` : "Nothing about this yet."}</p>
          </div>
        </div>
        <section>
          <h6><Lightbulb size={15} /> Why this rating</h6>
          <p>{r.reason || "No details."}</p>
        </section>
        {r.employerExpects && (
          <section>
            <h6><Target size={15} /> What they want to see</h6>
            <p>{r.employerExpects}</p>
          </section>
        )}
        {isPro ? (
          <>
            {(r.howToImprove || r.action) && (
              <section className="fd-improve">
                <h6><TrendingUp size={15} /> How to make it stronger</h6>
                <p>{r.howToImprove || r.action}</p>
              </section>
            )}
            {r.interviewQuestion && (
              <section className="fd-interview">
                <h6><MessageCircle size={15} /> They may ask you</h6>
                <p className="fd-q">“{r.interviewQuestion}”</p>
                {r.interviewTip && <p>{r.interviewTip}</p>}
              </section>
            )}
          </>
        ) : (
          <button className="fd-more-locked" onClick={unlock}>
            <LockKeyhole size={15} />
            <span>
              <b>How to make it stronger</b> and <b>interview question</b>
            </span>
            <em>Detailed</em>
          </button>
        )}
      </div>
    );
  };

  return (
    <section className={`fd ${isPro ? "fd-pro" : "fd-free"} ${expanded ? "fd-cv-wide" : ""}`}>
      {/* ---------- header ---------- */}
      <div className="fd-head">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} /> FIT DIAGNOSIS
          </span>
          <h2>{role}</h2>
          <span className="fd-chip">
            {analysis.demoMode ? "Keyword check" : `AI · ${analysis.provider === "groq" ? "Groq" : "Gemini"}`}
          </span>
        </div>
        <div className="fd-head-actions">
          <div className="fd-tier" role="tablist" aria-label="Report type">
            <button role="tab" aria-selected={!isPro} className={!isPro ? "on" : ""} onClick={() => setTier("free")}>
              Free
            </button>
            <button role="tab" aria-selected={isPro} className={isPro ? "on pro" : "pro"} onClick={() => setTier("detailed")}>
              <Star size={13} /> Detailed · 1,000 ₸
            </button>
          </div>
          <div className="fd-head-buttons">
            <button className="fd-ghost" onClick={() => (isPro ? exportCareerBrief(role, analysis).then(() => notify("PDF downloaded.")) : unlock())}>
              {isPro ? <Download size={14} /> : <LockKeyhole size={14} />} PDF brief
            </button>
            <button className="fd-go" onClick={download}>
              <Download size={14} /> Download CV
            </button>
          </div>
        </div>
      </div>

      {analysis.realityCheck?.flagged && (
        <div className="fd-flag">
          <AlertTriangle size={16} /> {analysis.realityCheck.message}
        </div>
      )}

      {/* ---------- dashboard ---------- */}
      <div className="fd-dash">
        <article className="fd-card fd-score">
          <ScoreRing value={score} label="match" />
          <p>
            <b>{counts.strong + counts.added}</b> of {reqs.length} requirements covered
          </p>
        </article>
        <article className="fd-card">
          <h3>Breakdown</h3>
          <StatusBar counts={counts} total={reqs.length} />
        </article>
        <article className="fd-card">
          <h3>By area</h3>
          <Locked isPro={isPro} onUnlock={unlock} title="See your strong and weak areas">
            <CategoryBars rows={categories} />
          </Locked>
        </article>
        <article className="fd-card">
          <h3>Your potential</h3>
          <Locked isPro={isPro} onUnlock={unlock} title="See how far you can go">
            <Projection now={score} weakFixed={weakFixed} allFixed={100} />
          </Locked>
        </article>
      </div>

      {(overview.verdict || overview.strengths?.length || overview.risks?.length) && (
        <div className="fd-overview">
          <article className="fd-card fd-verdict">
            <h3>In short</h3>
            <p>{overview.verdict}</p>
          </article>
          <article className="fd-card fd-list good">
            <h3>What works</h3>
            <ul>
              {(overview.strengths || []).map((x: string) => (
                <li key={x}><CheckCircle2 size={16} /> {x}</li>
              ))}
            </ul>
          </article>
          <article className="fd-card fd-list risk">
            <h3>What may worry a recruiter</h3>
            <ul>
              {(overview.risks || []).map((x: string) => (
                <li key={x}><AlertTriangle size={16} /> {x}</li>
              ))}
            </ul>
          </article>
        </div>
      )}

      {/* ---------- requirements + CV ---------- */}
      <div className="fd-main">
        <div className="fd-reqs">
          <div className="fd-filters" role="tablist">
            {(["all", "strong", "weak", "missing", "added"] as const).map((f) => {
              const n = f === "all" ? reqs.length : counts[f];
              if (f === "added" && !n) return null;
              return (
                <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
                  {f !== "all" && <i style={{ background: STATUS[f].color }} />}
                  {f === "all" ? "All" : STATUS[f].label}
                  <b>{n}</b>
                </button>
              );
            })}
          </div>
          {visible.length === 0 && <p className="fd-empty">Nothing here.</p>}
          {visible.map((req) => {
            const st = statusFor(req);
            const Icon = STATUS[st].icon;
            const isGap = st === "missing" || st === "weak";
            const open = openId === req.id;
            return (
              <article key={req.id} className={`fd-req ${st} ${selected === req.id ? "selected" : ""}`}>
                <button className="fd-req-main" aria-expanded={selected === req.id} onClick={() => setSelected(selected === req.id ? "" : req.id)}>
                  <span className={`fd-pill ${st}`}>
                    <Icon size={13} /> {STATUS[st].label}
                  </span>
                  <span className="fd-req-meta">
                    {req.importance === "must" && <em className="must">Must-have</em>}
                    {req.importance === "nice" && <em>Nice to have</em>}
                    <span>{categoryOf(req.text)}</span>
                  </span>
                  <p>{req.text}</p>
                  <span className="fd-mini">
                    <span className="fd-mini-track">
                      <i style={{ width: `${Math.max(scoreFor(req), 2)}%`, background: STATUS[st].color }} />
                    </span>
                    <b>{scoreFor(req)}%</b>
                    <ChevronDown size={16} className="fd-chev" />
                  </span>
                </button>
                {selected === req.id && analysisBlock(req)}
                {isGap && (
                  <div className="fd-req-actions">
                    <button
                      className={`fd-fix ${isPro ? "" : "locked"} ${open ? "open" : ""}`}
                      onClick={() => {
                        if (!isPro) return unlock();
                        setSelected(req.id);
                        setOpenId(open ? null : req.id);
                      }}
                    >
                      {!isPro ? <LockKeyhole size={14} /> : open ? <X size={14} /> : <Wand2 size={14} />}
                      {open ? "Close" : "Fix this gap"}
                      {!isPro && <em>Detailed</em>}
                    </button>
                  </div>
                )}
                {st === "added" && (
                  <div className="fd-req-actions">
                    <button className="fd-ghost" onClick={() => undo(req.id)}>
                      <Undo2 size={14} /> Undo
                    </button>
                  </div>
                )}
                {isPro && open && gapWizard(req)}
              </article>
            );
          })}
        </div>

        <aside className="fd-cv">
          <div className="fd-cv-head">
            <div>
              <b>Your CV</b>
              <small>Contacts hidden</small>
            </div>
            <div className="fd-cv-tools">
              <button className={`fd-toggle ${showAll ? "on" : ""}`} onClick={() => setShowAll(!showAll)}>
                <Highlighter size={14} /> {showAll ? "All proof" : "Show all proof"}
              </button>
              <button className="fd-toggle" onClick={() => setExpanded(!expanded)} aria-label={expanded ? "Shrink CV" : "Expand CV"}>
                {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
            </div>
          </div>
          {showAll && (
            <div className="fd-cv-legend">
              {(["strong", "weak", "added"] as const).map((k) => (
                <span key={k}><i className={`fd-mark ${k}`} /> {STATUS[k].label}</span>
              ))}
            </div>
          )}
          <CvDocument
            text={redactedCv}
            activeQuote={active?.evidenceQuote}
            highlights={highlights}
            showAll={showAll}
            expanded={expanded}
          />
        </aside>
      </div>

      {/* ---------- detailed sections ---------- */}
      <div className="fd-lower">
        <article className="fd-card">
          <h3>Action plan</h3>
          <Locked isPro={isPro} onUnlock={unlock} title="Get your fix list, in order">
            {gaps.length === 0 ? (
              <p className="fd-empty">Nothing to fix. Go apply!</p>
            ) : (
              <ol className="fd-plan">
                {[...gaps]
                  .sort((a, b) => (statusFor(a) === "missing" ? -1 : 1) - (statusFor(b) === "missing" ? -1 : 1))
                  .map((r, i) => (
                    <li key={r.id}>
                      <span className="fd-plan-n">{i + 1}</span>
                      <div>
                        <b>{r.text}</b>
                        <small>
                          {r.action ||
                            (statusFor(r) === "missing"
                              ? "Add a real example if you have one. If not, leave it out."
                              : "Say what you did, with what, and the result.")}
                        </small>
                      </div>
                      <em className={statusFor(r) === "missing" ? "high" : "mid"}>
                        {statusFor(r) === "missing" ? "High" : "Medium"}
                      </em>
                    </li>
                  ))}
              </ol>
            )}
          </Locked>
        </article>
        <article className="fd-card">
          <h3>Keywords from the job</h3>
          <Locked isPro={isPro} onUnlock={unlock} title="See which keywords recruiters won’t find">
            <div className="fd-keywords">
              {keywords.map((k) => (
                <span key={k.word} className={k.found ? "found" : "miss"}>
                  {k.found ? <Check size={12} /> : <X size={12} />} {k.word}
                </span>
              ))}
            </div>
            <p className="fd-muted">
              {keywords.filter((k) => k.found).length} of {keywords.length} found in your CV
            </p>
          </Locked>
        </article>
      </div>

      <section className="fd-edits">
        <h3>
          Quick fixes <span>{isPro ? `${Math.min(3, edits.length)}` : `1 of ${Math.min(3, edits.length)}`}</span>
        </h3>
        <div className="fd-edit-grid">
          {edits.slice(0, 3).map((edit, i) =>
            !isPro && i > 0 ? (
              <article key={edit.id} className="fd-edit locked">
                <div className="fd-edit-blur" aria-hidden="true">
                  <p className="before">{edit.originalBullet}</p>
                  <p className="after">{edit.suggestedEdit}</p>
                </div>
                <button onClick={unlock}>
                  <LockKeyhole size={14} /> Unlock
                </button>
              </article>
            ) : (
              <article key={edit.id} className="fd-edit">
                <p className="before">{edit.originalBullet}</p>
                <ArrowRight size={16} className="fd-edit-arrow" />
                <p className="after">{edit.suggestedEdit}</p>
                {edit.why && <small>{edit.why}</small>}
                {!analysis.demoMode && !/^(Not evidenced|Keep and clarify)/i.test(edit.suggestedEdit) && (
                  <div>
                    <button className="fd-ghost" onClick={() => navigator.clipboard?.writeText(edit.suggestedEdit).then(() => notify("Copied."))}>
                      <Copy size={13} /> Copy
                    </button>
                    {isPro && (
                      <button
                        className="fd-go"
                        onClick={() =>
                          addToCv(
                            edit.requirementId || edit.id,
                            edit.suggestedEdit,
                            reqs.find((r) => r.id === edit.requirementId)?.text || "",
                          )
                        }
                      >
                        <Check size={13} /> Add to CV
                      </button>
                    )}
                  </div>
                )}
              </article>
            ),
          )}
        </div>
      </section>

      <footer className="fd-rate">
        <b>{rating ? "Thanks!" : "Was this useful?"}</b>
        <div role="group" aria-label="Rate from 1 to 5">
          {[1, 2, 3, 4, 5].map((v) => (
            <button key={v} aria-label={`${v} stars`} className={rating && v <= rating ? "on" : ""} onClick={() => rate(v)}>
              <Star size={20} fill={rating && v <= rating ? "currentColor" : "none"} />
            </button>
          ))}
        </div>
      </footer>
    </section>
  );
}
