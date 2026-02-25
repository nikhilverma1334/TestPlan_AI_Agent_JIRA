import initSqlJs from 'sql.js';
import path from 'path';
import fs from 'fs';

// Constants
const DATA_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'app.db');

let db: initSqlJs.Database;
let SQL: initSqlJs.SqlJsStatic;

/**
 * Persists the in-memory database to the disk.
 */
function persist() {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
}

/**
 * Initializes the database.
 */
export async function initializeDatabase(): Promise<void> {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    SQL = await initSqlJs();

    if (fs.existsSync(DB_PATH)) {
        const fileBuffer = fs.readFileSync(DB_PATH);
        db = new SQL.Database(fileBuffer);
    } else {
        db = new SQL.Database();
    }

    // Create tables if they don't exist
    db.run(`
    -- Settings table (single row, upserted via id=1)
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

    -- Templates table
    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      raw_text TEXT,
      sections TEXT DEFAULT '[]',
      is_default INTEGER DEFAULT 0,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- History table
    CREATE TABLE IF NOT EXISTS history (
      id TEXT PRIMARY KEY,
      ticket_id TEXT NOT NULL,
      ticket_data TEXT,
      plan_markdown TEXT,
      provider TEXT,
      model_used TEXT,
      template_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

    // Ensure settings row exists
    const settingsCount = db.exec("SELECT count(*) as count FROM settings WHERE id = 1")[0].values[0][0];
    if (settingsCount === 0) {
        db.run("INSERT INTO settings (id) VALUES (1)");
    }

    persist();
    console.log(`[DB] WebAssembly SQLite (sql.js) initialized at: ${DB_PATH}`);
}

// ─── Settings Queries ──────────────────────────────────────────────────────

export function getSettings() {
    const res = db.exec("SELECT * FROM settings WHERE id = 1");
    if (res.length === 0) return undefined;

    const columns = res[0].columns;
    const values = res[0].values[0];

    const obj: any = {};
    columns.forEach((col, i) => {
        obj[col] = values[i];
    });
    return obj;
}

export function updateSettings(fields: Record<string, any>) {
    const keys = Object.keys(fields);
    if (keys.length === 0) return;

    const assignments = keys.map(k => `${k} = ?`).join(', ');
    const values = Object.values(fields);

    db.run(`UPDATE settings SET ${assignments}, updated_at = CURRENT_TIMESTAMP WHERE id = 1`, values);
    persist();
}

// ─── Templates Queries ─────────────────────────────────────────────────────

export function getAllTemplates() {
    const res = db.exec("SELECT * FROM templates ORDER BY uploaded_at DESC");
    if (res.length === 0) return [];

    const columns = res[0].columns;
    return res[0].values.map(row => {
        const obj: any = {};
        columns.forEach((col, i) => {
            obj[col] = row[i];
        });
        return obj;
    });
}

export function getTemplateById(id: string) {
    const res = db.exec("SELECT * FROM templates WHERE id = ?", [id]);
    if (res.length === 0) return undefined;

    const columns = res[0].columns;
    const values = res[0].values[0];
    const obj: any = {};
    columns.forEach((col, i) => {
        obj[col] = values[i];
    });
    return obj;
}

export function getDefaultTemplate() {
    const res = db.exec("SELECT * FROM templates WHERE is_default = 1 LIMIT 1");
    if (res.length === 0) return undefined;

    const columns = res[0].columns;
    const values = res[0].values[0];
    const obj: any = {};
    columns.forEach((col, i) => {
        obj[col] = values[i];
    });
    return obj;
}

export function insertTemplate(template: {
    id: string;
    name: string;
    raw_text: string;
    sections: string;
}) {
    db.run('UPDATE templates SET is_default = 0');
    db.run(`
    INSERT INTO templates (id, name, raw_text, sections, is_default)
    VALUES (?, ?, ?, ?, 1)
  `, [template.id, template.name, template.raw_text, template.sections]);
    persist();
}

export function deleteTemplate(id: string) {
    db.run('DELETE FROM templates WHERE id = ?', [id]);
    persist();
}

// ─── History Queries ───────────────────────────────────────────────────────

export function getAllHistory() {
    const res = db.exec("SELECT id, ticket_id, provider, model_used, template_id, created_at FROM history ORDER BY created_at DESC");
    if (res.length === 0) return [];

    const columns = res[0].columns;
    return res[0].values.map(row => {
        const obj: any = {};
        columns.forEach((col, i) => {
            obj[col] = row[i];
        });
        return obj;
    });
}

export function getHistoryById(id: string) {
    const res = db.exec("SELECT * FROM history WHERE id = ?", [id]);
    if (res.length === 0) return undefined;

    const columns = res[0].columns;
    const values = res[0].values[0];
    const obj: any = {};
    columns.forEach((col, i) => {
        obj[col] = values[i];
    });
    return obj;
}

export function insertHistory(record: {
    id: string;
    ticket_id: string;
    ticket_data: string;
    plan_markdown: string;
    provider: string;
    model_used: string;
    template_id: string | null;
}) {
    db.run(`
    INSERT INTO history (id, ticket_id, ticket_data, plan_markdown, provider, model_used, template_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [record.id, record.ticket_id, record.ticket_data, record.plan_markdown, record.provider, record.model_used, record.template_id]);
    persist();
}

export function deleteHistory(id: string) {
    db.run('DELETE FROM history WHERE id = ?', [id]);
    persist();
}

export function getRecentTicketIds(): string[] {
    const res = db.exec("SELECT DISTINCT ticket_id FROM history ORDER BY created_at DESC LIMIT 5");
    if (res.length === 0) return [];
    return res[0].values.map(row => row[0] as string);
}

// Allow running directly
if (require.main === module) {
    initializeDatabase().then(() => {
        console.log('[DB] Database ready.');
    });
}
