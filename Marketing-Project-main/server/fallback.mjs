// Used when Gemini is not configured or unavailable. It reads requirements from the
// vacancy itself and matches words, so it never reports skills the vacancy did not ask for.
const TERMS = [
  ["react"], ["typescript"], ["javascript"], ["html"], ["css"], ["node", "node.js"], ["python"], ["java"],
  ["kotlin"], ["swift"], ["c#"], ["c++"], ["php"], ["golang"], ["spring"], ["hibernate"], ["sql"],
  ["postgresql"], ["mysql"], ["oracle"], ["mongodb"], ["docker"], ["kubernetes"], ["linux"],
  ["git", "github", "gitlab"], ["maven"], ["rest", "rest api"], ["jest"], ["playwright"], ["selenium"],
  ["testing", "tested", "тестирован"], ["figma"], ["excel"], ["power bi"], ["tableau"], ["pandas"],
  ["marketing", "маркетинг"], ["smm"], ["seo"], ["crm"], ["1c", "1с"], ["agile", "scrum"],
  ["responsive", "адаптивн"], ["team", "teamwork", "collaborat", "команд"],
  ["communication", "коммуникац", "общени"], ["english", "английск"], ["analytics", "analysis", "аналитик"],
  ["design", "дизайн"],
];
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Latin terms must be whole words ("java" is not "javascript"). Stems may continue.
const STEMS = new Set(["collaborat", "тестирован", "адаптивн", "команд", "коммуникац", "общени", "английск", "аналитик", "маркетинг"]);
const has = (text, term) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escape(term)}${STEMS.has(term) ? "" : "(?![\\p{L}\\p{N}+#])"}`, "iu").test(text);

export function extractRequirements(vacancy) {
  const seen = new Set();
  const body = String(vacancy).trim().split("\n");
  // A short first line followed by a blank line or a list is the job title, not a requirement.
  if (body.length > 2 && body[0].length < 80 && !/^\s*[-•*]/.test(body[0]) && /^\s*$|^\s*[-•*]|:\s*$/.test(body[1])) body.shift();
  return body.join("\n")
    .split(/\n|(?<=[.;!?])\s+|•/)
    .map((line) => line.replace(/^\s*(?:[-–—*]|\d+[.)])\s*/, "").trim())
    .filter((line) => line.length >= 3 && line.length <= 220 && !/:$/.test(line))
    .filter((line) => !/^(title|company|city|salary)\s*:/i.test(line) && !/sample vacancy/i.test(line))
    .filter((line) => TERMS.some((group) => group.some((t) => has(line, t))))
    .filter((line) => !seen.has(line.toLowerCase()) && seen.add(line.toLowerCase()))
    .slice(0, 12);
}

export function fallback(cv, vacancy, language = "EN") {
  const lines = String(cv).split("\n").map((l) => l.trim()).filter(Boolean);
  const requirements = extractRequirements(vacancy).map((text, i) => {
    const groups = TERMS.filter((group) => group.some((t) => has(text, t)));
    const matches = groups.map((group) => {
      const hits = lines.filter((l) => group.some((t) => has(l, t)));
      // A sentence about something done is better evidence than a list of skills.
      const example = hits.find((l) => /^[•\-*]|built|created|developed|designed|tested|presented|collaborated|разработ|создал/i.test(l));
      return { name: group[0], line: example || hits[0], example: Boolean(example) };
    });
    const found = matches.filter((m) => m.line);
    const absent = matches.filter((m) => !m.line).map((m) => m.name);
    // "Jest or Playwright" is met by either one.
    const complete = /\bor\b|\sили\s/i.test(text) ? found.length > 0 : absent.length === 0;
    const best = found.find((m) => m.example) || found[0];
    const status = !found.length ? "missing" : complete && best.example ? "strong" : "weak";
    return {
      id: `req-${i + 1}`,
      text,
      status,
      vacancyQuote: text,
      evidenceQuote: best?.line || "",
      reason:
        status === "strong" ? "Your CV shows an example that uses these words."
        : status === "missing" ? "These words were not found in your CV."
        : !complete ? `Found only part of it. Not found: ${absent.join(", ")}.`
        : "Your CV names it but does not show what you did with it.",
      action:
        status === "strong" ? "Keep this example easy to find."
        : status === "missing" ? "If you have this experience, add one true example. If not, leave it out."
        : "Add one true sentence: what you did, with which tool, and the result.",
      importance: /required|must|обязательн|необходим|требу/i.test(text) ? "must" : "nice",
      matchScore: status === "strong" ? 85 : status === "weak" ? 45 : 0,
      employerExpects: "A clear example in your CV that shows this in practice.",
      howToImprove:
        status === "strong" ? "Move this example near the top so it is seen first."
        : status === "missing" ? "If you have done this, add one true bullet: what you did, with which tool, and the result."
        : "Turn the mention into a sentence about what you built or did with it.",
      interviewQuestion: `Tell me about a time you used ${text.replace(/[.;]$/, "")}.`,
      interviewTip: best?.line ? `Start from this line in your CV: "${best.line}".` : "Be honest about your level and say how you would learn it.",
      uncertainty: "High",
    };
  });
  const count = (s) => requirements.filter((r) => r.status === s).length;
  return {
    demoMode: true,
    languageUsed: language,
    summary: { strong: count("strong"), weak: count("weak"), missing: count("missing") },
    realityCheck: {
      flagged: /junior|intern|trainee/i.test(vacancy) && /\b[3-9]\+?\s*years?/i.test(vacancy),
      message: "Check whether the experience expectations are realistic for an early-career role.",
      flags: [],
    },
    overview: {
      verdict: "This is a quick keyword check, not a full AI review. Use it as a rough guide.",
      strengths: requirements.filter((r) => r.status === "strong").slice(0, 3).map((r) => r.text),
      risks: requirements.filter((r) => r.status === "missing").slice(0, 3).map((r) => r.text),
    },
    requirements,
    topEdits: requirements.filter((r) => r.status !== "strong").slice(0, 3).map((r, i) => ({
      id: `edit-${i + 1}`,
      requirementId: r.id,
      originalBullet: r.evidenceQuote || "No matching line found",
      suggestedEdit: r.evidenceQuote ? `Keep and clarify: ${r.evidenceQuote}` : "Not evidenced in CV — add a real example only if you have one.",
      why: r.action,
    })),
    redactedCv: cv,
    provider: "keyword-check",
  };
}

// Do not trust model output: a quote that is not in the CV is not evidence.
export function verify(result, cv) {
  const flat = (s) => String(s || "").replace(/["«»“”]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  const source = flat(cv);
  const requirements = (Array.isArray(result?.requirements) ? result.requirements : []).map((r, i) => {
    let quote = r.evidenceQuote;
    let quoted = flat(quote) && source.includes(flat(quote));
    let status = r.status;
    if (!quoted && flat(quote)) {
      // Models sometimes stitch several real CV phrases into one quote. Keep the longest
      // piece that really is in the CV, and cap the rating at "weak".
      const piece = String(quote)
        .split(/[,;|]|\s[-–—]\s/)
        .map((x) => x.trim())
        .filter((x) => x.length >= 6 && source.includes(flat(x)))
        .sort((x, y) => y.length - x.length)[0];
      if (piece) {
        const at = String(cv).toLowerCase().indexOf(piece.toLowerCase());
        quote = at >= 0 ? String(cv).slice(at, at + piece.length) : piece;
        quoted = true;
        if (status === "strong") status = "weak";
      }
    }
    status = !["strong", "weak"].includes(status) || !quoted ? "missing" : status;
    const score = Math.max(0, Math.min(100, Number(r.matchScore) || 0));
    return {
      ...r,
      id: r.id || `req-${i + 1}`,
      status,
      evidenceQuote: quoted ? quote : "",
      // A downgraded requirement cannot keep a high score.
      matchScore: status === "missing" ? Math.min(score, 15) : status === "weak" ? Math.min(score, 65) : score,
    };
  });
  if (!requirements.length) throw new Error("Model returned no requirements");
  const count = (s) => requirements.filter((r) => r.status === s).length;
  return { ...result, requirements, summary: { strong: count("strong"), weak: count("weak"), missing: count("missing") } };
}
