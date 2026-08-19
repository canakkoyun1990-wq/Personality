export interface ProducerRef {
  name: string;
  version: string;
}

export type QuestionnaireConstructFamily =
  | 'big_five'
  | 'relational'
  | 'interpersonal'
  | 'wellbeing'
  | 'other';

export type LicenseUse = 'personal' | 'research' | 'commercial' | 'redistribution';

export interface QuestionnaireLicenseInfo {
  name: string;
  status: 'public_domain' | 'permission_required' | 'licensed' | 'unknown';
  allowedUses: LicenseUse[];
  copyrightHolder: string | null;
  sourceRef: string;
  notes: string[];
}

export interface QuestionnaireInstrument {
  id: string;
  name: string;
  abbreviation: string | null;
  constructFamily: QuestionnaireConstructFamily;
  description: string;
  canonicalCitation: string | null;
  publisherOrMaintainer: string | null;
}

export type ResponseValue = string | number;

export interface QuestionnaireResponseOption {
  value: ResponseValue;
  label: string;
  score: number;
}

export interface QuestionnaireResponseScale {
  id: string;
  label: string;
  ordered: boolean;
  options: QuestionnaireResponseOption[];
}

export interface QuestionnaireItem {
  id: string;
  order: number;
  responseScaleId: string;
  required: boolean;
  prompt: string | null;
  promptRef: string | null;
  constructTags: string[];
}

export type QuestionnaireScaleKind = 'domain' | 'facet' | 'scale' | 'index';

export interface QuestionnaireItemScoringRule {
  itemId: string;
  transform: 'identity' | 'reverse';
  weight?: number;
}

export type QuestionnaireMissingRule =
  | { strategy: 'require_complete' }
  | { strategy: 'minimum_answered_mean'; minimumAnswered: number };

export interface QuestionnaireScaleDefinition {
  id: string;
  label: string;
  kind: QuestionnaireScaleKind;
  parentScaleId: string | null;
  itemRules: QuestionnaireItemScoringRule[];
  aggregation: 'sum' | 'mean';
  missing: QuestionnaireMissingRule;
  scoreDirection: 'higher_more' | 'higher_less' | 'instrument_defined';
}

export interface QuestionnaireInstrumentVersion {
  id: string;
  instrumentId: string;
  versionLabel: string;
  locale: string;
  status: 'reference' | 'active' | 'deprecated';
  administrationInstructions: string | null;
  administrationInstructionsRef: string | null;
  responseScales: QuestionnaireResponseScale[];
  items: QuestionnaireItem[];
  scales: QuestionnaireScaleDefinition[];
  license: QuestionnaireLicenseInfo;
  sourceRefs: string[];
  definitionHash?: string;
}

export interface RegisteredQuestionnaireInstrument {
  instrument: QuestionnaireInstrument;
  version: QuestionnaireInstrumentVersion;
  definitionHash: string;
}

export interface QuestionnaireResponse {
  id: string;
  itemId: string;
  value: ResponseValue;
}

export interface QuestionnaireProtocolQualityAssessment {
  id: string;
  kind: 'attention_check' | 'careless_response' | 'consistency' | 'custom';
  status: 'passed' | 'flagged' | 'not_assessed';
  methodRef: string;
  details: string[];
}

export interface QuestionnaireAdministration {
  id: string;
  subjectId: string;
  instrumentId: string;
  instrumentVersionId: string;
  definitionHash: string;
  responses: QuestionnaireResponse[];
  qualityAssessments: QuestionnaireProtocolQualityAssessment[];
  status: 'draft' | 'submitted' | 'abandoned';
  startedAt: string | null;
  submittedAt: string | null;
  supersedesAdministrationId: string | null;
  provenance: {
    source: 'user_entry' | 'import' | 'research_import' | 'synthetic_test';
    importRef: string | null;
  };
}

export type QuestionnaireCompletionStatus = 'empty' | 'partial' | 'complete';
export type QuestionnaireScorabilityStatus = 'unscorable' | 'partially_scorable' | 'scorable';
export type QuestionnaireResponseQualityStatus = 'not_assessed' | 'passed_declared_checks' | 'flagged';

export interface QuestionnaireMissingness {
  requiredItemCount: number;
  answeredRequiredItemCount: number;
  missingRequiredItemIds: string[];
  unexpectedResponseItemIds: string[];
}

export interface QuestionnaireProtocolStatus {
  completion: QuestionnaireCompletionStatus;
  scorability: QuestionnaireScorabilityStatus;
  responseQuality: QuestionnaireResponseQualityStatus;
  reasons: string[];
}

export interface QuestionnaireItemScore {
  id: string;
  responseId: string;
  itemId: string;
  scaleId: string;
  rawValue: ResponseValue;
  baseScore: number;
  scoredValue: number;
  transform: 'identity' | 'reverse';
  weight: number;
}

