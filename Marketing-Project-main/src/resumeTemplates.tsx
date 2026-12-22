import { useLayoutEffect, useRef, useState } from "react";
import type { CvDocument } from "./unifiedStudio";
import "./resumeTemplates.css";

export type TemplateId = "tech" | "corporate" | "minimal";

// A4 at 96 dpi.
export const PAGE_W = 794;
export const PAGE_H = 1123;

const TYPE_LABEL: Record<string, string> = {
  work: "Work",
  project: "Project",
  hackathon: "Hackathon",
  coursework: "Coursework",
};
const LEVELS: Record<string, number> = {
  native: 100, родной: 100, ана: 100, c2: 95, c1: 85, fluent: 85, b2: 70, b1: 55, a2: 35, a1: 20,
};
const levelOf = (level: string) => {
  const key = Object.keys(LEVELS).find((k) => level.toLowerCase().includes(k));
  return key ? LEVELS[key] : 50;
};
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "CV";
const cleanLink = (l: string) => l.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

function contacts(doc: CvDocument, masked: boolean) {
  const b = doc.basics;
  if (masked)
    return [
      b.email && "email hidden",
      b.phone && "phone hidden",
      b.location,
      ...b.links.map(() => "link hidden"),
    ].filter(Boolean) as string[];
  return [b.email, b.phone, b.location, ...b.links.map(cleanLink)].filter(Boolean);
}

