# CV Fit KZ MVP

A responsive CV Fit Kz career workspace for vacancy-specific CV guidance. It includes a persistent browser workspace, CV Studio, vacancy finder, application pipeline, cover-letter drafting, reports, and privacy controls.

## Run

```bash
npm install
npm run dev
# in a second terminal, for analysis and vacancy endpoints
npm run dev:api
```

## What this MVP does

- Browser persistence via localStorage for CV, vacancies, statuses, theme, and exports.
- CV Studio with PDF/DOCX/TXT import, local text extraction, edit/preview modes, a structured job-board-style resume form, readiness checklist, direct resume generation, masking preview, and clipboard/print actions.
- Vacancy finder with search, source filters (hh.kz, LinkedIn, Enbek.kz), public URL validation, vacancy drawer, and saved metadata.
- Application pipeline with Saved, Applied, Interview, Offer, and Closed columns.
- Cover Letter Studio that drafts editable text from the selected role and user-provided CV context.
- Reports and settings with workspace export and local data deletion.
- Privacy Shield with client-side redaction for names, email, Kazakhstan/international phone patterns, IIN/ЖСН, profile links, and custom terms; a visible 15-minute auto-shred timer; redacted preview; and immediate local shredding.
- Phase 2 diagnostic API with a no-key demo fallback, OpenAI-compatible live provider support, redacted-CV enforcement, vacancy URL fallback, reality checks, evidence cards, impact edits, and the Honesty Guard.
- Phase 3 client-side tools: session-scoped comparison of up to five target roles, recurring weak/missing requirement summaries, anonymized canvas Peer Check PNG cards, and a one-page Career Centre Brief PDF with an embedded Noto Sans Unicode font.
- Fit count, top edits, evidence quotes, feedback flags, copy, and print/download report action.

## Honest limitations

This is a functional browser-first MVP with a lightweight local API. It supports a live OpenAI-compatible provider when `LLM_API_KEY` is configured, otherwise it returns a clearly labelled structured demo diagnostic. It does **not** provide accounts/admin analytics or payments. Vacancy fetching is permission-aware and returns a paste-text fallback when a source blocks automated access. Before real CVs are processed at scale, add authenticated server-side extraction, database retention/deletion, security controls, approved job-source APIs, and legal review of Kazakhstan personal-data requirements.

## Suggested test protocol

Recruit five final-year students/recent graduates. Ask each to use their own non-sensitive sample CV and a real vacancy, observe whether they can explain the evidence and the next action, then collect clarity/trust/usefulness feedback. Do not invent responses.
# Marketing-Project
# Marketing-Project
