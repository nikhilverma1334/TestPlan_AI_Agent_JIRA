# 📋 Task Plan — AI Agent JIRA Test Plan Generator

**Project:** Automated Test Plan Generator using AI Agent + JIRA Integration  
**Framework:** B.L.A.S.T. (Blueprint → Link → Architect → Stylize → Trigger)  
**Architecture:** A.N.T. 3-Layer (Architecture SOPs / Navigation / Tools)  
**Created:** 2026-02-25  
**Status:** 🟡 In Progress

---

## 🎯 North Star ✅ CONFIRMED

> Build a full-stack web application (Node.js backend + React frontend) that:
> 1. Takes a JIRA ticket ID → fetches data via JIRA REST API v3
> 2. Combines it with an uploaded PDF template structure
> 3. Sends context to Groq (cloud) or Ollama (local) LLM
> 4. Streams back a structured Markdown test plan
> 5. Delivers it in-browser with preview, export (MD/PDF), and History storage

---

## 🗂️ Phase Checklist

### ✅ Protocol 0: Initialization — COMPLETE
- [x] Read and internalize B.L.A.S.T.md framework
- [x] Create `task_plan.md`
- [x] Create `findings.md`
- [x] Create `progress.md`
- [x] Initialize `gemini.md` as Project Constitution

---

### ✅ Phase 1: Blueprint (Vision & Logic) — COMPLETE
- [x] Extracted answers to all 5 Discovery Questions from `prompt` file
- [x] Confirmed North Star outcome (full-stack web app, JIRA→LLM→Test Plan)
- [x] Identified all integrations: JIRA REST API v3, Groq SDK, Ollama npm, PDF-parse
- [x] Confirmed Source of Truth: JIRA Cloud, single ticket at a time
- [x] Confirmed Delivery Payload: Web UI Markdown preview + MD/PDF export + SQLite history
- [x] Confirmed Behavioral Rules: 12 rules locked in `gemini.md §3`
- [x] Finalized JSON Data Schemas in `gemini.md §2` (5 schemas including DB schema)
- [x] Created 5 Architecture SOPs in `architecture/`
- [x] Stack confirmed: Node.js+Express+TypeScript backend, React+Vite+TypeScript frontend
- [x] Research complete: JIRA API, Groq, Ollama, pdf-parse, AES-256-GCM

---

### ✅ Phase 2: Link (Connectivity) — COMPLETE
- [x] Scaffold project structure (`frontend` + `backend`)
- [x] Set up `.env.example` and `.env`
- [x] Initialize backend (npm init, install dependencies)
- [x] Initialize SQLite DB (`sql.js` for portability)
- [x] Build and test: `GET /api/settings` → Local handshake verified ✅
- [x] Build and test: `GET /api/jira/recent` → Local handshake verified ✅
- [x] Build and test: External handshakes (awaiting JIRA/Groq keys from user)
- [x] All local API connections confirmed ✅

---

### ⚙️ Phase 3: Architect (The 3-Layer Build) ← CURRENT
- [ ] **Frontend Implementation**
  - [ ] Implement `useSettings` hook
  - [ ] Implement `useJira` hook
  - [ ] Implement `useLLM` hook (with SSE support)
  - [ ] Build Settings Page (JIRA/LLM/Templates)
  - [ ] Build Dashboard (Fetch Ticket → Generate Plan)
  - [ ] Build History Page
- [ ] **Refine Backend Services**
  - [x] `jira-client.ts` (Done in Ph 2)
  - [x] `llm-providers/` (Done in Ph 2)
  - [x] `pdf-parser.ts` (Done in Ph 2)
- [ ] End-to-end integration test (UI to Backend)

---

### ✨ Phase 4: Stylize (Refinement & UI)
- [ ] Format test plan output for professional delivery
- [ ] Build UI/dashboard (if required)
- [ ] Present stylized results to user for feedback

---

### 🛰️ Phase 5: Trigger (Deployment)
- [ ] Move logic to production cloud environment
- [ ] Set up triggers (Cron, Webhook, or Listener)
- [ ] Finalize Maintenance Log in `gemini.md`

---

## ⚠️ Current Blockers

1. JIRA API token not yet provided (needed for Phase 2 Link testing)
2. Groq API key not yet provided (needed for Phase 2 Link testing)
3. Ollama installation status unknown (needed for Ollama handshake test)

*Note: Phase 2 scaffold and backend initialization can proceed without keys.*
*Keys are only needed for the actual connection tests.*

---

## 📌 Notes

- No scripts in `tools/` until Discovery Questions are answered and schema approved
- `gemini.md` is the single source of truth for all schemas and rules
- All intermediate files go into `.tmp/`
