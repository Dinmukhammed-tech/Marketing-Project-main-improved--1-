import { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Sparkles,
  ShieldCheck,
  FileText,
  Eye,
  Code2,
  Undo2,
  Maximize2,
  X,
} from "lucide-react";
import { ResumePaper, printResume } from "./resumeTemplates";

export type CvDocument = {
  basics: {
    fullName: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    links: string[];
    summary: string;
  };
  education: Array<{
    id: string;
    institution: string;
    degree: string;
    dates: string;
    details: string;
  }>;
  experience: Array<{
    id: string;
    title: string;
    organization: string;
    type: "work" | "project" | "hackathon" | "coursework";
    dates: string;
    bullets: string[];
  }>;
  skills: {
    technical: string[];
    soft: string[];
    languages: Array<{ name: string; level: string }>;
  };
};
const id = () => Math.random().toString(36).slice(2, 8);
const sampleMarkdown = `# Aigerim N.

**Frontend Developer**

aigerim@example.com | +7 701 123 45 67 | Almaty | linkedin.com/in/aigerim

## Summary
Information systems student building accessible web products.

## Education
**SDU University** — Almaty
BSc Information Systems | 2023–2027

## Experience & Projects
**Campus Events Platform — Student Project**
Almaty | 2025–2026
- Built responsive React interfaces for students.
- Collaborated with a four-person team using Git.

## Skills
- **Technical:** React, TypeScript, SQL
- **Soft:** Communication, teamwork
- **Languages:** Kazakh (Native), Russian (C1), English (B2)`;
export const emptyDocument = (): CvDocument => ({
  basics: {
    fullName: "",
    headline: "",
    email: "",
    phone: "",
    location: "",
    links: [],
    summary: "",
  },
  education: [],
  experience: [],
  skills: { technical: [], soft: [], languages: [] },
});
const SECTIONS: Record<string, string> = {
  summary: "summary", profile: "summary", "о себе": "summary", профиль: "summary",
  education: "education", образование: "education",
  experience: "experience", "experience & projects": "experience", projects: "experience",
  "опыт работы": "experience", проекты: "experience",
  skills: "skills", "technical skills": "skills", "soft skills": "soft", навыки: "skills",
  languages: "languages", языки: "languages",
};
const clean = (s: string) => s.replace(/^\s*(?:#+|>|[-•*]\s)\s*/, "").replace(/\*\*|__/g, "").trim();
const list = (s: string) => s.replace(/^[^:]*:/, "").split(",").map((x) => x.trim()).filter(Boolean);
const DATE = /\b(?:19|20)\d{2}\b|present|настоя/i;

const BULLET = /^[-•*▪●–]\s*/;
const opens = (s: string) => (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length;
// PDF text wraps long lines. Glue a line back onto the previous one when it is clearly a continuation.
function joinWrapped(lines: string[]) {
  const out: string[] = [];
  for (const line of lines) {
    const prev = out[out.length - 1];
    const continues =
      prev !== undefined &&
      !BULLET.test(line) &&
      (/^[a-zа-яёәғқңөұүһі(«"„,;:)\d]/.test(line) ||
        opens(prev) > 0 ||
        /[,(\-–—/&+]$|\s(и|в|на|с|по|для|and|of|the|with|for|to|in)$/i.test(prev));
    if (continues) out[out.length - 1] = `${prev} ${line}`.replace(/\s+/g, " ");
    else out.push(line);
  }
  return out;
}
const INSTITUTION = /университет|university|колледж|college|institute|институт|school|школа|академи|academy|лицей|nis\b|назарбаев|сду|sdu|kbtu|кбту|aitu|enu|kaznu|казну/i;
const DEGREE = /бакалавр|bachelor|bsc|b\.sc|магистр|master|msc|m\.sc|phd|степень|degree|специальност|факультет|faculty|major|«|»/i;
const YEARS = /((?:19|20)\d{2}\s*[–—-]\s*(?:(?:19|20)\d{2}|present|настоящее|н\.в\.)|(?:19|20)\d{2})/i;

export function parseMarkdown(text: string): CvDocument {
  const d = emptyDocument();
  const header: string[] = [];
  const blocks: Record<string, string[]> = {};
  let current = "";
  for (const line of text.replace(/\r/g, "").split("\n").map((x) => x.trim())) {
    if (!line) continue;
    const key = SECTIONS[clean(line).replace(/:$/, "").toLowerCase()];
    if (key) {
      current = key;
      blocks[key] ||= [];
    } else if (current) blocks[current].push(line);
    else header.push(line);
  }

  const [name, ...rest] = header;
  d.basics.fullName = name && name.length < 70 ? clean(name) : "";
  if (name && !d.basics.fullName) rest.unshift(name);
  const extra: string[] = [];
  for (const line of rest) {
    if (/@|\+7|linkedin\.com|github\.com/i.test(line)) {
      for (const part of line.split(/[|•·]/).map(clean).filter(Boolean)) {
        if (/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(part)) d.basics.email = part;
        else if (/\+7|\d[\d ()-]{8,}\d/.test(part)) d.basics.phone = part;
        else if (/linkedin\.com|github\.com|^@/i.test(part)) d.basics.links.push(part);
        else d.basics.location = part;
      }
    } else if (!d.basics.headline && line.length < 80) d.basics.headline = clean(line);
    else extra.push(clean(line));
  }
  d.basics.summary = [...extra, ...(blocks.summary || []).map(clean)].join(" ");

  // Education: one entry per institution; degree, years and the rest attach to it.
  for (const raw of joinWrapped(blocks.education || [])) {
    const line = clean(raw);
    const parts = line.split(/\s+[·|—]\s+/);
    let edu = d.education[d.education.length - 1];
    if (!edu || (INSTITUTION.test(line) && edu.institution)) {
      if (parts.length > 1 && !DEGREE.test(parts[0])) {
        const [institution = "", degree = "", dates = "", ...details] = parts;
        d.education.push({ id: id(), institution, degree, dates, details: details.join(" · ") });
        continue;
      }
      edu = { id: id(), institution: "", degree: "", dates: "", details: "" };
      d.education.push(edu);
    }
    let rest = line;
    const years = rest.match(YEARS)?.[1];
    if (years && !edu.dates) {
      edu.dates = years.replace(/\s*[–—-]\s*/, " – ");
      rest = rest.replace(years, "").replace(/[\s,·|—–-]+$/, "").trim();
    }
    if (!rest) continue;
    if (!edu.institution && (INSTITUTION.test(rest) || !DEGREE.test(rest))) edu.institution = rest;
    else if (!edu.degree && DEGREE.test(rest)) edu.degree = rest;
    else edu.details = [edu.details, rest].filter(Boolean).join(" · ");
  }

  let entry: CvDocument["experience"][number] | undefined;
  for (const line of joinWrapped(blocks.experience || [])) {
    const bullet = BULLET.test(line);
    if (!bullet && entry && !entry.bullets.length && DATE.test(line) && !entry.dates) {
      entry.dates = clean(line);
    } else if (!bullet || !entry) {
      const parts = clean(line).split(/\s+[·|—]\s+/);
      const dates = parts.length > 1 && DATE.test(parts[parts.length - 1]) ? parts.pop()! : "";
      // A long plain sentence right after a title is a description, not a new card.
      if (!bullet && entry && parts.length === 1 && !dates && line.length > 70) {
        entry.bullets.push(clean(line));
        continue;
      }
      entry = { id: id(), title: bullet ? "Project" : parts[0], organization: bullet ? "" : parts.slice(1).join(" · "), type: "project", dates, bullets: bullet ? [clean(line.replace(BULLET, ""))] : [] };
      d.experience.push(entry);
    } else entry.bullets.push(clean(line.replace(BULLET, "")));
  }

  for (const [key, target] of [["skills", "technical"], ["soft", "soft"], ["languages", "languages"]]) {
    for (const row of (blocks[key] || []).map(clean)) {
      if (target === "languages" || /^(languages?|языки?|тіл)/i.test(row))
        d.skills.languages.push(...list(row).map((x) => {
          const m = x.match(/(.+?)\s*\(([^)]*)\)/);
          return { name: (m?.[1] || x).trim(), level: m?.[2] || "" };
        }));
      else if (target === "soft" || /^soft/i.test(row)) d.skills.soft.push(...list(row));
      else d.skills.technical.push(...list(row));
    }
  }
  return d;
}
export function toMarkdown(d: CvDocument) {
  const b = d.basics;
  const lines = [
    `# ${b.fullName || "Your name"}`,
    b.headline ? `> ${b.headline}` : "",
    [b.email, b.phone, b.location, ...b.links].filter(Boolean).join(" · "),
    "",
    b.summary ? "SUMMARY\n" + b.summary : "",
    d.education.length
      ? "EDUCATION\n" +
        d.education
          .map((e) =>
            [e.institution, e.degree, e.dates, e.details]
              .filter(Boolean)
              .join(" · "),
          )
          .join("\n")
      : "",
    d.experience.length
      ? "EXPERIENCE\n" +
        d.experience
          .map(
            (e) =>
              `${e.title}${e.organization ? " · " + e.organization : ""}${e.dates ? " · " + e.dates : ""}\n${e.bullets.map((x) => "• " + x).join("\n")}`,
          )
          .join("\n")
      : "",
    d.skills.technical.length
      ? "TECHNICAL SKILLS\n" + d.skills.technical.join(", ")
      : "",
    d.skills.soft.length ? "SOFT SKILLS\n" + d.skills.soft.join(", ") : "",
    d.skills.languages.length
      ? "LANGUAGES\n" +
        d.skills.languages.map((x) => `${x.name} (${x.level})`).join(", ")
      : "",
  ];
  return lines.filter(Boolean).join("\n\n");
}

type Props = {
  cv: string;
  setCv: (s: string) => void;
  notify: (s: string, k?: "ok" | "error") => void;
  language: string;
  employer?: string;
  maskContacts?: boolean;
};
export function UnifiedCvStudio({
  cv,
  setCv,
  notify,
  language,
  employer = "KZ Tech / Startup",
}: Props) {
  const [doc, setDoc] = useState<CvDocument>(() => {
    try {
      const saved = sessionStorage.getItem("cvfit.cvDocument");
      return saved ? JSON.parse(saved) : parseMarkdown(cv);
    } catch {
      return parseMarkdown(cv);
    }
  });
  const [tab, setTab] = useState<"form" | "raw">("form");
  const [raw, setRaw] = useState(
    () =>
      sessionStorage.getItem("cvfit.rawDraft") || toMarkdown(parseMarkdown(cv)),
  );
  const [template, setTemplate] = useState<"tech" | "corporate" | "minimal">(
    "tech",
  );
  const [compact, setCompact] = useState(false);
  const [maskContacts, setMaskContacts] = useState(false);
  const [pageInfo, setPageInfo] = useState({ pages: 1, scale: 1 });
  const [fullView, setFullView] = useState(false);
  useEffect(() => {
    if (!fullView) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFullView(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullView]);
  const [snapshots, setSnapshots] = useState<Record<string, string>>(() =>
    JSON.parse(sessionStorage.getItem("cvfit.snapshots") || "{}"),
  );
  const [polishing, setPolishing] = useState<string | null>(null);
  const [rawStatus, setRawStatus] = useState<
    "Synced with Form & Preview" | "Parsing..."
  >("Synced with Form & Preview");
  const rawTimer = useRef<number | undefined>(undefined);
  const lastEditSource = useRef<"raw" | "form" | "external">("external");
  useEffect(() => {
    setTemplate(
      employer === "Almaty Corporate / Bank"
        ? "corporate"
        : employer === "International Remote"
          ? "minimal"
          : "tech",
    );
  }, [employer]);
  useEffect(() => {
    if (lastEditSource.current === "raw") return;
    const markdown = toMarkdown(doc);
    setRaw(markdown);
    setRawStatus("Synced with Form & Preview");
    setCv(markdown);
    sessionStorage.setItem("cvfit.rawDraft", markdown);
    sessionStorage.setItem("cvfit.cvDocument", JSON.stringify(doc));
    sessionStorage.setItem(
      "cvfit.snapshots",
      JSON.stringify({ ...snapshots, Current: markdown }),
    );
    lastEditSource.current = "external";
  }, [doc]);
  useEffect(() => {
    if (lastEditSource.current === "raw") return;
    const parsed = parseMarkdown(cv);
    if (cv && cv !== toMarkdown(doc)) {
      setDoc(parsed);
      setRaw(cv);
      setRawStatus("Synced with Form & Preview");
      sessionStorage.setItem("cvfit.rawDraft", cv);
    }
  }, [cv]);
  useEffect(() => {
    if (!snapshots.Original && cv)
      setSnapshots((x) => ({ ...x, Original: cv }));
  }, []);
  const update = (fn: (d: CvDocument) => CvDocument) => {
    lastEditSource.current = "form";
    setDoc((d) =>
      fn({
        ...d,
        basics: { ...d.basics },
        skills: { ...d.skills },
        education: d.education.map((x) => ({ ...x })),
        experience: d.experience.map((x) => ({
          ...x,
          bullets: [...x.bullets],
        })),
      }),
    );
  };
  const readiness = [
    { label: "Add a role headline", ok: !!doc.basics.headline, id: "headline" },
    {
      label: "Add at least one project",
      ok: doc.experience.length > 0,
      id: "experience",
    },
    { label: "Add education", ok: doc.education.length > 0, id: "education" },
    {
      label: "List technical skills",
      ok: doc.skills.technical.length > 0,
      id: "skills",
    },
  ];
  const words = raw.trim() ? raw.trim().split(/\s+/).length : 0;
  const bullets = (raw.match(/^•/gm) || []).length;
  const passive = (raw.match(/responsible for|helped to|was involved/gi) || [])
    .length;
  const saveSnapshot = (name: string) => {
    const next = { ...snapshots, [name]: toMarkdown(doc) };
    setSnapshots(next);
    sessionStorage.setItem("cvfit.snapshots", JSON.stringify(next));
    notify(`${name} snapshot saved.`);
  };
  const restore = (name: string) => {
    if (!snapshots[name]) return;
    setDoc(parseMarkdown(snapshots[name]));
    setRaw(snapshots[name]);
    notify(`${name} snapshot restored.`);
  };
  const addExp = () =>
    update((d) => ({
      ...d,
      experience: [
        ...d.experience,
        {
          id: id(),
          title: "New project",
          organization: "",
          type: "project",
          dates: "",
          bullets: [""],
        },
      ],
    }));
  const addEdu = () =>
    update((d) => ({
      ...d,
      education: [
        ...d.education,
        { id: id(), institution: "", degree: "", dates: "", details: "" },
      ],
    }));
  const polish = async (expId: string, index: number) => {
    const exp = doc.experience.find((x) => x.id === expId);
    const note = exp?.bullets[index] || "";
    if (!note.trim()) return;
    setPolishing(`${expId}-${index}`);
    try {
      const r = await fetch("/api/polish-bullet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bullet: note, language }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      update((d) => ({
        ...d,
        experience: d.experience.map((x) =>
          x.id === expId
            ? {
                ...x,
                bullets: x.bullets.map((b, i) =>
                  i === index ? data.bullet || b : b,
                ),
              }
            : x,
        ),
      }));
      notify("Bullet polished. Verify every fact.");
    } catch (e) {
      notify(
        e instanceof Error ? e.message : "Could not polish this bullet.",
        "error",
      );
    } finally {
      setPolishing(null);
    }
  };
  const downloadPdf = () => {
    const name = (doc.basics.fullName || "resume").trim().replace(/\s+/g, "-");
    notify("Choose “Save as PDF” in the print window.");
    printResume(`${name}-CV-${template}`);
  };
  return (
    <section className="unified-studio">
      <div className="studio-header">
        <div>
          <span className="eyebrow">
            <FileText size={14} /> YOUR CV
          </span>
          <h2>Edit it any way you like.</h2>
        </div>
        <div className="snapshot-tools">
          <select onChange={(e) => restore(e.target.value)} defaultValue="">
            <option value="">Restore snapshot…</option>
            {Object.keys(snapshots).map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button
            className="secondary"
            onClick={() => saveSnapshot("Last AI Check")}
          >
            <ShieldCheck size={14} /> Save snapshot
          </button>
        </div>
      </div>
      <div className="studio-split">
        <div className="studio-editor-pane">
          <div className="readiness-tracker">
            <b>Readiness</b>
            {readiness.map((x) => (
              <button
                key={x.id}
                className={x.ok ? "done" : ""}
                onClick={() =>
                  document
                    .getElementById(`cv-${x.id}`)
                    ?.scrollIntoView({ behavior: "smooth", block: "center" })
                }
              >
                {x.ok ? "✓" : "+"} {x.label}
              </button>
            ))}
          </div>
          <div className="studio-tabs">
            <button
              className={tab === "form" ? "active" : ""}
              onClick={() => setTab("form")}
            >
              Structured Form
            </button>
            <button
              className={tab === "raw" ? "active" : ""}
              onClick={() => setTab("raw")}
            >
              Raw Markdown Editor
            </button>
          </div>
          {tab === "form" ? (
            <div className="structured-form">
              <div className="form-section" id="cv-headline">
                <h3>Basics</h3>
                <div className="form-grid">
                  <label>
                    Full name
                    <input
                      value={doc.basics.fullName}
                      onChange={(e) =>
                        update((d) => ({
                          ...d,
                          basics: { ...d.basics, fullName: e.target.value },
                        }))
                      }
                    />
                  </label>
                  <label>
                    Headline
                    <input
                      value={doc.basics.headline}
                      onChange={(e) =>
                        update((d) => ({
                          ...d,
                          basics: { ...d.basics, headline: e.target.value },
                        }))
                      }
                    />
                  </label>
                  <label>
                    Email
                    <input
                      value={doc.basics.email}
                      onChange={(e) =>
                        update((d) => ({
                          ...d,
                          basics: { ...d.basics, email: e.target.value },
                        }))
                      }
                    />
                  </label>
                  <label>
                    Phone
                    <input
                      value={doc.basics.phone}
                      onChange={(e) =>
                        update((d) => ({
                          ...d,
                          basics: { ...d.basics, phone: e.target.value },
                        }))
                      }
                    />
                  </label>
                  <label>
                    Location
                    <input
                      value={doc.basics.location}
                      onChange={(e) =>
                        update((d) => ({
                          ...d,
                          basics: { ...d.basics, location: e.target.value },
                        }))
                      }
                    />
                  </label>
                </div>
                <label>
                  Summary
                  <textarea
                    value={doc.basics.summary}
                    onChange={(e) =>
                      update((d) => ({
                        ...d,
                        basics: { ...d.basics, summary: e.target.value },
                      }))
                    }
                  />
                </label>
              </div>
              <div className="form-section" id="cv-education">
                <div className="section-heading">
                  <h3>Education</h3>
                  <button className="secondary" onClick={addEdu}>
                    <Plus size={14} /> Add education
                  </button>
                </div>
                {doc.education.map((e, i) => (
                  <div className="repeat-card" key={e.id}>
                    <button
                      className="icon-action"
                      onClick={() =>
                        update((d) => ({
                          ...d,
                          education: d.education.filter((x) => x.id !== e.id),
                        }))
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                    <input
                      placeholder="Institution"
                      value={e.institution}
                      onChange={(x) =>
                        update((d) => ({
                          ...d,
                          education: d.education.map((y) =>
                            y.id === e.id
                              ? { ...y, institution: x.target.value }
                              : y,
                          ),
                        }))
                      }
                    />
                    <input
                      placeholder="Degree"
                      value={e.degree}
                      onChange={(x) =>
                        update((d) => ({
                          ...d,
                          education: d.education.map((y) =>
                            y.id === e.id
                              ? { ...y, degree: x.target.value }
                              : y,
                          ),
                        }))
                      }
                    />
                    <input
                      placeholder="Dates"
                      value={e.dates}
                      onChange={(x) =>
                        update((d) => ({
                          ...d,
                          education: d.education.map((y) =>
                            y.id === e.id ? { ...y, dates: x.target.value } : y,
                          ),
                        }))
                      }
                    />
                    <textarea
                      placeholder="Details"
                      value={e.details}
                      onChange={(x) =>
                        update((d) => ({
                          ...d,
                          education: d.education.map((y) =>
                            y.id === e.id
                              ? { ...y, details: x.target.value }
                              : y,
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
              <div className="form-section" id="cv-experience">
                <div className="section-heading">
                  <h3>Experience & Projects</h3>
                  <button className="secondary" onClick={addExp}>
                    <Plus size={14} /> Add card
                  </button>
                </div>
                {doc.experience.map((e, ei) => (
                  <div className="repeat-card experience-card" key={e.id}>
                    <div className="repeat-top">
                      <input
                        placeholder="Title / project"
                        value={e.title}
                        onChange={(x) =>
                          update((d) => ({
                            ...d,
                            experience: d.experience.map((y) =>
                              y.id === e.id
                                ? { ...y, title: x.target.value }
                                : y,
                            ),
                          }))
                        }
                      />
                      <input
                        placeholder="Organization"
                        value={e.organization}
                        onChange={(x) =>
                          update((d) => ({
                            ...d,
                            experience: d.experience.map((y) =>
                              y.id === e.id
                                ? { ...y, organization: x.target.value }
                                : y,
                            ),
                          }))
                        }
                      />
                      <select
                        value={e.type}
                        onChange={(x) =>
                          update((d) => ({
                            ...d,
                            experience: d.experience.map((y) =>
                              y.id === e.id
                                ? { ...y, type: x.target.value as any }
                                : y,
                            ),
                          }))
                        }
                      >
                        <option value="work">Work</option>
                        <option value="project">Project</option>
                        <option value="hackathon">Hackathon</option>
                        <option value="coursework">Coursework</option>
                      </select>
                      <button
                        className="icon-action"
                        onClick={() =>
                          update((d) => ({
                            ...d,
                            experience: d.experience.filter(
                              (x) => x.id !== e.id,
                            ),
                          }))
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    {e.bullets.map((b, bi) => (
                      <div className="bullet-row" key={bi}>
                        <textarea
                          value={b}
                          placeholder="What did you do?"
                          onChange={(x) =>
                            update((d) => ({
                              ...d,
                              experience: d.experience.map((y) =>
                                y.id === e.id
                                  ? {
                                      ...y,
                                      bullets: y.bullets.map((z, j) =>
                                        j === bi ? x.target.value : z,
                                      ),
                                    }
                                  : y,
                              ),
                            }))
                          }
                        />
                        <button
                          className="text-link"
                          onClick={() => polish(e.id, bi)}
                          disabled={polishing === `${e.id}-${bi}`}
                        >
                          <Sparkles size={13} />{" "}
                          {polishing === `${e.id}-${bi}`
                            ? "Polishing…"
                            : "Polish wording"}
                        </button>
                        <button
                          className="icon-action"
                          onClick={() =>
                            update((d) => ({
                              ...d,
                              experience: d.experience.map((y) =>
                                y.id === e.id
                                  ? {
                                      ...y,
                                      bullets: y.bullets.filter(
                                        (_, j) => j !== bi,
                                      ),
                                    }
                                  : y,
                              ),
                            }))
                          }
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                    <button
                      className="text-link"
                      onClick={() =>
                        update((d) => ({
                          ...d,
                          experience: d.experience.map((y) =>
                            y.id === e.id
                              ? { ...y, bullets: [...y.bullets, ""] }
                              : y,
                          ),
                        }))
                      }
                    >
                      <Plus size={13} /> Add bullet
                    </button>
                  </div>
                ))}
              </div>
              <div className="form-section" id="cv-skills">
                <h3>Skills</h3>
                <SkillInput
                  label="Technical"
                  values={doc.skills.technical}
                  setValues={(values) =>
                    update((d) => ({
                      ...d,
                      skills: { ...d.skills, technical: values },
                    }))
                  }
                />
                <SkillInput
                  label="Soft skills"
                  values={doc.skills.soft}
                  setValues={(values) =>
                    update((d) => ({
                      ...d,
                      skills: { ...d.skills, soft: values },
                    }))
                  }
                />
                <div className="language-row">
                  <b>Languages</b>
                  {["Қазақша", "Русский", "English"].map((name) => {
                    const found = doc.skills.languages.find(
                      (x) => x.name === name,
                    ) || { name, level: "" };
                    return (
                      <label key={name}>
                        {name}
                        <select
                          value={found.level}
                          onChange={(e) =>
                            update((d) => ({
                              ...d,
                              skills: {
                                ...d.skills,
                                languages: [
                                  ...d.skills.languages.filter(
                                    (x) => x.name !== name,
                                  ),
                                  { name, level: e.target.value },
                                ],
                              },
                            }))
                          }
                        >
                          <option value="">Level</option>
                          {["Native", "C1", "B2", "B1", "A2"].map((level) => (
                            <option key={level}>{level}</option>
                          ))}
                        </select>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="raw-editor">
              <div className="raw-status-line">
                <span
                  className={
                    rawStatus === "Parsing..." ? "parsing-pill" : "synced-pill"
                  }
                >
                  {rawStatus}
                </span>
                <button
                  className="secondary"
                  onClick={() => {
                    setRaw(sampleMarkdown);
                    setDoc(parseMarkdown(sampleMarkdown));
                    setCv(sampleMarkdown);
                    setRawStatus("Synced with Form & Preview");
                  }}
                >
                  Load Sample Student CV
                </button>
              </div>
              <div className="snippet-toolbar">
                <button
                  onClick={() =>
                    setRaw((x) => x + "\n\nUNIVERSITY PROJECT\n• ")
                  }
                >
                  + University Project
                </button>
                <button onClick={() => setRaw((x) => x + "\n\nHACKATHON\n• ")}>
                  + Hackathon
                </button>
                <button onClick={() => setRaw((x) => x + "\n\nCOURSEWORK\n• ")}>
                  + Coursework
                </button>
                <button
                  onClick={() => setRaw((x) => x + "\n\nTECHNICAL SKILLS\n")}
                >
                  + Skills Block
                </button>
              </div>
              <textarea
                value={raw}
                onChange={(e) => {
                  const value = e.target.value;
                  lastEditSource.current = "raw";
                  setRaw(value);
                  sessionStorage.setItem("cvfit.rawDraft", value);
                  setRawStatus("Parsing...");
                  if (rawTimer.current) window.clearTimeout(rawTimer.current);
                  rawTimer.current = window.setTimeout(() => {
                    setDoc(parseMarkdown(value));
                    sessionStorage.setItem(
                      "cvfit.cvDocument",
                      JSON.stringify(parseMarkdown(value)),
                    );
                    setCv(value);
                    sessionStorage.setItem("cvfit.rawDraft", value);
                    setRawStatus("Synced with Form & Preview");
                  }, 250);
                }}
                onBlur={() => {
                  if (rawTimer.current) window.clearTimeout(rawTimer.current);
                  lastEditSource.current = "raw";
                  setDoc(parseMarkdown(raw));
                  setCv(raw);
                  sessionStorage.setItem("cvfit.rawDraft", raw);
                  setRawStatus("Synced with Form & Preview");
                }}
              />
              <div className="linter-bar">
                <span>{words} words</span>
                <span>{bullets} bullets</span>
                <span className={passive ? "warn" : ""}>
                  {passive} passive warnings
                </span>
              </div>
            </div>
          )}
        </div>
        <aside className="a4-preview rt-preview">
          <div className="rt-toolbar">
            <div className="rt-templates" role="tablist" aria-label="Resume template">
              {(
                [
                  ["tech", "Tech / Startup", "Two columns, bold"],
                  ["corporate", "Almaty Corporate", "Classic, formal"],
                  ["minimal", "International Minimal", "Clean, ATS-safe"],
                ] as const
              ).map(([key, name, sub]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={template === key}
                  className={template === key ? "on" : ""}
                  onClick={() => setTemplate(key)}
                >
                  <span className={`rt-thumb ${key}`}>
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <b>{name}</b>
                  <small>{sub}</small>
                </button>
              ))}
            </div>
            <div className="rt-controls">
              <button
                className={`rt-switch ${maskContacts ? "on" : ""}`}
                aria-pressed={maskContacts}
                onClick={() => setMaskContacts(!maskContacts)}
              >
                <span><i /></span> Mask contacts
              </button>
              <button
                className={`rt-switch ${compact ? "on" : ""}`}
                aria-pressed={compact}
                onClick={() => setCompact(!compact)}
              >
                <span><i /></span> Fit to 1 page
              </button>
              <span className={`rt-pages ${pageInfo.pages > 1 ? "over" : "ok"}`}>
                {pageInfo.pages > 1
                  ? `${pageInfo.pages} pages`
                  : pageInfo.scale < 1
                    ? `1 page · ${Math.round(pageInfo.scale * 100)}% size`
                    : "1 page"}
              </span>
              <button className="primary rt-download" onClick={downloadPdf}>
                <Download size={14} /> Download PDF
              </button>
            </div>
          </div>
          <div className="rt-stage">
            <button className="rt-expand" onClick={() => setFullView(true)}>
              <Maximize2 size={14} /> Full size
            </button>
            <ResumePaper
              doc={doc}
              template={template}
              masked={maskContacts}
              fitOnePage={compact}
              onMeasure={setPageInfo}
            />
          </div>
        </aside>
        {fullView && (
          <div className="rt-modal" role="dialog" aria-modal="true" aria-label="Resume preview" onClick={() => setFullView(false)}>
            <div className="rt-modal-bar" onClick={(e) => e.stopPropagation()}>
              <div className="rt-modal-tabs">
                {(
                  [
                    ["tech", "Tech / Startup"],
                    ["corporate", "Almaty Corporate"],
                    ["minimal", "International Minimal"],
                  ] as const
                ).map(([key, name]) => (
                  <button key={key} className={template === key ? "on" : ""} onClick={() => setTemplate(key)}>
                    {name}
                  </button>
                ))}
              </div>
              <button className="primary" onClick={downloadPdf}>
                <Download size={14} /> Download PDF
              </button>
              <button className="rt-modal-close" onClick={() => setFullView(false)} aria-label="Close preview">
                <X size={18} />
              </button>
            </div>
            <div className="rt-modal-page" onClick={(e) => e.stopPropagation()}>
              <ResumePaper doc={doc} template={template} masked={maskContacts} fitOnePage={compact} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
function SkillInput({
  label,
  values,
  setValues,
}: {
  label: string;
  values: string[];
  setValues: (v: string[]) => void;
}) {
  const [value, setValue] = useState("");
  return (
    <div className="skill-input">
      <b>{label}</b>
      <div className="skill-chips">
        {values.map((v) => (
          <span key={v}>
            {v}
            <button onClick={() => setValues(values.filter((x) => x !== v))}>
              ×
            </button>
          </span>
        ))}
      </div>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && value.trim()) {
            e.preventDefault();
            if (!values.includes(value.trim()))
              setValues([...values, value.trim()]);
            setValue("");
          }
        }}
        placeholder="Type a skill and press Enter"
      />
    </div>
  );
}
