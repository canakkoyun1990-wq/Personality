import { canonicalJson, sha256 } from './hash.js';
import type {
  BehaviorPatternType,
  BigFiveResearchBundleV01,
  ParticipantSplitAssignment,
  ResearchContractIssue,
} from './types.js';

export const PILOT_STUDY_ID = 'PBM-BF-CAL-PILOT-001';
export const PILOT_FEATURE_SET_VERSION = '0.1';
export const PILOT_FEATURE_SET_ID = 'PBM-V05-BF-PILOT-FEATURES-001';

export const PILOT_PATTERN_TYPES: readonly BehaviorPatternType[] = [
  'responsivity',
  'reciprocity',
  'conversation_initiation_tendency',
  'repair_initiation_tendency',
  'conflict_avoidance',
  'reassurance_seeking_tendency',
  'self_disclosure_tendency',
  'directness_tendency',
  'boundary_setting_tendency',
  'withdrawal_tendency',
] as const;

export const PILOT_FEATURE_SET_DESCRIPTOR = {
  featureSetId: PILOT_FEATURE_SET_ID,
  featureSetVersion: PILOT_FEATURE_SET_VERSION,
  patternTypes: PILOT_PATTERN_TYPES,
  primaryScope: 'focal_general',
  primaryValue: 'support_rate',
  metaEvidenceRole: 'eligibility_audit_stratification',
} as const;

export const PILOT_FEATURE_SET_HASH = sha256(canonicalJson(PILOT_FEATURE_SET_DESCRIPTOR));

const FORBIDDEN_FIELD_NAMES = new Set([
  'rawMessageText',
  'rawMessages',
  'rawWhatsappExport',
  'rawWhatsAppExport',
  'phoneNumber',
  'phoneNumbers',
  'contactName',
  'contactNames',
  'counterpartRealIdentity',
  'counterpartRealName',
  'mediaContent',
  'messageQuotation',
  'messageQuotations',
  'freeTextParticipantNotes',
  'selfReportHint',
  'selfReportHints',
]);

function issue(code: ResearchContractIssue['code'], message: string, relatedIds: string[] = []): ResearchContractIssue {
  return { code, message, relatedIds };
}

function forbiddenFields(value: unknown, path = '$', out: string[] = []): string[] {
  if (!value || typeof value !== 'object') return out;
  if (Array.isArray(value)) {
    value.forEach((item, index) => forbiddenFields(item, `${path}[${index}]`, out));
    return out;
  }
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const next = `${path}.${key}`;
    if (FORBIDDEN_FIELD_NAMES.has(key)) out.push(next);
    forbiddenFields(child, next, out);
  }
  return out;
}

