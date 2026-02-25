/**
 * Input validation utilities — all validation is done server-side (BR-02, BR-03)
 */

/** Validates JIRA ticket ID format: PROJECT-123 (uppercase letters + hyphen + digits) */
export function validateTicketId(id: string): boolean {
    return /^[A-Z]+-\d+$/.test(id.trim());
}

/** Validates a URL by attempting to parse it with the native URL constructor */
export function validateUrl(url: string): boolean {
    try {
        const parsed = new URL(url);
        return ['http:', 'https:'].includes(parsed.protocol);
    } catch {
        return false;
    }
}

/** Checks that a string is non-empty after trimming */
export function validateNonEmpty(value: string | undefined | null): boolean {
    return typeof value === 'string' && value.trim().length > 0;
}

/** Validates LLM provider string */
export function validateProvider(provider: string): provider is 'groq' | 'ollama' {
    return provider === 'groq' || provider === 'ollama';
}

/** Sanitizes a JIRA ticket ID (trims and uppercases) */
export function sanitizeTicketId(id: string): string {
    return id.trim().toUpperCase();
}

/** Returns a structured validation error object */
export function validationError(field: string, message: string) {
    return {
        error: 'VALIDATION_ERROR',
        field,
        message,
    };
}
