import fs from 'fs';
import pdf from 'pdf-parse';

export interface ParsedTemplate {
    rawText: string;
    sections: string[];
}

/**
 * Extracts text content from a PDF buffer.
 * Detects structural section headings for use as template context.
 * Per SOP 03 — Template Management.
 */
export async function parsePdfTemplate(filePath: string): Promise<ParsedTemplate> {
    const buffer = fs.readFileSync(filePath);

    let data: { text: string };
    try {
        data = await pdf(buffer);
    } catch {
        throw { code: 'PDF_PARSE_ERROR', message: 'Failed to parse PDF. The file may be corrupted.' };
    }

    const rawText = data.text?.trim() ?? '';
    if (!rawText || rawText.length < 10) {
        throw {
            code: 'PDF_NO_TEXT_CONTENT',
            message: 'No extractable text found in PDF. It may be a scanned/image-only PDF.',
        };
    }

    const sections = detectSections(rawText);

    return { rawText, sections };
}

/**
 * Detects section headings in extracted PDF text using multiple heuristics.
 * Per SOP 03 — Step 4: Detect Sections.
 */
function detectSections(text: string): string[] {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const sections: string[] = [];
    const seen = new Set<string>();

    for (const line of lines) {
        if (line.length > 100) continue; // Too long to be a heading

        const isSection =
            // Numbered heading: "1. Introduction" or "1) Overview"
            /^\d+[\.\)]\s+\w/.test(line) ||
            // ALL CAPS heading: "OBJECTIVE" or "TEST CASES"
            (/^[A-Z][A-Z\s\-]+$/.test(line) && line.length > 3) ||
            // Markdown heading: "# Objective" or "## Test Cases"
            /^#{1,3}\s+\w/.test(line) ||
            // Short line ending with colon: "Scope:" or "Assumptions:"
            (/^[A-Z][a-zA-Z\s]+:$/.test(line) && line.length < 60);

        if (isSection && !seen.has(line)) {
            seen.add(line);
            sections.push(line);
        }
    }

    return sections;
}

/** Cleans up a temp uploaded file after processing */
export function cleanupUploadedFile(filePath: string): void {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch {
        console.warn(`[PDF] Could not delete temp file: ${filePath}`);
    }
}
