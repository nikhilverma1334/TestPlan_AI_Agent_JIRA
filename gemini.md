# 📜 gemini.md — Project Constitution
# Intelligent Test Plan Generator

> **This file is LAW.** It defines the data schemas, behavioral rules, and architectural invariants.
> Nothing in `tools/`, `backend/`, or `frontend/` may contradict what is written here.
> Only update this file when: a schema changes, a rule is added, or the architecture is modified.

---

## 🗂️ Section 1: Project Identity

| Field | Value |
|-------|-------|
| **Project Name** | Intelligent Test Plan Generator |
| **Version** | 1.0.0 (Blueprint Confirmed) |
| **Framework** | B.L.A.S.T. |
| **Architecture** | A.N.T. 3-Layer + Full-Stack Web App |
| **Created** | 2026-02-25 |
| **Phase Status** | ✅ Phase 1 Blueprint APPROVED |

---

## 🧩 Section 2: Confirmed Data Schemas

> ✅ These schemas are CONFIRMED and APPROVED. All code must conform to these shapes.

---

### 2.1 — Input Schema: JIRA Ticket (Raw from API → Normalized)

```json
{
  "ticketId": "string",               // e.g. "VWO-123"  — required
  "summary": "string",                // Short title     — required
  "description": "string",            // Full description (Atlassian Document Format → plain text)
  "issueType": "string",              // "Story" | "Bug" | "Epic" | "Task" | "Sub-task"
  "priority": "string",               // "Highest" | "High" | "Medium" | "Low" | "Lowest"
  "status": "string",                 // "To Do" | "In Progress" | "In Review" | "Done"
  "assignee": "string | null",        // Display name of assignee
  "reporter": "string | null",        // Display name of reporter
  "labels": ["string"],               // Array of label strings
  "components": ["string"],           // Array of component names
  "acceptanceCriteria": "string",     // Extracted from description or custom field AC
  "attachments": [
    {
      "filename": "string",
      "url": "string",
      "mimeType": "string"
    }
  ],
  "fetchedAt": "ISO8601 string"       // Timestamp of when ticket was fetched
}
```

---

### 2.2 — Template Schema (PDF → Extracted)

```json
{
  "templateId": "string",             // UUID generated on upload
  "name": "string",                   // Original filename
  "uploadedAt": "ISO8601 string",
  "rawText": "string",                // Full plain text extracted from PDF
  "sections": ["string"],             // Auto-detected section headings from PDF
  "isDefault": "boolean"             // True if this is the active default template
}
```

---

### 2.3 — Output Schema: Generated Test Plan

```json
{
  "planId": "string",                  // UUID
  "ticketId": "string",                // e.g. "VWO-123"
  "templateId": "string | null",       // Template used (null = default fallback)
  "provider": "string",                // "groq" | "ollama"
  "modelUsed": "string",               // e.g. "llama-3.3-70b-versatile" | "llama3.2"
  "generatedAt": "ISO8601 string",
  "markdownContent": "string",         // Full generated test plan as Markdown
  "status": "string"                   // "generating" | "complete" | "failed"
}
```

---

### 2.4 — Settings Schema (persisted in SQLite, keys encrypted)

```json
{
  "jira": {
    "baseUrl": "string",               // e.g. "https://company.atlassian.net"
    "email": "string",
    "apiToken": "string (encrypted)",  // AES-256 encrypted before DB storage
    "isConnected": "boolean"
  },
  "llm": {
    "activeProvider": "string",        // "groq" | "ollama"
    "groq": {
      "apiKey": "string (encrypted)",
      "model": "string",               // e.g. "llama-3.3-70b-versatile"
      "temperature": "number"          // 0.0 – 1.0
    },
    "ollama": {
      "baseUrl": "string",             // Default: "http://localhost:11434"
      "model": "string"                // e.g. "llama3.2"
    }
  }
}
```

---

### 2.5 — API Request/Response Contracts

