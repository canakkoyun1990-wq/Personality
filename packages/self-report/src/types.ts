export interface ProducerRef {
  name: string;
  version: string;
}

export type SelfReportSource =
  | 'user_entry'
  | 'imported_note'
  | 'research_import'
  | 'synthetic_test';

export type SelfReportElicitationMode =
  | 'spontaneous_free_text'
  | 'prompted_general'
  | 'prompted_contextual'
  | 'pattern_feedback'
  | 'event_feedback'
  | 'coverage_context';

export interface SelfReportElicitation {
  mode: SelfReportElicitationMode;
  promptText: string | null;
  promptRef: string | null;
}

export interface SelfReportEntryInput {
  id: string;
  subjectId: string;
  text: string;
  locale: string | null;
  capturedAt: string | null;
  source: SelfReportSource;
  sourceRef?: string | null;
  elicitation: SelfReportElicitation;
  supersedesEntryId?: string | null;
}

export interface SelfReportEntry extends SelfReportEntryInput {
  sourceRef: string | null;
  supersedesEntryId: string | null;
  schemaVersion: string;
  producer: ProducerRef;
  contentHash: string;
}

export type SelfReportClaimType =
  | 'self_description'
  | 'felt_experience'
  | 'behavioral_tendency'
  | 'context_difference'
  | 'event_interpretation'
  | 'representativeness_feedback'
  | 'observability_context'
  | 'factual_context'
  | 'other';

export type SelfReportTargetType =
  | 'self'
  | 'relationship'
  | 'event'
  | 'behavior_pattern'
  | 'communication_scope'
  | 'other';

export type SelfReportTemporalScope =
  | { kind: 'current'; status: 'explicit' | 'derived' }
  | { kind: 'bounded_period'; from: string | null; to: string | null; status: 'explicit' | 'derived' | 'unresolved' }
  | { kind: 'event_time'; eventRef: string | null; status: 'explicit' | 'derived' | 'unresolved' }
  | { kind: 'habitual_general'; status: 'explicit' | 'derived' }
  | { kind: 'lifetime_general'; status: 'explicit' | 'derived' }
  | { kind: 'future_expectation'; status: 'explicit' | 'derived' }
  | { kind: 'unspecified'; status: 'unresolved' };

export interface SelfReportContextScope {
  relationshipIds: string[];
  relationshipTypes: string[];
  situationTags: string[];
  channelTags: string[];
  scopeStatus: 'explicit' | 'derived' | 'unresolved';
}

export type SelfReportStance = 'asserted' | 'tentative' | 'ambivalent' | 'denied' | 'unclear';

export interface SelfReportAnchorRef {
  channel: 'communication' | 'self_report';
  objectType:
    | 'behavior_pattern'
    | 'semantic_social_event'
    | 'interaction_episode'
    | 'message'
    | 'relationship'
    | 'self_report_entry'
    | 'other';
  objectId: string;
}

export interface SelfReportModelSupport {
  score?: number;
  scale: 'adapter_native' | 'normalized_0_1';
  calibrationStatus: 'uncalibrated' | 'calibrated';
  calibrationRef?: string;
}

export type SelfReportStructuringMethod = 'explicit_user_structure' | 'human_annotation' | 'model_adapter' | 'import_mapping';

export interface SelfReportClaimInput {
  claimType: SelfReportClaimType;
  targetType: SelfReportTargetType;
  statement: string;
  stance: SelfReportStance;
  temporalScope: SelfReportTemporalScope;
  contextScope: SelfReportContextScope;
  constructTags: string[];
  anchorRefs: SelfReportAnchorRef[];
  support?: SelfReportModelSupport;
}

export interface SelfReportClaim extends SelfReportClaimInput {
  id: string;
  entryId: string;
  subjectId: string;
  schemaVersion: string;
  producer: ProducerRef;
  extractionRunId: string;
}

export interface SelfReportExtractionRun {
  id: string;
  entryId: string;
  entryContentHash: string;
  method: SelfReportStructuringMethod;
  producer: ProducerRef;
  adapterId: string | null;
  adapterVersion: string | null;
  modelId: string | null;
  modelVersion: string | null;
  nondeterminism: 'deterministic' | 'seeded_best_effort' | 'nondeterministic';
  allowedContextSources: Array<'self_report_entry' | 'explicit_anchor_ids'>;
}

export type SelfReportIssueCode =
  | 'EMPTY_TEXT'
  | 'MISSING_SUBJECT'
  | 'INVALID_CAPTURE_TIME'
  | 'PROMPT_PROVENANCE_MISSING'
  | 'PATTERN_FEEDBACK_REQUIRES_ANCHOR'
  | 'EVENT_FEEDBACK_REQUIRES_ANCHOR'
  | 'CLAIM_STATEMENT_EMPTY'
  | 'CLAIM_SUBJECT_MISMATCH'
  | 'TEMPORAL_SCOPE_INVALID'
  | 'MODEL_SUPPORT_INVALID'
  | 'FORBIDDEN_QUESTIONNAIRE_ANCHOR'
  | 'DUPLICATE_CLAIM'
  | 'EXTERNAL_CONTENT_NOT_ALLOWED';

export interface SelfReportIssue {
  code: SelfReportIssueCode;
  severity: 'warning' | 'error';
  message: string;
  relatedIds: string[];
}

export interface SelfReportEvidenceEdge {
  id: string;
  fromId: string;
  fromType: 'self_report_claim' | 'self_report_result';
  relation: 'derived_from' | 'anchored_to';
  toId: string;
  toType:
    | 'self_report_entry'
    | 'behavior_pattern'
    | 'semantic_social_event'
    | 'interaction_episode'
    | 'message'
    | 'relationship'
    | 'other';
  externalChannel: 'self_report' | 'communication' | null;
  producer: ProducerRef;
}

export interface SelfReportResult {
  id: string;
  sourceChannel: 'self_report';
  subjectId: string;
  entry: SelfReportEntry;
  extractionRun: SelfReportExtractionRun;
  claims: SelfReportClaim[];
  evidenceEdges: SelfReportEvidenceEdge[];
  issues: SelfReportIssue[];
  schemaVersion: string;
  producer: ProducerRef;
}

export interface StructureSelfReportOptions {
  method?: SelfReportStructuringMethod;
  adapterId?: string | null;
  adapterVersion?: string | null;
  modelId?: string | null;
  modelVersion?: string | null;
  nondeterminism?: 'deterministic' | 'seeded_best_effort' | 'nondeterministic';
}