/* ---------------- Tech / Startup: two columns, dark sidebar ---------------- */
function Tech({ doc, masked }: { doc: CvDocument; masked: boolean }) {
  const b = doc.basics;
  const skills = doc.skills;
  return (
    <div className="rt-tech">
      <aside>
        <div className="rt-avatar">{initials(b.fullName)}</div>
        <section>
          <h4>Contact</h4>
          <ul className="rt-contact">
            {contacts(doc, masked).map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
        {skills.technical.length > 0 && (
          <section>
            <h4>Tech stack</h4>
            <div className="rt-chips">
              {skills.technical.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
          </section>
        )}
        {skills.soft.length > 0 && (
          <section>
            <h4>Strengths</h4>
            <ul className="rt-list">
              {skills.soft.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
        )}
        {skills.languages.length > 0 && (
          <section>
            <h4>Languages</h4>
            {skills.languages.map((l) => (
              <div key={l.name} className="rt-lang">
                <div>
                  <span>{l.name}</span>
                  <small>{l.level}</small>
                </div>
                <i>
                  <b style={{ width: `${levelOf(l.level)}%` }} />
                </i>
              </div>
            ))}
          </section>
        )}
      </aside>
      <main>
        <header>
          <h1>{b.fullName || "Your name"}</h1>
          {b.headline && <p className="rt-headline">{b.headline}</p>}
        </header>
        {b.summary && (
          <section>
            <h3>About</h3>
            <p className="rt-summary">{b.summary}</p>
          </section>
        )}
        {doc.experience.length > 0 && (
          <section>
            <h3>Experience & projects</h3>
            <div className="rt-timeline">
              {doc.experience.map((e) => (
                <article key={e.id}>
                  <div className="rt-row">
                    <h5>{e.title}</h5>
                    <span className="rt-date">{e.dates}</span>
                  </div>
                  <div className="rt-org">
                    {e.organization}
                    {e.type && e.type !== "work" && <em>{TYPE_LABEL[e.type]}</em>}
                  </div>
                  <ul>
                    {e.bullets.filter(Boolean).map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        )}
        {doc.education.length > 0 && (
          <section>
            <h3>Education</h3>
            {doc.education.map((e) => (
              <article key={e.id} className="rt-edu">
                <div className="rt-row">
                  <h5>{e.institution}</h5>
                  <span className="rt-date">{e.dates}</span>
                </div>
                <div className="rt-org">{e.degree}</div>
                {e.details && <p>{e.details}</p>}
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

/* ---------------- Almaty Corporate: classic serif, centred, education first ---------------- */
function Corporate({ doc, masked }: { doc: CvDocument; masked: boolean }) {
  const b = doc.basics;
  const s = doc.skills;
  return (
    <div className="rt-corp">
      <header>
        <h1>{b.fullName || "Your name"}</h1>
        {b.headline && <p className="rt-headline">{b.headline}</p>}
        <p className="rt-contact">{contacts(doc, masked).join("   |   ")}</p>
      </header>
      {b.summary && (
        <section>
          <h3>Professional profile</h3>
          <p>{b.summary}</p>
        </section>
      )}
      {doc.education.length > 0 && (
        <section>
          <h3>Education</h3>
          {doc.education.map((e) => (
            <article key={e.id}>
              <div className="rt-row">
                <h5>{e.institution}</h5>
                <span>{e.dates}</span>
              </div>
              <div className="rt-sub">{e.degree}</div>
              {e.details && <p>{e.details}</p>}
            </article>
          ))}
        </section>
      )}
      {doc.experience.length > 0 && (
        <section>
          <h3>Professional experience</h3>
          {doc.experience.map((e) => (
            <article key={e.id}>
              <div className="rt-row">
                <h5>{e.organization || e.title}</h5>
                <span>{e.dates}</span>
              </div>
              {e.organization && <div className="rt-sub">{e.title}</div>}
              <ul>
                {e.bullets.filter(Boolean).map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      )}
      {(s.technical.length > 0 || s.soft.length > 0 || s.languages.length > 0) && (
        <section>
          <h3>Skills & languages</h3>
          <table className="rt-table">
            <tbody>
              {s.technical.length > 0 && (
                <tr>
                  <th>Technical</th>
                  <td>{s.technical.join(", ")}</td>
                </tr>
              )}
              {s.soft.length > 0 && (
                <tr>
                  <th>Personal</th>
                  <td>{s.soft.join(", ")}</td>
                </tr>
              )}
              {s.languages.length > 0 && (
                <tr>
                  <th>Languages</th>
                  <td>{s.languages.map((l) => `${l.name} — ${l.level}`).join("; ")}</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

/* ---------------- International Minimal: ATS-friendly, label gutter ---------------- */
const Row = ({ label, children }: { label: string; children: any }) => (
  <section className="rt-min-row">
    <h3>{label}</h3>
    <div>{children}</div>
  </section>
);
function Minimal({ doc, masked }: { doc: CvDocument; masked: boolean }) {
  const b = doc.basics;
  const s = doc.skills;
  return (
    <div className="rt-min">
      <header>
        <h1>{b.fullName || "Your name"}</h1>
        {b.headline && <p className="rt-headline">{b.headline}</p>}
        <p className="rt-contact">
          {contacts(doc, masked).map((c, i) => (
            <span key={c}>
              {i > 0 && <i>/</i>}
              {c}
            </span>
          ))}
        </p>
      </header>
      {b.summary && (
        <Row label="Summary">
          <p>{b.summary}</p>
        </Row>
      )}
      {doc.experience.length > 0 && (
        <Row label="Experience">
          {doc.experience.map((e) => (
            <article key={e.id}>
              <div className="rt-row">
                <h5>
                  {e.title}
                  {e.organization && <span>, {e.organization}</span>}
                </h5>
                <span className="rt-date">{e.dates}</span>
              </div>
              <ul>
                {e.bullets.filter(Boolean).map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </article>
          ))}
        </Row>
      )}
      {s.technical.length > 0 && (
        <Row label="Skills">
          <p>{s.technical.join(" · ")}</p>
          {s.soft.length > 0 && <p className="rt-muted">{s.soft.join(" · ")}</p>}
        </Row>
      )}
      {doc.education.length > 0 && (
        <Row label="Education">
          {doc.education.map((e) => (
            <article key={e.id}>
              <div className="rt-row">
                <h5>
                  {e.degree || e.institution}
                  {e.degree && <span>, {e.institution}</span>}
                </h5>
                <span className="rt-date">{e.dates}</span>
              </div>
              {e.details && <p className="rt-muted">{e.details}</p>}
            </article>
          ))}
        </Row>
      )}
      {s.languages.length > 0 && (
        <Row label="Languages">
          <p>{s.languages.map((l) => `${l.name} (${l.level})`).join(" · ")}</p>
        </Row>
      )}
    </div>
  );
}

/* ---------------- page with A4 scaling and fit-to-one-page ---------------- */
export function ResumePaper({
  doc,
  template,
  masked,
  fitOnePage,
  onMeasure,
}: {
  doc: CvDocument;
  template: TemplateId;
  masked: boolean;
  fitOnePage: boolean;
  onMeasure?: (info: { pages: number; scale: number }) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.6);
  const [fit, setFit] = useState(1);
  const [height, setHeight] = useState(PAGE_H);

  // Scale the 794px page to the width of the preview column.
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setZoom(Math.min(1, el.clientWidth / PAGE_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Shrink type and spacing step by step until the content fits on one A4 page.
  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    let f = 1;
    page.style.setProperty("--fit", "1");
    // Measure at one page tall, then grow the page to a whole number of A4 pages.
    page.style.setProperty("--page-h", `${PAGE_H}px`);
    if (fitOnePage) {
      while (page.scrollHeight > PAGE_H && f > 0.72) {
        f = Math.round((f - 0.02) * 100) / 100;
        page.style.setProperty("--fit", String(f));
      }
    }
    setFit(f);
    const count = Math.max(1, Math.ceil(page.scrollHeight / PAGE_H - 0.01));
    page.style.setProperty("--page-h", `${count * PAGE_H}px`);
    setHeight(count * PAGE_H);
    onMeasure?.({ pages: count, scale: f });
  }, [doc, template, masked, fitOnePage]);

  const pages = Math.round(height / PAGE_H);
  return (
    <div className="rt-wrap" ref={wrapRef} style={{ height: height * zoom }}>
      <div
        className={`rt-page rt-page-${template} resume-print`}
        ref={pageRef}
        style={{
          transform: `scale(${zoom})`,
          ["--fit" as any]: fit,
          ["--page-h" as any]: `${height}px`,
        }}
      >
        {template === "tech" ? (
          <Tech doc={doc} masked={masked} />
        ) : template === "corporate" ? (
          <Corporate doc={doc} masked={masked} />
        ) : (
          <Minimal doc={doc} masked={masked} />
        )}
        {Array.from({ length: pages - 1 }, (_, i) => (
          <div key={i} className="rt-break" style={{ top: PAGE_H * (i + 1) }}>
            <span>Page {i + 2}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Print only the resume. The browser's "Save as PDF" keeps real, selectable text.
export function printResume(fileName: string) {
  const page = document.querySelector<HTMLElement>(".resume-print");
  if (!page) return;
  const root = document.createElement("div");
  root.id = "rt-print-root";
  const copy = page.cloneNode(true) as HTMLElement;
  copy.style.transform = "none";
  copy.querySelectorAll(".rt-break").forEach((x) => x.remove());
  root.appendChild(copy);
  document.body.appendChild(root);
  const old = document.title;
  document.title = fileName;
  document.body.classList.add("rt-printing");
  const done = () => {
    document.body.classList.remove("rt-printing");
    document.title = old;
    root.remove();
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
}