export function validateResearchBundle(bundle: BigFiveResearchBundleV01 & Record<string, unknown>): ResearchContractIssue[] {
  const issues: ResearchContractIssue[] = [];
  if (bundle.schemaVersion !== '0.1.0') issues.push(issue('INVALID_SCHEMA_VERSION', 'Research bundle schemaVersion must be 0.1.0.'));
  if (!bundle.study?.studyId) issues.push(issue('STUDY_ID_REQUIRED', 'studyId is required.'));
  if (!bundle.participant?.researchParticipantId) issues.push(issue('PARTICIPANT_PSEUDONYM_REQUIRED', 'A study-local participant pseudonym is required.'));
  if (!bundle.participant?.consentVersion || !bundle.participant?.consentedAt) issues.push(issue('CONSENT_PROVENANCE_REQUIRED', 'Consent version and timestamp are required.'));

  if (bundle.privacy?.rawChatExported !== false) issues.push(issue('RAW_CHAT_EXPORT_FORBIDDEN', 'Raw chat export is forbidden in the default central research bundle.'));
  if (bundle.study?.studyPhase === 'pilot' && bundle.privacy?.rawTextCloudProcessing !== false) issues.push(issue('RAW_TEXT_CLOUD_PROCESSING_FORBIDDEN', 'Pilot default forbids cloud processing of raw chat text.'));
  if (bundle.privacy?.counterpartDirectIdentifiersExported !== false) issues.push(issue('COUNTERPART_IDENTIFIER_EXPORT_FORBIDDEN', 'Counterpart direct identifiers are forbidden.'));

  for (const path of forbiddenFields(bundle)) issues.push(issue('FORBIDDEN_CENTRAL_FIELD', `Forbidden central research field at ${path}.`, [path]));

  const participantId = bundle.participant?.researchParticipantId;
  if (participantId && bundle.communication?.focalSubjectResearchId !== participantId) issues.push(issue('SUBJECT_ID_MISMATCH', 'Communication focal subject must match participant pseudonym.'));
  if (participantId && bundle.questionnaire?.subjectResearchId !== participantId) issues.push(issue('SUBJECT_ID_MISMATCH', 'Questionnaire subject must match participant pseudonym.'));

  const window = bundle.communication?.observationWindow;
  if (!window?.from || !window?.to || !window?.policyId) issues.push(issue('OBSERVATION_WINDOW_REQUIRED', 'Observation window and policy are required.'));
  if (!bundle.study?.featureSetVersion) issues.push(issue('FEATURE_SET_VERSION_REQUIRED', 'Feature-set version is required.'));
  if (bundle.study?.featureSetVersion && bundle.processing?.featureSetVersion !== bundle.study.featureSetVersion) issues.push(issue('FEATURE_SET_MISMATCH', 'Study and processing feature-set versions differ.'));
  if (bundle.study?.studyPhase === 'pilot' && bundle.study.featureSetVersion !== PILOT_FEATURE_SET_VERSION) issues.push(issue('FEATURE_SET_MISMATCH', 'Pilot feature-set version does not match the frozen CV-0 feature contract.'));

  const patterns = bundle.communication?.focalGeneralPatterns ?? [];
  const seen = new Set<string>();
  for (const pattern of patterns) {
    if (seen.has(pattern.patternType)) issues.push(issue('DUPLICATE_PATTERN_TYPE', 'Duplicate focal-general pattern type.', [pattern.patternType]));
    seen.add(pattern.patternType);
  }
  const missing = PILOT_PATTERN_TYPES.filter((type) => !seen.has(type));
  if (bundle.study?.studyPhase === 'pilot' && missing.length) issues.push(issue('PATTERN_SET_INCOMPLETE', 'Pilot bundle must retain one record for each frozen V0.5 pattern type, including unavailable patterns.', [...missing]));

  const q = bundle.questionnaire;
  if (!q?.questionnaireResultId || !q?.instrumentId || !q?.instrumentVersionId || !q?.definitionHash) issues.push(issue('QUESTIONNAIRE_PROVENANCE_REQUIRED', 'Questionnaire result, instrument version, and definition hash are required.'));
  if (!q?.measurementUseId || !q?.measurementRole) issues.push(issue('MEASUREMENT_ROLE_REQUIRED', 'Questionnaire measurement-use provenance is required.'));

  const p = bundle.processing;
  if (!p?.repositoryCommit || !p?.patternEngineVersion || !p?.psychometricsVersion || !p?.observationWindowPolicyId || Object.keys(p?.configHashes ?? {}).length === 0) {
    issues.push(issue('PROCESSING_PROVENANCE_REQUIRED', 'Repository/package/config processing provenance is incomplete.'));
  }

  if (bundle.split) {
    if (bundle.split.studyId !== bundle.study.studyId) issues.push(issue('SPLIT_STUDY_MISMATCH', 'Split assignment study does not match bundle study.'));
    if (bundle.split.researchParticipantId !== participantId) issues.push(issue('SPLIT_PARTICIPANT_MISMATCH', 'Split assignment participant does not match bundle participant.'));
  }

  return [...new Map(issues.map((x) => [`${x.code}:${x.message}:${x.relatedIds.join('|')}`, x])).values()];
}

export function validateParticipantSplitAssignments(assignments: ParticipantSplitAssignment[]): ResearchContractIssue[] {
  const issues: ResearchContractIssue[] = [];
  const groups = new Map<string, ParticipantSplitAssignment[]>();
  for (const assignment of assignments) {
    const key = `${assignment.studyId}::${assignment.modelGenerationId ?? 'none'}::${assignment.researchParticipantId}`;
    groups.set(key, [...(groups.get(key) ?? []), assignment]);
  }
  for (const rows of groups.values()) {
    const datasets = new Set(rows.map((x) => x.dataset));
    const splits = new Set(rows.map((x) => x.split));
    if (datasets.size > 1 || splits.size > 1) {
      issues.push(issue(
        'PARTICIPANT_SPLIT_LEAKAGE',
        'A participant appears in more than one dataset/split family for the same study and model generation.',
        [rows[0]?.researchParticipantId ?? 'unknown', ...datasets, ...splits],
      ));
    }
  }
  return issues;
}
