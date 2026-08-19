import { canonicalJson, sha256 } from './hash.js';
import type { SelfReportEntry, SelfReportEntryInput, SelfReportIssue } from './types.js';

export const SELF_REPORT_SCHEMA_VERSION = '0.7.0' as const;
export const SELF_REPORT_PRODUCER = { name: 'self-report', version: '0.7.0' } as const;

function issue(code: SelfReportIssue['code'], severity: SelfReportIssue['severity'], message: string, ids: string[] = []): SelfReportIssue {
  return { code, severity, message, relatedIds: ids };
}

export function validateSelfReportEntryInput(input: SelfReportEntryInput): SelfReportIssue[] {
  const issues: SelfReportIssue[] = [];
  if (!input.subjectId.trim()) issues.push(issue('MISSING_SUBJECT', 'error', 'Self-report subjectId is required.', [input.id]));
  if (!input.text.trim()) issues.push(issue('EMPTY_TEXT', 'error', 'Self-report text cannot be empty.', [input.id]));
  if (input.capturedAt !== null && Number.isNaN(Date.parse(input.capturedAt))) {
    issues.push(issue('INVALID_CAPTURE_TIME', 'error', 'capturedAt must be null or an ISO-compatible timestamp.', [input.id]));
  }
  if (input.elicitation.mode !== 'spontaneous_free_text' && !input.elicitation.promptText && !input.elicitation.promptRef) {
    issues.push(issue('PROMPT_PROVENANCE_MISSING', 'warning', 'Prompted self-report should retain prompt text or prompt reference.', [input.id]));
  }
  return issues;
}

export function captureSelfReport(input: SelfReportEntryInput): { entry: SelfReportEntry; issues: SelfReportIssue[] } {
  const issues = validateSelfReportEntryInput(input);
  if (issues.some((x) => x.severity === 'error')) {
    const error = new Error(issues.map((x) => x.message).join(' '));
    (error as Error & { issues?: SelfReportIssue[] }).issues = issues;
    throw error;
  }
  const normalized = {
    ...structuredClone(input),
    sourceRef: input.sourceRef ?? null,
    supersedesEntryId: input.supersedesEntryId ?? null,
  };
  const contentHash = sha256(canonicalJson({
    subjectId: normalized.subjectId,
    text: normalized.text,
    locale: normalized.locale,
    capturedAt: normalized.capturedAt,
    source: normalized.source,
    sourceRef: normalized.sourceRef,
    elicitation: normalized.elicitation,
    supersedesEntryId: normalized.supersedesEntryId,
  }));
  return {
    entry: {
      ...normalized,
      schemaVersion: SELF_REPORT_SCHEMA_VERSION,
      producer: SELF_REPORT_PRODUCER,
      contentHash,
    },
    issues,
  };
}
