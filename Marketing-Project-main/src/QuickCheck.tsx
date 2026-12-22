import { useState } from "react";
import { redactText } from "./privacy";
import { extractCvText } from "./lib/importCv";
import "./quickcheck.css";

const FEEDBACK_URL: string = import.meta.env.VITE_FEEDBACK_URL || "";

const SAMPLE_CV = `Aruzhan S.
aruzhan.example@gmail.com · +7 701 555 12 34

EDUCATION
SDU University — BSc Information Systems, expected 2027

EXPERIENCE
Student project — Campus Events Platform | Sep 2025 – May 2026
• Built responsive React interfaces for students and event organisers.
• Collaborated with 4 teammates using GitHub and weekly planning.
• Presented product updates in English to a student audience.

SKILLS
React, TypeScript, HTML/CSS, Figma, Git, SQL, English (B2)`;

const SAMPLE_VACANCY = `Junior Frontend Developer (sample vacancy)

Requirements:
- React and TypeScript for web applications
- Responsive interfaces
- Experience with REST APIs
- Automated testing with Jest or Playwright
- Git and teamwork
- SQL basics`;

type Requirement = {
  id: string;
  text: string;
  status: "strong" | "weak" | "missing";
  evidenceQuote?: string;
  reason?: string;
  action?: string;
};
type Result = {
  demoMode?: boolean;
  requirements: Requirement[];
  topEdits?: Array<{ id: string; originalBullet: string; suggestedEdit: string; why: string }>;
};

const LABEL = { strong: "You’ve got this", weak: "Say more", missing: "Not in your CV" };
const ORDER = { missing: 0, weak: 1, strong: 2 };