export interface QuestionnaireScaleScore {
  scaleId: string;
  label: string;
  kind: QuestionnaireScaleKind;
  parentScaleId: string | null;
  status: 'scored' | 'insufficient_responses';
  score: number | null;
  answeredItemCount: number;
  requiredItemCount: number;
  missingItemIds: string[];
  itemScoreIds: string[];
  aggregation: 'sum' | 'mean';
  scoringRuleVersion: string;
}

export interface QuestionnaireReferenceStatistic {
  scaleId: string;
  mean?: number;
  standardDeviation?: number;
  percentiles?: Array<{ percentile: number; score: number }>;
}

export interface QuestionnaireReferenceSet {
  id: string;
  instrumentVersionId: string;
  definitionHash: string;
  kind: 'normative' | 'descriptive_reference' | 'local_reference';
  label: string;
  populationDescription: string;
  locale: string | null;
  sampleSize: number | null;
  administrationMode: string | null;
  sourceRef: string;
  statistics: QuestionnaireReferenceStatistic[];
  limitations: string[];
}

export interface QuestionnaireReferenceComparison {
  referenceSetId: string;
  scaleId: string;
  zScore: number | null;
  percentile: number | null;
  status: 'computed' | 'reference_statistic_missing' | 'incompatible_reference';
}

export interface QuestionnaireScoringRun {
  id: string;
  administrationId: string;
  instrumentVersionId: string;
  definitionHash: string;
  responseFingerprint: string;
  producer: ProducerRef;
  scoringRuleVersion: string;
  nondeterminism: 'deterministic';
}


export interface QuestionnaireEvidenceEdge {
  id: string;
  fromId: string;
  fromType: 'questionnaire_result' | 'scale_score' | 'item_score' | 'reference_comparison';
  relation: 'derived_from' | 'scored_from' | 'compared_with';
  toId: string;
  toType: 'administration' | 'response' | 'item_score' | 'reference_set';
  producer: ProducerRef;
}

export interface QuestionnaireResult {
  id: string;
  sourceChannel: 'questionnaire';
  scoreKind: 'instrument_score';
  subjectId: string;
  administrationId: string;
  instrumentId: string;
  instrumentVersionId: string;
  definitionHash: string;
  run: QuestionnaireScoringRun;
  protocolStatus: QuestionnaireProtocolStatus;
  missingness: QuestionnaireMissingness;
  itemScores: QuestionnaireItemScore[];
  scaleScores: QuestionnaireScaleScore[];
  referenceComparisons: QuestionnaireReferenceComparison[];
  evidenceEdges: QuestionnaireEvidenceEdge[];
  issues: QuestionnaireIssue[];
  producer: ProducerRef;
}

export type QuestionnaireIssueCode =
  | 'ADMINISTRATION_NOT_SUBMITTED'
  | 'INSTRUMENT_ID_MISMATCH'
  | 'INSTRUMENT_VERSION_MISMATCH'
  | 'DEFINITION_HASH_MISMATCH'
  | 'DUPLICATE_RESPONSE'
  | 'UNKNOWN_ITEM_RESPONSE'
  | 'RESPONSE_VALUE_NOT_ALLOWED'
  | 'MISSING_REQUIRED_ITEMS'
  | 'SCALE_INSUFFICIENT_RESPONSES'
  | 'REFERENCE_SET_INCOMPATIBLE'
  | 'REFERENCE_STATISTIC_MISSING'
  | 'INVALID_INSTRUMENT_DEFINITION'
  | 'RESEARCH_ROLE_REQUIRES_STUDY'
  | 'ROLE_SPLIT_MISMATCH'
  | 'HELD_OUT_CONTAMINATED';

export interface QuestionnaireIssue {
  code: QuestionnaireIssueCode;
  severity: 'warning' | 'error';
  message: string;
  relatedIds: string[];
}

export type QuestionnaireMeasurementRole =
  | 'independent_user_measurement'
  | 'calibration_training_target'
  | 'held_out_validation_criterion';

export type QuestionnaireResearchSplit =
  | 'none'
  | 'train'
  | 'tune'
  | 'validation'
  | 'test'
  | 'holdout';

export type QuestionnaireModelExposureType =
  | 'unexposed'
  | 'training_target'
  | 'tuning_target'
  | 'evaluation_used'
  | 'prediction_seen'
  | 'unknown';

export interface QuestionnaireModelExposure {
  modelGenerationId: string;
  exposureType: QuestionnaireModelExposureType;
}

export interface QuestionnaireMeasurementUse {
  id: string;
  questionnaireResultId: string;
  role: QuestionnaireMeasurementRole;
  studyId: string | null;
  split: QuestionnaireResearchSplit;
  cohort: string | null;
  modelExposure: QuestionnaireModelExposure[];
  producer: ProducerRef;
}

export interface QuestionnaireMeasurementUseRequest {
  questionnaireResultId: string;
  role: QuestionnaireMeasurementRole;
  studyId?: string | null;
  split?: QuestionnaireResearchSplit;
  cohort?: string | null;
  modelExposure?: QuestionnaireModelExposure[];
}

export interface QuestionnaireMeasurementUseResult {
  use: QuestionnaireMeasurementUse | null;
  issues: QuestionnaireIssue[];
}
