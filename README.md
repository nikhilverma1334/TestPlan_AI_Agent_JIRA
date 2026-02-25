# 🤖 AI Test Pilot — Intelligent Test Plan Generator

AI Test Pilot is a premium, full-stack automation tool that bridges the gap between JIRA ticket requirements and professional QA strategy. By integrating JIRA, LLMs (Groq/Ollama), and local PDF templates, it generates high-fidelity, table-structured test plans in seconds.

## 🚀 Key Features

- **Hybrid LLM Support**: Switch between **Groq** (Cloud) for lightning-fast inference and **Ollama** (Local) for maximum data privacy.
- **JIRA Integration**: Real-time fetching of ticket summaries, descriptions, and acceptance criteria.
- **Premium UX**: Glassmorphism UI built with React, Framer Motion, and Tailwind CSS v4.
- **Template Steering**: Upload organizational PDF templates to guide the AI's structural output.
- **Export Ready**: Download generated strategies as professional PDFs or copy as GitHub Flavored Markdown.

## 🏗️ System Architecture

```mermaid
graph TD
    User((QA Engineer)) -->|Interacts| Frontend[React / Vite UI]
    Frontend -->|API Requests| Backend[Node.js / Express]
    
    subgraph "Data & Logic Layer"
        Backend -->|Persists| DB[(SQLite)]
        Backend -->|Parses| PDF[PDF Template Engine]
        Backend -->|Auth| Encryption[AES-256 Security]
    end
    
    subgraph "External Integrations"
        Backend -->|Fetch Tickets| JIRA[(JIRA Cloud API)]
        Backend -->|Cloud Inference| Groq[Groq Llama 3 API]
        Backend -->|Local Inference| Ollama[Ollama Local API]
    end

    Groq -.->|Stream| Frontend
    Ollama -.->|Stream| Frontend
```

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite 7, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons.
- **Backend**: Node.js, Express, TypeScript, SQL.js (Wasm-based SQLite).
- **Security**: AES-256-GCM for JIRA API tokens and Groq keys.
- **Inference**: Groq SDK & Ollama REST API.

## 💻 Local Setup

### 1. Prerequisites
- [Node.js v24+](https://nodejs.org/)
- [Ollama](https://ollama.com/) (Optional, for local AI)

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/nikhilverma1334/TestPlan_AI_Agent_JIRA.git

# Navigate to project
cd TestPlan_AI_Agent_JIRA/intelligent-test-plan-agent

# Install Backend
cd backend && npm install

# Install Frontend
cd ../frontend && npm install
```

### 3. Execution
```bash
# Start Backend (from backend directory)
npm run dev

# Start Frontend (from frontend directory)
npm run dev
```

## 📖 Usage Flow
1. **Configure**: Enter your JIRA and LLM details in the **Settings** tab.
2. **Fetch**: Navigate to **Dashboard** and input a JIRA ID (e.g., `PROJ-101`).
3. **Generate**: Click **"Engage AI Architect"** to see your test plan built in real-time.
4. **Archive**: Review past strategies in the **History** explorer.

---
Developed by [nikhilverma1334](https://github.com/nikhilverma1334)