#### `POST /api/jira/fetch`
```json
// Request Body
{ "ticketId": "VWO-123" }

// Response 200
{ "ticket": { /* JiraTicket schema 2.1 */ } }

// Response 4xx/5xx
{ "error": "string", "code": "string" }
```

#### `POST /api/testplan/generate`
```json
// Request Body
{
  "ticketId": "string",
  "templateId": "string | null",
  "provider": "groq | ollama"
}

// Response 200 (non-streaming)
{ "plan": { /* TestPlan schema 2.3 */ } }
```

#### `GET /api/testplan/stream`
```
SSE stream — content-type: text/event-stream
Events: data: <chunk>\n\n | data: [DONE]\n\n
```

---

### 2.6 — SQLite Database Schema

```sql
-- Settings (one row, upserted)
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  jira_base_url TEXT,
  jira_email TEXT,
  jira_api_token_encrypted TEXT,
  llm_active_provider TEXT DEFAULT 'groq',
  groq_api_key_encrypted TEXT,
  groq_model TEXT DEFAULT 'llama-3.3-70b-versatile',
  groq_temperature REAL DEFAULT 0.7,
  ollama_base_url TEXT DEFAULT 'http://localhost:11434',
  ollama_model TEXT DEFAULT 'llama3.2',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Templates
CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,                -- UUID
  name TEXT NOT NULL,
  raw_text TEXT,
  sections TEXT,                      -- JSON array of section names
  is_default INTEGER DEFAULT 0,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- History (recently fetched tickets + generated plans)
CREATE TABLE IF NOT EXISTS history (
  id TEXT PRIMARY KEY,                -- UUID
  ticket_id TEXT NOT NULL,
  ticket_data TEXT,                   -- JSON blob of JiraTicket
  plan_markdown TEXT,
  provider TEXT,
  model_used TEXT,
  template_id TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🔒 Section 3: Behavioral Rules (CONFIRMED & LOCKED)

| # | Rule | Scope | Source |
|---|------|-------|--------|
| BR-01 | API keys NEVER stored in `localStorage` or frontend code. Backend-only, encrypted in SQLite | Security | prompt §5 |
| BR-02 | JIRA IDs must match regex `/^[A-Z]+-\d+$/` before any API call | Validation | prompt §5 |
| BR-03 | URLs must be validated with Node.js `URL` constructor before saving | Validation | prompt §5 |
| BR-04 | Groq timeout: 30 seconds. Ollama timeout: 120 seconds | LLM | prompt §3 |
| BR-05 | LLM retries: max 3 attempts with exponential backoff (1s, 2s, 4s) | LLM | prompt §3 |
| BR-06 | PDF uploads: max 5MB, only `.pdf` files accepted | Templates | prompt §5 |
| BR-07 | CORS: `localhost` origins only | Security | prompt §5 |
| BR-08 | `.env` file is never committed to version control | Security | B.L.A.S.T. |
| BR-09 | All intermediate/temp data goes in `backend/.tmp/` only | Tools | B.L.A.S.T. |
| BR-10 | Encryption: AES-256-GCM for all stored credentials | Security | confirmed |
| BR-11 | Generated test plan must follow the uploaded PDF template structure | Output | prompt §3 |
| BR-12 | Self-annealing: if a module fails, fix → test → update SOP before moving on | All | B.L.A.S.T. |

---

## 🏗️ Section 4: Architectural Invariants

| # | Invariant | Reason |
|---|-----------|--------|
| AI-01 | LLMs are probabilistic — all routing, validation, and storage logic must be deterministic | Reliability |
| AI-02 | SOPs in `architecture/` must be updated BEFORE the corresponding code changes | Traceability |
| AI-03 | Each backend service (`jira-client`, `llm-providers/*`, `pdf-parser`) is atomic and independently testable | Testability |
| AI-04 | The navigation layer (Express routes) routes data only; complex logic lives in services | Separation of Concerns |
| AI-05 | A project is only "Complete" when the Payload (test plan) is exported/displayed to the user | Deliverables |
| AI-06 | Backend is the single source of truth for all settings and secrets | Security |
| AI-07 | Frontend communicates with backend ONLY via the defined API contract (Section 2.5) | Contracts |

---

## ⚡ Section 5: Tech Stack (CONFIRMED)

| Layer | Technology | Reasoning |
|-------|-----------|-----------|
| Frontend | React (Vite) + TypeScript | Fast HMR, modern tooling |
| UI Components | shadcn/ui + Tailwind CSS | Professional, accessible components |
| Backend | Node.js + Express + TypeScript | Same language as frontend, mature ecosystem |
| Database | SQLite via `better-sqlite3` | Zero-config, local-first |
| JIRA Client | `axios` + JIRA REST API v3 | Raw control, no heavy library needed |
| Groq LLM | `groq-sdk` (official) | Supports streaming natively |
| Ollama LLM | `ollama` npm package | Official JS library, streaming via AsyncGenerator |
| PDF Parsing | `pdf-parse` npm package | Simple, battle-tested |
| Encryption | Node.js built-in `crypto` (AES-256-GCM) | No extra dependency needed |
| File Uploads | `multer` middleware | Standard Express file upload handler |

---

## 📂 Section 6: Confirmed Directory Structure

```
TestPlan_AI_Agent_JIRA/
├── gemini.md                          # Project Constitution (LAW)
├── task_plan.md                       # Phase checklist
├── findings.md                        # Research log
├── progress.md                        # Running log
├── B.L.A.S.T.md                       # Framework reference
├── prompt                             # Original specification (reference)
│
├── architecture/                      # Layer 1: SOPs
│   ├── 01_jira_integration.md
│   ├── 02_llm_integration.md
│   ├── 03_template_management.md
│   ├── 04_frontend_architecture.md
│   └── 05_security.md
│
├── intelligent-test-plan-agent/       # The actual application
│   ├── frontend/                      # React (Vite) + TypeScript
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── ui/                # shadcn/ui base components
│   │   │   │   ├── forms/             # Settings forms
│   │   │   │   └── jira-display/      # Ticket data display
│   │   │   ├── pages/
│   │   │   │   ├── Dashboard.tsx      # Main generate page
│   │   │   │   ├── Settings.tsx       # Configuration page
│   │   │   │   └── History.tsx        # Past generations
│   │   │   ├── hooks/
│   │   │   │   ├── useJira.ts
│   │   │   │   ├── useLLM.ts
│   │   │   │   └── useTemplates.ts
│   │   │   └── services/
│   │   │       └── api.ts             # All backend API calls
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   └── package.json
│   │
│   └── backend/                       # Node.js + Express + TypeScript
│       ├── src/
│       │   ├── routes/
│       │   │   ├── jira.routes.ts
│       │   │   ├── llm.routes.ts
│       │   │   ├── templates.routes.ts
│       │   │   └── settings.routes.ts
│       │   ├── services/
│       │   │   ├── jira-client.ts
│       │   │   ├── llm-providers/
│       │   │   │   ├── groq.provider.ts
│       │   │   │   └── ollama.provider.ts
│       │   │   ├── pdf-parser.ts
│       │   │   └── prompt-builder.ts
│       │   ├── utils/
│       │   │   ├── encryption.ts      # AES-256-GCM
│       │   │   ├── validators.ts      # JIRA ID regex, URL validation
│       │   │   └── db.ts              # SQLite init + queries
│       │   └── index.ts               # Express app entry point
│       ├── data/                      # SQLite DB lives here
│       ├── uploads/                   # PDF template storage
│       ├── .tmp/                      # Temp files (ephemeral)
│       ├── .env.example
│       └── package.json
│
└── README.md
```

---

## 🔄 Section 7: Maintenance Log

| Date | Phase | Change Made | Reason |
|------|-------|-------------|--------|
| 2026-02-25 | P0 | Initial `gemini.md` created | Protocol 0 Initialization |
| 2026-02-25 | P1 | Full schema confirmation, stack locked, rules confirmed | Phase 1 Blueprint Complete |

---

*`gemini.md` is law. The planning files are memory.*