export function QuickCheck({ onWorkspace }: { onWorkspace: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [cv, setCv] = useState("");
  const [vacancy, setVacancy] = useState("");
  const [url, setUrl] = useState("");
  const [language, setLanguage] = useState("EN");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const redacted = redactText(cv);
  const go = (next: 1 | 2 | 3) => {
    setError("");
    setStep(next);
    window.scrollTo(0, 0);
  };
  const run = async (label: string, task: () => Promise<void>) => {
    setBusy(label);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy("");
    }
  };
  const post = async (path: string, body: unknown) => {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "The server did not answer. Please try again.");
    return data;
  };
  const upload = (file?: File) =>
    file && run("Reading your CV…", async () => setCv(await extractCvText(file)));
  const importLink = () =>
    run("Grabbing the job…", async () => {
      const data = await post("/api/fetch-vacancy", { url: url.trim() });
      setVacancy(data.vacancyText || "");
    });
  const analyze = () =>
    run("Comparing…", async () => {
      const data = await post("/api/analyze", {
        redactedCv: redacted.text,
        vacancy,
        language,
        employer: "KZ Tech / Startup",
      });
      if (!data.requirements?.length)
        throw new Error("No requirements were found. Paste the full vacancy text.");
      setResult(data);
      go(3);
    });

  const rows = result ? [...result.requirements].sort((a, b) => ORDER[a.status] - ORDER[b.status]) : [];
  const count = (status: Requirement["status"]) => rows.filter((r) => r.status === status).length;
  const nextSteps = rows.filter((r) => r.status !== "strong").slice(0, 3);

  const download = () => {
    const text = [
      "CV Fit KZ — check result",
      ...rows.map(
        (r) =>
          `\n[${LABEL[r.status]}] ${r.text}\n${r.evidenceQuote ? `Evidence: ${r.evidenceQuote}\n` : ""}Next: ${r.action || ""}`,
      ),
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    link.download = "cv-fit-kz-result.txt";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <main className="qc">
      <header className="qc-top">
        <b className="qc-logo"><span>CV</span> Fit KZ</b>
        <button className="qc-link" onClick={onWorkspace}>Open full workspace</button>
      </header>

      <h1>Does your CV fit this job?</h1>
      

      <ol className="qc-steps">
        {["Your CV", "Vacancy", "Result"].map((name, i) => (
          <li key={name} className={step === i + 1 ? "on" : step > i + 1 ? "done" : ""}>
            <span>{i + 1}</span> {name}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <section className="qc-card">
          <h2>First, your CV</h2>
          <div className="qc-row">
            <label className="qc-btn">
              Upload PDF, DOCX or TXT
              <input type="file" accept=".pdf,.docx,.txt,.md" onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            <button className="qc-btn" onClick={() => setCv(SAMPLE_CV)}>Try a sample</button>
          </div>
          <textarea
            aria-label="CV text"
            value={cv}
            onChange={(e) => setCv(e.target.value)}
            placeholder="Or just paste it here"
          />
          {cv && (
            <details>
              <summary>
                We hide {redacted.matches.length} personal detail(s). See what gets sent
              </summary>
              <pre>{redacted.text}</pre>
            </details>
          )}
          <button className="qc-primary" disabled={cv.trim().length < 40} onClick={() => go(2)}>
            Next
          </button>
        </section>
      )}

      {step === 2 && (
        <section className="qc-card">
          <h2>Now, the job</h2>
          <div className="qc-row">
            <input
              aria-label="Vacancy link"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste an hh.kz or enbek.kz link"
            />
            <button className="qc-btn" disabled={!url.trim() || !!busy} onClick={importLink}>Import</button>
            <button className="qc-btn" onClick={() => setVacancy(SAMPLE_VACANCY)}>Try a sample</button>
          </div>
          <textarea
            aria-label="Vacancy text"
            value={vacancy}
            onChange={(e) => setVacancy(e.target.value)}
            placeholder="Or paste the job description"
          />
          <label className="qc-lang">
            Reply in
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="EN">English</option>
              <option value="RU">Русский</option>
              <option value="KZ">Қазақша</option>
            </select>
          </label>
          <div className="qc-row">
            <button className="qc-btn" onClick={() => go(1)}>Back</button>
            <button className="qc-primary" disabled={vacancy.trim().length < 30 || !!busy} onClick={analyze}>
              See how I match

            </button>
          </div>
        </section>
      )}

      {step === 3 && result && (
        <section className="qc-card">
          <h2>Here’s how you match</h2>
          {result.demoMode && (
            <p className="qc-warn">
              The AI is taking a break, so this is a simple keyword check. It’s rougher and only in English.
            </p>
          )}
          <div className="qc-counts">
            {(["strong", "weak", "missing"] as const).map((s) => (
              <div key={s} className={s}><strong>{count(s)}</strong>{LABEL[s]}</div>
            ))}
          </div>
          <p className="qc-note">
            <b>“Not in your CV” doesn’t mean you can’t do it.</b> If you can, add a real example. If you can’t, leave it out.
          </p>
          {nextSteps.length > 0 && (
            <>
              <h3>Start here</h3>
              <ol className="qc-next">
                {nextSteps.map((r) => (
                  <li key={r.id}><b>{r.text}</b><br />{r.action}</li>
                ))}
              </ol>
            </>
          )}
          <h3>All requirements</h3>
          {rows.map((r) => (
            <article key={r.id} className={`qc-req ${r.status}`}>
              <em>{LABEL[r.status]}</em>
              <b>{r.text}</b>
              {r.evidenceQuote && <blockquote>{r.evidenceQuote}</blockquote>}
              <p>{r.reason}</p>
            </article>
          ))}
          <div className="qc-row">
            <button className="qc-btn" onClick={() => go(1)}>Edit my CV</button>
            <button className="qc-btn" onClick={() => go(2)}>Try another job</button>
            <button className="qc-btn" onClick={download}>Download result</button>
          </div>
          {FEEDBACK_URL && (
            <a className="qc-primary" href={FEEDBACK_URL} target="_blank" rel="noreferrer">
              Tell us what confused you
            </a>
          )}
        </section>
      )}

      {busy && <p className="qc-busy" role="status">{busy}</p>}
      {error && <p className="qc-error" role="alert">{error}</p>}
      <p className="qc-foot">
        Your contacts are hidden before anything is sent. The rest is read by Groq (Gemini as backup).
      </p>
    </main>
  );
}
