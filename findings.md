# 🔍 Findings — AI Agent JIRA Test Plan Generator

**Purpose:** This file captures all research, API discoveries, constraints, gotchas, and external findings throughout the project lifecycle.

---

## 📅 Date: 2026-02-25 — Protocol 0 Initialization

### 🗂️ Project Context
- **Project directory:** `c:\Users\HP\Downloads\TestPlan_AI_Agent_JIRA`
- **Framework applied:** B.L.A.S.T. (Blueprint, Link, Architect, Stylize, Trigger)
- **Architecture:** A.N.T. 3-Layer

### 📌 Initial Observations
1. The project is freshly initialized — only `B.L.A.S.T.md` existed at start.
2. No `.env`, no `tools/`, no `architecture/` yet — all to be created in subsequent phases.
3. The project relates to **JIRA + AI Agent integration for automated test plan generation** based on project folder name and previous conversation history (`Full-Stack Test Plan Generator` — Conversation `8b1ed7dc`).

---

## 🧠 Prior Art / Related Work

### From Previous Conversations
- **Conversation `8b1ed7dc`** (`Full-Stack Test Plan Generator`, 2026-02-14):
  - User previously worked on a full-stack web app for test plan automation.
  - Stack used: React/Vite frontend + Node.js/Express backend + SQLite storage.
  - Integrated both Groq API (cloud LLM) and Ollama (local LLM).
  - This new project may be a refined or restructured version of that effort.

### 🔎 Research Required (Phase 1)
- [ ] Investigate JIRA REST API v3 (Cloud) and JIRA Server API for ticket fetching
- [ ] Evaluate LLM options: Groq API (Llama 3), Ollama (local), OpenAI
- [ ] Investigate test plan generation best practices
- [ ] Check for open-source JIRA-to-test-plan tools on GitHub

---

## ⚡ API Notes (To Be Populated in Phase 2)

| Service | Base URL | Auth Method | Status |
|---------|----------|-------------|--------|
| JIRA Cloud | `https://<domain>.atlassian.net/rest/api/3/` | Basic Auth (email + API token) | ❓ TBD |
| Groq API | `https://api.groq.com/openai/v1/` | Bearer Token | ❓ TBD |
| Ollama (Local) | `http://localhost:11434/api/` | None | ❓ TBD |

---

## 🚧 Known Constraints (To Be Confirmed)

- JIRA API rate limits (typically 10 req/s for Cloud)
- LLM token limits per prompt (varies by model)
- Local Ollama performance depends on user hardware

---

## 📝 Discoveries Log

*(Append new entries below as the project progresses)*

| Date | Phase | Finding | Impact |
|------|-------|---------|--------|
| 2026-02-25 | P0 | Project freshly initialized | Low |
| 2026-02-25 | P0 | Prior work exists in conversation 8b1ed7dc | Medium — may reuse patterns |
| 2026-02-25 | P1 | Stack confirmed: Node.js+Express+TypeScript backend | High |
| 2026-02-25 | P1 | JIRA auth: Basic Auth with email + API token via `axios` | High |
| 2026-02-25 | P1 | Groq streaming: native in `groq-sdk` npm package | High |
| 2026-02-25 | P1 | Ollama streaming: `ollama` npm package (AsyncGenerator) | High |
| 2026-02-25 | P1 | PDF text extraction: `pdf-parse` npm package (simple, reliable) | High |
| 2026-02-25 | P1 | Credential encryption: Node.js built-in `crypto` AES-256-GCM | High |

---

## 📅 Date: 2026-02-25 — Phase 1 Research

### 🔎 JIRA API v3 — Key Findings
- **Auth Method:** Basic Auth using `Buffer.from('email:apiToken').toString('base64')` as Authorization header
- **Recommended library:** `axios` (raw control, lightweight) over `jira.js` (too heavy for our needs)
- **Fetch single ticket:** `GET /rest/api/3/issue/{ticketId}` with `?fields=summary,description,issuetype,priority,status,assignee,reporter,labels,components,attachment,comment`
- **Rate Limits:** ~100 requests/minute for cloud — our use case (single ticket at a time) is well within limits
- **Atlassian Document Format (ADF):** Description comes as ADF JSON, not plain text — we need a converter (use `adf-to-md` or simple recursive parser)
- **JIRA API Rate limit:** Implement exponential backoff per BR-05

### 🤖 Groq API — Key Findings
- **Package:** `groq-sdk` (official, npm)
- **Streaming:** Natively supported via `for await...of` on `stream` object
- **Best models for test plans:** `llama-3.3-70b-versatile` (best quality), `llama3-8b-8192` (fastest)
- **Timeout:** 30s per spec (BR-04) — set as `signal: AbortSignal.timeout(30000)`
- **SSE to frontend:** Pipe Groq stream chunks → Express SSE response via `res.write('data: chunk\n\n')`

### 🦙 Ollama Local LLM — Key Findings
- **Package:** `ollama` npm package (official)
- **Streaming:** `ollama.chat({ stream: true })` returns AsyncGenerator
- **Models endpoint:** `GET /api/tags` → returns list of locally pulled models
- **Timeout:** 120s per spec (BR-04) — configurable in the `ollama` package
- **Default base URL:** `http://localhost:11434`
- **Important:** Ollama must be running locally. If not running, connection test will fail — handle gracefully

### 📄 PDF Parsing — Key Findings
- **Package:** `pdf-parse` npm (battle-tested, simple API)
- **Usage:** `const data = await pdf(buffer)` → `data.text` is the full extracted text
- **Section detection:** Parse headings by looking for lines in ALL CAPS, or lines ending with `:`, or numbered sections
- **Limitation:** Scanned/image PDFs won't extract text — fallback to default template in this case
- **File size limit:** Enforced at 5MB via `multer` middleware (BR-06)

### 🔐 Security — Key Findings
- **AES-256-GCM:** Built into Node.js `crypto` module — no extra dependency
- **Pattern:** Encrypt before INSERT to SQLite, decrypt after SELECT — never expose raw key in API response
- **Encryption key:** Derived from a machine-specific salt + a fixed app secret in `.env` as `ENCRYPTION_KEY`
- **Never use:** `localStorage` for keys (BR-01), `keytar` adds complexity for local-only app

### ⚠️ Known Risks
| Risk | Probability | Mitigation |
|------|-------------|------------|
| ADF description parsing fails | Medium | Fallback: use raw text with `JSON.stringify` truncated |
| Ollama not running | High (local tool) | Connection test endpoint returns clear error message |
| PDF with only images | Low | Fallback to default template silently |
| Groq rate limit | Low | 3-retry with backoff (BR-05) |
