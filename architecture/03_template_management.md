# SOP 03: Template Management (PDF Upload & Parsing)
**Layer:** 1 — Architecture  
**Services:** `backend/src/services/pdf-parser.ts`  
**Routes:** `backend/src/routes/templates.routes.ts`  
**Status:** ✅ Approved — Phase 1

---

## Goal
Accept a user-uploaded PDF template, extract its text content, detect its structural sections, store in SQLite, and make it available as prompt context for the LLM.

---

## Upload Flow

### Step 1: Receive Upload
- Route: `POST /api/templates/upload`
- Middleware: `multer({ dest: 'uploads/', limits: { fileSize: 5 * 1024 * 1024 } })` (BR-06: 5MB max)
- Allowed MIME types: `application/pdf` only — reject others with HTTP 400

### Step 2: Validate File
- Check `mimetype === 'application/pdf'`
- Check file size `<= 5MB`
- Reject with 400 if either fails

### Step 3: Extract Text
```typescript
import pdf from 'pdf-parse';
const buffer = fs.readFileSync(file.path);
const data = await pdf(buffer);
const rawText = data.text;  // Full plain text
```
- If `rawText.trim().length === 0` → PDF is image-only → throw `PDF_NO_TEXT_CONTENT`
- Fallback: Store record with `raw_text = null` and use default template

### Step 4: Detect Sections
Parse section headings using these heuristics (in order):
1. Lines that are ALL CAPS: `^[A-Z][A-Z\s]+$`
2. Numbered sections: `^\d+[\.\)]\s+\w+`
3. Lines ending with `:` that are fewer than 60 characters
4. Lines starting with `#` (Markdown headings)

Store detected sections as a JSON array in the `sections` column.

### Step 5: Save to Database
```sql
INSERT INTO templates (id, name, raw_text, sections, is_default, uploaded_at)
VALUES (uuid(), ?, ?, ?, 1, datetime('now'))
```
- Set `is_default = 1` for newly uploaded template
- Set all previous templates to `is_default = 0`

### Step 6: Clean Up
- Delete the temp file from `uploads/` after processing (move content to DB)
- OR keep original file in `uploads/{id}.pdf` for download/preview purposes

---

## GET /api/templates
Returns list of all templates:
```json
[{
  "templateId": "...",
  "name": "testplan.pdf",
  "sections": ["Objective", "Scope", "Test Cases", "Risks"],
  "isDefault": true,
  "uploadedAt": "..."
}]
```

---

## Error Codes
| Code | Cause |
|------|-------|
| `PDF_TOO_LARGE` | File > 5MB |
| `PDF_INVALID_TYPE` | Not a PDF |
| `PDF_NO_TEXT_CONTENT` | Image-only PDF — no extractable text |
| `PDF_PARSE_ERROR` | Corrupted or malformed PDF |

---

## Default Template
If no templates exist in DB, the LLM integration (SOP 02) uses a built-in Markdown template.
This ensures the system works out of the box without requiring a PDF upload.

---

## Dependencies
- `pdf-parse` npm package
- `multer` npm package
- `uuid` npm package
- `utils/db.ts`
- `fs` (Node.js built-in)

---

## Learning Log (Annealing)
| Date | Error | Fix | Notes |
|------|-------|-----|-------|
| — | — | — | No errors yet |
