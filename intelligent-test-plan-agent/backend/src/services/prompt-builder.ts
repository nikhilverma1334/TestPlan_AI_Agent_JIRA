import type { JiraTicket } from './jira-client';

const DEFAULT_TEMPLATE = `# Test Plan: {ticketId}

## 1. Objective
Describe what this test plan aims to validate in 1-2 concise sentences.

## 2. Scope
| Category | Details |
| :--- | :--- |
| **In Scope** | List specific features to be tested |
| **Out of Scope** | List exclusions |

## 3. Test Environment
| Component | Requirement |
| :--- | :--- |
| **Browsers** | e.g. Chrome, Safari, Edge |
| **Devices** | e.g. Desktop, Mobile (iOS/Android) |
| **Tools** | e.g. JIRA, Postman, Selenium |

## 4. Test Cases
| ID | Scenario | Type | Priority | Steps | Expected Result |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-001** | [Happy Path Title] | Positive | High | 1. Step one<br>2. Step two | Successful outcome |
| **TC-002** | [Negative Case Title] | Negative | High | 1. Invalid input... | Error message displayed |
| **TC-003** | [Edge Case Title] | Edge | Medium | 1. Extreme value... | System handles gracefully |

## 5. Risks & Mitigations
| Risk | Mitigation |
| :--- | :--- |
| Data loss during sync | Automated backups before test run |
| Environment downtime | Use secondary staging server |`;

/**
 * Builds the system prompt for the LLM.
 * Per SOP 02 — LLM Integration.
 */
export function buildSystemPrompt(): string {
    return `You are a senior QA Engineer with 10+ years of experience writing comprehensive test plans.

Your task is to generate a detailed, professional test plan based on the JIRA ticket provided.

CRITICAL RULES:
1. Follow EXACTLY the template structure provided — use the same section headings.
2. Base ALL test scenarios specifically on the ticket's description and acceptance criteria.
3. USE TABLES: Present the "Test Cases" section using a Markdown table for clarity. 
   - Table columns MUST be: ID, Scenario, Type (Pos/Neg/Edge), Priority, Steps, Expected Result.
   - ALWAYS put a blank line BEFORE and AFTER every table.
   - Ensure the separator row (header row) is correct: | --- | --- | ...
4. TABULAR DATA: Use tables for Environment settings, Scope lists, and Risk/Mitigation.
5. NO LONG SPEECHES: Avoid long paragraphs and conversational filler. Be concise, structured, and engineering-focused.
6. Generate at minimum 5 test cases covering: Happy path, Negative cases, Edge cases, Boundary conditions.
7. Format output as clean, well-structured GitHub Flavored Markdown (GFM).
8. Be SPECIFIC — use actual data from the ticket (feature names, flows, values). No generic placeholders.
9. Acceptance criteria should map directly to test cases — one AC item = at least one test case.`;
}

/**
 * Builds the user prompt combining ticket data + template structure.
 * Per SOP 02 — Context Construction section.
 */
export function buildUserPrompt(ticket: JiraTicket, templateText: string): string {
    const usingTemplate = templateText || DEFAULT_TEMPLATE;

    return `## JIRA TICKET DETAILS

**Ticket ID:** ${ticket.ticketId}
**Summary:** ${ticket.summary}
**Issue Type:** ${ticket.issueType}
**Priority:** ${ticket.priority}
**Status:** ${ticket.status}
**Assignee:** ${ticket.assignee ?? 'Unassigned'}
**Labels:** ${ticket.labels.length > 0 ? ticket.labels.join(', ') : 'None'}
**Components:** ${ticket.components.length > 0 ? ticket.components.join(', ') : 'None'}

### Description
${ticket.description || 'No description provided.'}

### Acceptance Criteria
${ticket.acceptanceCriteria || 'No explicit acceptance criteria found. Derive test cases from the description.'}

---

## TEMPLATE STRUCTURE TO FOLLOW

${usingTemplate}

---

## INSTRUCTIONS

Generate a COMPLETE test plan for ticket **${ticket.ticketId}: ${ticket.summary}**.

- Follow the template structure EXACTLY (keep the same section headings).
- Replace all placeholder text with specific, relevant content from the ticket.
- Use Markdown tables for Test Cases and Environment details.
- Avoid conversational text; use professional, structured engineering language.
- Generate at least 5 detailed test cases.
- Output ONLY the test plan — no preamble, no commentary.`;
}

/** Returns the default fallback template text */
export function getDefaultTemplateText(): string {
    return DEFAULT_TEMPLATE;
}
