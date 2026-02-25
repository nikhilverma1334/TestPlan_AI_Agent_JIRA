# SOP 01: JIRA Integration
**Layer:** 1 — Architecture  
**Service:** `backend/src/services/jira-client.ts`  
**Status:** ✅ Approved — Phase 1

---

## Goal
Securely fetch a single JIRA ticket by ID and return a normalized `JiraTicket` object conforming to the schema in `gemini.md §2.1`.

---

## Inputs
- `ticketId: string` — must match regex `/^[A-Z]+-\d+$/` (validated by `validators.ts` BEFORE calling this service)
- JIRA credentials from `settings` table (decrypted by `encryption.ts`)

---

## Outputs
A normalized `JiraTicket` object (see `gemini.md §2.1`).

---

## Step-by-Step Logic

### Step 1: Credential Retrieval
1. Query `settings` table in SQLite for `jira_base_url`, `jira_email`, `jira_api_token_encrypted`
2. Decrypt `jira_api_token_encrypted` using `encryption.ts`
3. Build Basic Auth header: `Buffer.from('${email}:${token}').toString('base64')`

### Step 2: API Call
```
GET {baseUrl}/rest/api/3/issue/{ticketId}
?fields=summary,description,issuetype,priority,status,assignee,reporter,labels,components,attachment,comment,customfield_10014
Authorization: Basic {base64}
Accept: application/json
```
- Set timeout: `30000ms` (AbortSignal)
- On HTTP 401: throw `JIRA_AUTH_FAILED`
- On HTTP 404: throw `JIRA_TICKET_NOT_FOUND`
- On HTTP 429: throw `JIRA_RATE_LIMITED` (retry after `Retry-After` header)
- On timeout: throw `JIRA_TIMEOUT`

### Step 3: Response Normalization
The JIRA response returns Atlassian Document Format (ADF) for the description. Convert it to plain text:
- If `fields.description` is null → set `description: ""`
- If ADF → recursively extract all `text` leaf nodes from `content` array
- Extract `acceptanceCriteria` from: custom field `customfield_10014` OR look for "Acceptance Criteria" section heading in plain description text

### Step 4: Return Normalized Object
```typescript
return {
  ticketId: issue.key,
  summary: fields.summary,
  description: plainTextDescription,
  issueType: fields.issuetype?.name ?? "Unknown",
  priority: fields.priority?.name ?? "Medium",
  status: fields.status?.name ?? "Unknown",
  assignee: fields.assignee?.displayName ?? null,
  reporter: fields.reporter?.displayName ?? null,
  labels: fields.labels ?? [],
  components: fields.components?.map(c => c.name) ?? [],
  acceptanceCriteria: extractedAC,
  attachments: fields.attachment?.map(a => ({ filename: a.filename, url: a.content, mimeType: a.mimeType })) ?? [],
  fetchedAt: new Date().toISOString()
}
```

---

## Error Codes (for frontend display)
| Code | HTTP Status | User Message |
|------|------------|--------------|
| `JIRA_AUTH_FAILED` | 401 | "Invalid JIRA credentials. Please check Settings." |
| `JIRA_TICKET_NOT_FOUND` | 404 | "Ticket not found. Check the ticket ID and project key." |
| `JIRA_RATE_LIMITED` | 429 | "JIRA rate limit hit. Retrying shortly..." |
| `JIRA_TIMEOUT` | N/A | "JIRA API timed out. Check your connection." |
| `JIRA_NOT_CONFIGURED` | N/A | "JIRA is not configured. Go to Settings." |

---

## Edge Cases
- Description with only images: `description = ""`
- Ticket with no priority set: default to `"Medium"`
- Acceptance Criteria in description but not in custom field: use regex `/(AC|Acceptance Criteria):\s*([\s\S]+?)(?=\n\n|$)/i`

---

## Dependencies
- `axios` (HTTP client)
- `utils/encryption.ts` (decrypt token)
- `utils/validators.ts` (validate ticketId before call)
- `utils/db.ts` (read settings)

---

## Learning Log (Annealing)
| Date | Error | Fix | Notes |
|------|-------|-----|-------|
| — | — | — | No errors yet |
