import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { parsePdfTemplate, cleanupUploadedFile } from '../services/pdf-parser';
import { getAllTemplates, getTemplateById, insertTemplate, deleteTemplate } from '../utils/db';

const router = Router();

// Ensure uploads directory exists
const UPLOADS_DIR = path.join(__dirname, '../../uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Multer config — BR-06: max 5MB, PDF only
const upload = multer({
    dest: UPLOADS_DIR,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('PDF_INVALID_TYPE'));
        }
    },
});

/** GET /api/templates — List all uploaded templates */
router.get('/', (_req: Request, res: Response) => {
    const templates = getAllTemplates();
    res.json({
        templates: templates.map((t) => {
            const tmpl = t as Record<string, unknown>;
            return {
                templateId: tmpl.id,
                name: tmpl.name,
                sections: JSON.parse((tmpl.sections as string) ?? '[]'),
                isDefault: tmpl.is_default === 1,
                uploadedAt: tmpl.uploaded_at,
            };
        }),
    });
});

/** POST /api/templates/upload — Upload and parse a PDF template */
router.post('/upload', (req: Request, res: Response) => {
    upload.single('template')(req, res, async (err) => {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'PDF_TOO_LARGE', message: 'File exceeds 5MB limit.' });
        }
        if (err) {
            return res.status(400).json({ error: err.message ?? 'Upload failed.' });
        }
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded.' });
        }

        const tempPath = req.file.path;

        try {
            const { rawText, sections } = await parsePdfTemplate(tempPath);

            const templateId = uuidv4();
            insertTemplate({
                id: templateId,
                name: req.file.originalname,
                raw_text: rawText,
                sections: JSON.stringify(sections),
            });

            cleanupUploadedFile(tempPath);

            res.json({
                success: true,
                template: {
                    templateId,
                    name: req.file.originalname,
                    sections,
                    isDefault: true,
                    uploadedAt: new Date().toISOString(),
                },
            });
        } catch (parseErr: unknown) {
            cleanupUploadedFile(tempPath);
            const error = parseErr as { code?: string; message?: string };
            const statusMap: Record<string, number> = {
                PDF_NO_TEXT_CONTENT: 422,
                PDF_PARSE_ERROR: 422,
            };
            const status = statusMap[error.code ?? ''] ?? 500;
            res.status(status).json({ error: error.code ?? 'PDF_ERROR', message: error.message });
        }
    });
});

/** DELETE /api/templates/:id — Remove a template */
router.delete('/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const tmpl = getTemplateById(id);
    if (!tmpl) {
        return void res.status(404).json({ error: 'Template not found.' });
    }
    deleteTemplate(id);
    res.json({ success: true });
});

export default router;
