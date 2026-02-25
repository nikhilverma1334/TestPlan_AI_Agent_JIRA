# SOP 02: LLM Integration (Groq + Ollama)
**Layer:** 1 — Architecture  
**Services:** `backend/src/services/llm-providers/groq.provider.ts`, `ollama.provider.ts`, `prompt-builder.ts`  
**Status:** ✅ Approved — Phase 1

---

## Goal
Accept a JIRA ticket and template content, build a structured prompt, and stream the LLM response back to the frontend as Server-Sent Events (SSE).

---

## Inputs
- `ticket: JiraTicket` — from JIRA service (schema `gemini.md §2.1`)
- `templateText: string` — extracted PDF template text (or default template)
- `provider: "groq" | "ollama"` — chosen by user in request
- LLM settings from `settings` table

---

## Outputs
- **Streaming:** Chunks of Markdown text piped as SSE events to the Express response
- **Final Record:** Complete `markdownContent` string saved to `history` table

---

## Prompt Architecture (prompt-builder.ts)

### System Prompt
```
You are a senior QA Engineer. Your task is to generate a comprehensive, 
structured test plan based on the provided JIRA ticket details.

IMPORTANT RULES:
1. Follow EXACTLY the template structure provided below.
2. Base all test scenarios on the ticket's acceptance criteria and description.
3. Cover: Happy path, Edge cases, Negative test cases.
4. Format all output as clean Markdown.
5. Be specific — use data from the ticket, not generic placeholders.
```

### User Prompt Structure
```
## JIRA TICKET
- **ID:** {ticketId}
- **Summary:** {summary}
- **Type:** {issueType}
- **Priority:** {priority}
- **Status:** {status}

### Description
{description}

### Acceptance Criteria
{acceptanceCriteria}

---
## TEMPLATE STRUCTURE TO FOLLOW
{templateText}

---
Generate the complete test plan now, following the template structure above.
```

---

## Groq Provider (groq.provider.ts)

### Step 1: Initialize Client
```typescript
const client = new Groq({ apiKey: decryptedGroqKey });
```

### Step 2: Stream Response
```typescript
const stream = await client.chat.completions.create({
  model: settings.groq_model,          // e.g. "llama-3.3-70b-versatile"
  temperature: settings.groq_temperature,
  messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
  stream: true,
  signal: AbortSignal.timeout(30000)   // BR-04: 30s timeout
});

for await (const chunk of stream) {
  const text = chunk.choices[0]?.delta?.content ?? "";
  res.write(`data: ${JSON.stringify({ text })}\n\n`);
}
res.write("data: [DONE]\n\n");
```

### Step 3: Retry Logic
- Wrap in a `retryWithBackoff(fn, maxRetries=3, delays=[1000,2000,4000])` utility
- Retry on: network error, 429 (rate limit), 503 (service unavailable)
- Do NOT retry on: 400 (bad request), 401 (auth), 404

---

## Ollama Provider (ollama.provider.ts)

### Step 1: Initialize Client
```typescript
const ollama = new Ollama({ host: settings.ollama_base_url });
```

### Step 2: Stream Response
```typescript
const stream = await ollama.chat({
  model: settings.ollama_model,        // e.g. "llama3.2"
  messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
  stream: true
});

for await (const part of stream) {
  const text = part.message.content;
  res.write(`data: ${JSON.stringify({ text })}\n\n`);
}
res.write("data: [DONE]\n\n");
```

### Timeout: 120 seconds (BR-04)
Set via `setTimeout` + `AbortController` wrapping the Ollama call.

---

## SSE Response Headers (set BEFORE streaming)
```typescript
res.setHeader("Content-Type", "text/event-stream");
res.setHeader("Cache-Control", "no-cache");
res.setHeader("Connection", "keep-alive");
res.setHeader("X-Accel-Buffering", "no");
res.flushHeaders();
```

---

## Error States
| Scenario | Action |
|----------|--------|
| LLM fails all 3 retries | Send `data: {"error": "LLM_FAILED"}\n\n` then close response |
| Timeout | Send `data: {"error": "LLM_TIMEOUT"}\n\n` then close response |
| Ollama not running | Immediate error: `"OLLAMA_NOT_AVAILABLE"` |
| Groq auth failed | Immediate error: `"GROQ_AUTH_FAILED"` |

---

## Default Template (fallback if no PDF uploaded)
```markdown
# Test Plan: {ticketId}

## 1. Objective
## 2. Scope
## 3. Test Cases
### TC-001: [Happy Path]
- **Precondition:**
- **Steps:**
- **Expected Result:**
### TC-002: [Negative Case]
### TC-003: [Edge Case]
## 4. Assumptions
## 5. Risks
```

---

## Dependencies
- `groq-sdk` npm package
- `ollama` npm package
- `services/prompt-builder.ts`
- `utils/db.ts` (read LLM settings)
- `utils/encryption.ts` (decrypt API keys)

---

## Learning Log (Annealing)
| Date | Error | Fix | Notes |
|------|-------|-----|-------|
| — | — | — | No errors yet |
