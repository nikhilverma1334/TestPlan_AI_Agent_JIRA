# SOP 05: Security Architecture
**Layer:** 1 — Architecture  
**Services:** `backend/src/utils/encryption.ts`, `backend/src/utils/validators.ts`  
**Status:** ✅ Approved — Phase 1

---

## Goal
Ensure all API credentials are stored securely, inputs are validated and sanitized, and the application is hardened for local deployment.

---

## 1. Credential Encryption (AES-256-GCM)

### Why AES-256-GCM
- Built into Node.js `crypto` (no extra dependency)
- 256-bit key strength
- GCM mode provides authenticated encryption (detects tampering)
- Produces: `iv (16 bytes) + authTag (16 bytes) + ciphertext`

### Implementation Pattern (encryption.ts)
```typescript
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32;

// Derive a stable 32-byte key from ENCRYPTION_KEY env variable
function getDerivedKey(): Buffer {
  const secret = process.env.ENCRYPTION_KEY ?? 'default-dev-secret-change-this';
  const salt = 'intelligent-testplan-agent-v1';
  return scryptSync(secret, salt, KEY_LENGTH);
}

export function encrypt(plaintext: string): string {
  const key = getDerivedKey();
  const iv = randomBytes(16);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  // Store as: iv:authTag:ciphertext (all hex)
  return [iv.toString('hex'), authTag.toString('hex'), encrypted.toString('hex')].join(':');
}

export function decrypt(stored: string): string {
  const [ivHex, authTagHex, encryptedHex] = stored.split(':');
  const key = getDerivedKey();
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(encryptedHex, 'hex')), decipher.final()]);
  return decrypted.toString('utf8');
}
```

### Usage Pattern
```typescript
// Before storing to DB:
const encryptedToken = encrypt(rawApiToken);
db.run('UPDATE settings SET jira_api_token_encrypted = ?', [encryptedToken]);

// Before using for API call:
const rawToken = decrypt(encryptedToken);
```

---

## 2. Input Validation (validators.ts)

### JIRA Ticket ID
```typescript
export function validateTicketId(id: string): boolean {
  return /^[A-Z]+-\d+$/.test(id.trim());
}
```

### URL Validation
```typescript
export function validateUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}
```

### API Key Format (basic)
```typescript
export function validateNonEmpty(value: string): boolean {
  return value?.trim().length > 0;
}
```

---

## 3. CORS Configuration

```typescript
// In index.ts
import cors from 'cors';

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false
}));
```

---

## 4. API Response — Secrets Never Leaked

When returning settings to the frontend, NEVER include decrypted keys:
```typescript
// GOOD — mask the key
{ jiraApiToken: "••••••••••••••••" }

// GOOD — return only connection status
{ isConnected: true }

// BAD — never do this
{ jiraApiToken: "ATATT3xFfGF0..." }
```

---

## 5. File Upload Security

```typescript
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024 },         // BR-06: 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});
```

---

## 6. Environment Variables (`.env.example`)

```bash
# Server
PORT=3001
NODE_ENV=development

# Encryption (CHANGE THIS in production!)
ENCRYPTION_KEY=your-strong-secret-key-min-32-chars

# JIRA (optional — can also be set via Settings UI)
JIRA_BASE_URL=
JIRA_EMAIL=
JIRA_API_TOKEN=

# LLM (optional — can also be set via Settings UI)
GROQ_API_KEY=
OLLAMA_BASE_URL=http://localhost:11434
```

---

## 7. .gitignore Requirements
```
.env
*.env.local
backend/data/
backend/uploads/
backend/.tmp/
node_modules/
```

---

## Behavioral Rule Mapping
| BR | Implementation |
|----|----------------|
| BR-01 | `encryption.ts` — keys never in API response body |
| BR-03 | `.gitignore` includes `.env` and `data/` |
| BR-06 | `multer` fileSize limit + fileFilter |
| BR-07 | CORS restricted to localhost only |
| BR-10 | AES-256-GCM implemented in `encryption.ts` |

---

## Learning Log (Annealing)
| Date | Error | Fix | Notes |
|------|-------|-----|-------|
| — | — | — | No errors yet |
