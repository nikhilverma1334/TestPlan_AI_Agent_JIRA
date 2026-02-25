# SOP 04: Frontend Architecture
**Layer:** 1 — Architecture  
**Tech:** React (Vite) + TypeScript + Tailwind CSS + shadcn/ui  
**Status:** ✅ Approved — Phase 1

---

## Goal
Build a professional, responsive desktop-first web UI that allows QA engineers to configure integrations, fetch JIRA tickets, generate test plans, and export results.

---

## Page Structure

### Sidebar Navigation (persistent, collapsible)
```
[⚡ Logo]
─────────────
[🏠] Dashboard    ← Generate test plan (PRIMARY)
[⚙️] Settings     ← Configure JIRA + LLM
[📋] History      ← Past generations
```

### Page 1: Dashboard (Generate)
1. **Ticket Input Section**
   - Input field: `VWO-123` format — validates on blur
   - `[Fetch Ticket]` button → loading skeleton
   - Recent tickets pills (last 5, clickable)

2. **Ticket Data Display** (appears after fetch)
   - Card with: Key badge, Summary (h2), Priority chip, Status chip
   - Collapsible sections: Description, Acceptance Criteria, Attachments
   - Provider toggle: `[Groq ☁️]` | `[Ollama 🏠]`
   - Template selector dropdown
   - `[⚡ Generate Test Plan]` button (Ctrl+Enter shortcut)

3. **Progress Steps** (appears during generation)
   - 4-step visual: `Fetching → Analyzing → Generating → Complete`
   - Each step with spinner / checkmark

4. **Output Panel** (appears when complete)
   - Tab bar: `[Preview] [Markdown Source]`
   - Markdown rendered with `react-markdown`
   - Export buttons: `[📋 Copy] [⬇️ MD] [⬇️ PDF]`
   - `[💾 Save to History]` button (Ctrl+Shift+S shortcut)

### Page 2: Settings
**Section A — JIRA**
- Input: Base URL, Email, API Token (masked)
- `[🔌 Test Connection]` → green/red badge result
- `[💾 Save]`

**Section B — LLM**
- Toggle: `Groq Cloud` | `Ollama Local`
- Groq: API Key (masked), Model dropdown, Temperature slider
- Ollama: Base URL, Model dropdown (fetched from `/api/settings/llm/models`)
- `[🔌 Test Connection]` for active provider
- `[💾 Save]`

**Section C — Templates**
- Upload zone (drag & drop PDF, max 5MB)
- Active template preview (shows detected sections)
- `[🗑️ Remove]` button

### Page 3: History
- Table: Ticket ID | Generated At | Provider | Model | Actions
- `[View]` → opens plan in modal (full Markdown preview)
- `[Export]` → download as .md
- `[🗑️ Delete]` → removes from history

---

## Component Hierarchy
```
App.tsx
├── Sidebar.tsx
├── Router (react-router-dom v6)
│   ├── /dashboard → Dashboard.tsx
│   │   ├── TicketInput.tsx
│   │   ├── TicketDisplay.tsx
│   │   ├── GenerationControls.tsx
│   │   ├── ProgressSteps.tsx
│   │   └── OutputPanel.tsx
│   ├── /settings → Settings.tsx
│   │   ├── JiraSettings.tsx
│   │   ├── LLMSettings.tsx
│   │   └── TemplateUploader.tsx
│   └── /history → History.tsx
│       └── HistoryTable.tsx
└── Toast.tsx (global notifications)
```

---

## State Management
- Use React `useState` + `useContext` — no Redux needed (simple local-first app)
- Custom hooks isolate API logic from components:
  - `useJira()` — fetch ticket, recent tickets
  - `useLLM()` — trigger generation, handle SSE stream
  - `useTemplates()` — upload, list templates
  - `useSettings()` — load/save settings

---

## API Communication (services/api.ts)
- All fetch calls go through a single `apiClient` wrapper
- Base URL: `http://localhost:3001` (backend)
- For SSE streaming: use native `EventSource` or `fetch` with `ReadableStream`
- Error responses: map error codes to user-friendly Toast messages

---

## Design System
- **Color Palette:** Slate-900 background, Blue-600 primary, Emerald-500 success, Red-500 error
- **Typography:** Inter (Google Fonts)
- **Spacing:** Tailwind defaults
- **Components:** shadcn/ui (Button, Input, Badge, Card, Tabs, Dialog, Toast, Skeleton)

---

## Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| `Ctrl+Enter` | Trigger Generate Test Plan |
| `Ctrl+Shift+S` | Save current plan to History |
| `Ctrl+K` | Focus ticket input |

---

## Dependencies
```json
{
  "react": "^18",
  "react-dom": "^18",
  "react-router-dom": "^6",
  "react-markdown": "^9",
  "tailwindcss": "^3",
  "@radix-ui/react-*": "latest",   ← shadcn/ui
  "lucide-react": "latest",
  "clsx": "latest",
  "jspdf": "^2",                   ← PDF export
  "html2canvas": "^1"              ← PDF export from DOM
}
```
