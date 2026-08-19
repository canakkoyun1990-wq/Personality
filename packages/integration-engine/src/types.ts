export interface ProducerRef {
  name: string;
  version: string;
}

export type IntegrationChannel = 'communication' | 'questionnaire' | 'self_report';
export type IntegrationChannelPair = 'communication_self_report' | 'questionnaire_self_report';

export type BehaviorPatternType =
  | 'responsivity'
  | 'reciprocity'
  | 'conversation_initiation_tendency'
  | 'repair_initiation_tendency'
  | 'conflict_avoidance'
  | 'reassurance_seeking_tendency'
  | 'self_disclosure_tendency'
  | 'directness_tendency'
  | 'boundary_setting_tendency'
  | 'withdrawal_tendency';

export type PatternScopeLevel = 'conversation' | 'dyad' | 'focal_general' | 'relationship_type';
export type PatternEvidenceBalance = 'support_dominant' | 'counterevidence_dominant' | 'mixed' | 'insufficient';

export interface UpstreamBehaviorPattern {
  id: string;
  patternType: BehaviorPatternType;
  scopeLevel: PatternScopeLevel;
  focalSubjectId: string;
  counterpartSubjectId: string | null;
  relationshipType: string | null;
  relationshipIds: string[];
  conversationIds: string[];
  evidenceBalance: PatternEvidenceBalance;
  distribution: {
    supportRate: number | null;
    eligibleCount: number;
    supportingCount: number;
    counterevidenceCount: number;
    ambiguousCount: number;
  };
  sufficiency: {
    overall: 'insufficient' | 'provisional' | 'adequate';
  };
  uncertainty: {
    status: 'resolved' | 'mixed' | 'insufficient' | 'not_observable';
    reasons: string[];
  };
  evidenceScope: {
    evidenceScopeIds: string[];
    channels: string[];
    observedPeriod: { from: string | null; to: string | null };
    mediaIncluded: boolean;
    callsObserved: boolean;
    offlineInteractionsObserved: boolean;
    knownMissingChannels: string[];
  };
}

export interface UpstreamPatternEngineResult {
  run: { id: string };
  patterns: UpstreamBehaviorPattern[];
}

export interface UpstreamQuestionnaireScaleScore {
  scaleId: string;
  status: 'scored' | 'insufficient_responses';
  score: number | null;
}

export interface UpstreamQuestionnaireReferenceComparison {
  referenceSetId: string;
  scaleId: string;
  zScore: number | null;
  percentile: number | null;
  status: 'computed' | 'reference_statistic_missing' | 'incompatible_reference';
}

export interface UpstreamQuestionnaireResult {
  id: string;
  sourceChannel: 'questionnaire';
  subjectId: string;
  instrumentVersionId: string;
  scaleScores: UpstreamQuestionnaireScaleScore[];
  referenceComparisons: UpstreamQuestionnaireReferenceComparison[];
}

export type QuestionnaireMeasurementRole =
  | 'independent_user_measurement'
  | 'calibration_training_target'
  | 'held_out_validation_criterion';

export type QuestionnaireResearchSplit = 'none' | 'train' | 'tune' | 'validation' | 'test' | 'holdout';
export type QuestionnaireModelExposureType =
  | 'unexposed'
  | 'training_target'
  | 'tuning_target'
  | 'evaluation_used'
  | 'prediction_seen'
  | 'unknown';

export interface UpstreamQuestionnaireMeasurementUse {
  id: string;
  questionnaireResultId: string;
  role: QuestionnaireMeasurementRole;
  studyId: string | null;
  split: QuestionnaireResearchSplit;
  cohort: string | null;
  modelExposure: Array<{
    modelGenerationId: string;
    exposureType: QuestionnaireModelExposureType;
  }>;
}

export interface QuestionnaireIntegrationInput {
  result: UpstreamQuestionnaireResult;
  measurementUses: UpstreamQuestionnaireMeasurementUse[];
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

export type SelfReportStance = 'asserted' | 'tentative' | 'ambivalent' | 'denied' | 'unclear';

export type UpstreamSelfReportTemporalScope =
  | { kind: 'current'; status: 'explicit' | 'derived' }
  | { kind: 'bounded_period'; from: string | null; to: string | null; status: 'explicit' | 'derived' | 'unresolved' }
  | { kind: 'event_time'; eventRef: string | null; status: 'explicit' | 'derived' | 'unresolved' }
  | { kind: 'habitual_general'; status: 'explicit' | 'derived' }
  | { kind: 'lifetime_general'; status: 'explicit' | 'derived' }
  | { kind: 'future_expectation'; status: 'explicit' | 'derived' }
  | { kind: 'unspecified'; status: 'unresolved' };

export interface UpstreamSelfReportClaim {
  id: string;
  subjectId: string;
  claimType: SelfReportClaimType;
  statement: string;
  stance: SelfReportStance;
  temporalScope: UpstreamSelfReportTemporalScope;
  contextScope: {
    relationshipIds: string[];
    relationshipTypes: string[];
    situationTags: string[];
    channelTags: string[];
    scopeStatus: 'explicit' | 'derived' | 'unresolved';
  };
  constructTags: string[];
  anchorRefs: Array<{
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
  }>;
}

export interface UpstreamSelfReportResult {
  id: string;
  sourceChannel: 'self_report';
  subjectId: string;
  claims: UpstreamSelfReportClaim[];
}

export interface IntegrationInput {
  subjectId: string;
  patternResults: UpstreamPatternEngineResult[];
  questionnaireInputs: QuestionnaireIntegrationInput[];
  selfReportResults: UpstreamSelfReportResult[];
}

export interface QuestionnaireReferenceZBandRule {
  kind: 'reference_z_band';
  referenceSetId: string;
  neutralBandAbsZ: number;
  higherRepresents: 'positive' | 'negative';
  sourceRef: string;
}

export type QuestionnaireDirectionRule = QuestionnaireReferenceZBandRule;

export interface QuestionnaireScaleBinding {
  instrumentVersionId: string;
  scaleId: string;
  interpretation: QuestionnaireDirectionRule | null;
}

export interface IntegrationConstructDefinition {
  id: string;
  label: string;
  family: 'behavioral' | 'psychometric' | 'observability' | 'other';
  communicationPatternType: BehaviorPatternType | null;
  selfReport: {
    constructTags: string[];
    allowedClaimTypes: SelfReportClaimType[];
  } | null;
  questionnaireBindings: QuestionnaireScaleBinding[];
  allowedPairs: IntegrationChannelPair[];
  sourceRef: string;
}

export type IntegrationResearchPurpose = 'none' | 'exploratory' | 'held_out_validation';

export interface IntegrationResearchContext {
  purpose: IntegrationResearchPurpose;
  studyId: string | null;
  modelGenerationId: string | null;
}

export interface IntegrationPlan {
  id: string;
  version: string;
  definitions: IntegrationConstructDefinition[];
  researchContext?: IntegrationResearchContext;
}

export type IntegrationDirection = 'positive' | 'negative' | 'mixed' | 'unknown';

export interface IntegrationScopeAlignment {
  subject: 'same' | 'mismatch';
  temporal: 'overlap' | 'partial_overlap' | 'disjoint' | 'unknown';
  relationship: 'same' | 'compatible' | 'disjoint' | 'unknown';
  anchor: 'exact' | 'none';
  overall: 'exact_or_strong' | 'compatible' | 'partial' | 'disjoint' | 'unknown';
}

export type IntegrationRelation =
  | 'agreement'
  | 'partial_agreement'
  | 'context_specific_agreement'
  | 'discrepancy'
  | 'missing_evidence'
  | 'insufficient_observability'
  | 'not_comparable';

export type IntegrationRationaleCode =
  | 'DIRECTIONS_AGREE'
  | 'DIRECTIONS_DISAGREE'
  | 'SOURCE_MIXED'
  | 'SOURCE_DIRECTION_UNKNOWN'
  | 'EXACT_PATTERN_ANCHOR'
  | 'GENERAL_SCOPE_COMPATIBLE'
  | 'RELATIONSHIP_SCOPE_MATCH'
  | 'RELATIONSHIP_SCOPE_DISJOINT'
  | 'TEMPORAL_SCOPE_PARTIAL'
  | 'TEMPORAL_SCOPE_DISJOINT'
  | 'FUTURE_EXPECTATION'
  | 'COMMUNICATION_NOT_OBSERVABLE'
  | 'LEFT_SOURCE_MISSING'
  | 'RIGHT_SOURCE_MISSING'
  | 'QUESTIONNAIRE_REFERENCE_REQUIRED'
  | 'QUESTIONNAIRE_REFERENCE_MISSING'
  | 'QUESTIONNAIRE_SCALE_UNSCORABLE'
  | 'SELF_REPORT_TENTATIVE'
  | 'SELF_REPORT_AMBIVALENT'
  | 'RESEARCH_INDEPENDENCE_UNRESOLVED';

export type IntegrationAlternativeExplanationType =
  | 'context_specificity'
  | 'temporal_mismatch'
  | 'method_variance'
  | 'observability_limited'
  | 'self_report_ambiguity'
  | 'questionnaire_reference_limited'
  | 'lower_layer_uncertainty'
  | 'insufficient_evidence'
  | 'other';

export interface IntegrationAlternativeExplanation {
  type: IntegrationAlternativeExplanationType;
  status: 'plausible' | 'unresolved';
  rationale: string;
}

export type IntegrationUncertaintyReason =
  | 'scope_unknown'
  | 'scope_partial'
  | 'source_direction_unknown'
  | 'source_mixed'
  | 'communication_insufficient'
  | 'communication_not_observable'
  | 'self_report_tentative'
  | 'self_report_ambivalent'
  | 'questionnaire_reference_missing'
  | 'questionnaire_unscorable'
  | 'research_independence_unresolved'
  | 'construct_mapping_missing';

export interface IntegrationUncertainty {
  status: 'resolved' | 'mixed' | 'insufficient' | 'not_comparable';
  reasons: IntegrationUncertaintyReason[];
}

export interface IntegrationEvidenceRef {
  channel: IntegrationChannel;
  objectType:
    | 'behavior_pattern'
    | 'questionnaire_result'
    | 'questionnaire_scale_score'
    | 'questionnaire_reference_comparison'
    | 'self_report_claim';
  objectId: string;
}

export interface IntegrationComparison {
  id: string;
  runId: string;
  constructId: string;
  pair: IntegrationChannelPair;
  left: IntegrationEvidenceRef[];
  right: IntegrationEvidenceRef[];
  leftDirection: IntegrationDirection;
  rightDirection: IntegrationDirection;
  relation: IntegrationRelation;
  scope: IntegrationScopeAlignment;
  rationaleCodes: IntegrationRationaleCode[];
  alternativeExplanations: IntegrationAlternativeExplanation[];
  uncertainty: IntegrationUncertainty;
  schemaVersion: string;
  producer: ProducerRef;
  planHash: string;
}

export interface IntegrationCoverageContext {
  id: string;
  selfReportClaimId: string;
  targetPatternIds: string[];
  targetCommunicationScopeIds: string[];
  relation: 'coverage_contextualized_by';
  producer: ProducerRef;
  schemaVersion: string;
}

export interface IntegrationRelationCounts {
  agreement: number;
  partial_agreement: number;
  context_specific_agreement: number;
  discrepancy: number;
  missing_evidence: number;
  insufficient_observability: number;
  not_comparable: number;
}

export interface IntegrationConstructSummary {
  constructId: string;
  comparisonIds: string[];
  relationCounts: IntegrationRelationCounts;
  channelsObserved: IntegrationChannel[];
  overallStatus: 'no_evidence' | 'single_channel_only' | 'convergent' | 'mixed' | 'discrepant' | 'not_comparable';
}

export type ResearchIndependenceStatus = 'not_applicable' | 'independent' | 'contaminated' | 'unresolved';

export interface QuestionnaireUseAudit {
  questionnaireResultId: string;
  measurementUseIds: string[];
  roles: QuestionnaireMeasurementRole[];
  studyIds: Array<string | null>;
  splits: QuestionnaireResearchSplit[];
  modelGenerationId: string | null;
  independence: ResearchIndependenceStatus;
}

export interface IntegrationRun {
  id: string;
  subjectId: string;
  inputFingerprint: string;
  planHash: string;
  producer: ProducerRef;
  schemaVersion: string;
  deterministic: true;
  researchPurpose: IntegrationResearchPurpose;
  researchIndependence: ResearchIndependenceStatus;
}

export interface IntegrationEvidenceEdge {
  id: string;
  runId: string;
  fromId: string;
  fromType: 'integration_comparison' | 'integration_coverage_context';
  relation: 'compares' | 'contextualizes' | 'contextualized_by';
  toId: string;
  toType: 'behavior_pattern' | 'questionnaire_scale_score' | 'questionnaire_reference_comparison' | 'self_report_claim';
  producer: ProducerRef;
}

export type IntegrationIssueCode =
  | 'SUBJECT_MISMATCH'
  | 'DUPLICATE_CONSTRUCT_DEFINITION'
  | 'INVALID_CONSTRUCT_DEFINITION'
  | 'FORBIDDEN_COMMUNICATION_QUESTIONNAIRE_BRIDGE'
  | 'MISSING_COMPARISON_SOURCE'
  | 'QUESTIONNAIRE_SCALE_NOT_FOUND'
  | 'QUESTIONNAIRE_REFERENCE_MISSING'
  | 'QUESTIONNAIRE_UNSCORABLE'
  | 'SELF_REPORT_MAPPING_MISSING'
  | 'SCOPE_DISJOINT'
  | 'COMMUNICATION_NOT_OBSERVABLE'
  | 'HELD_OUT_RESEARCH_CONTEXT_INCOMPLETE'
  | 'HELD_OUT_USE_MISSING'
  | 'HELD_OUT_CONTAMINATED'
  | 'INVALID_QUESTIONNAIRE_DIRECTION_RULE'
  | 'OUT_OF_SCOPE_TRAIT_INFERENCE';

export interface IntegrationIssue {
  id: string;
  code: IntegrationIssueCode;
  severity: 'info' | 'warning' | 'error';
  message: string;
  relatedIds: string[];
}

export interface IntegrationResultSummary {
  constructCount: number;
  comparisonCount: number;
  coverageContextCount: number;
  relationCounts: IntegrationRelationCounts;
  convergentConstructCount: number;
  discrepantConstructCount: number;
  mixedConstructCount: number;
  notComparableConstructCount: number;
  issueCount: number;
}

export interface IntegrationResult {
  schemaVersion: string;
  producerVersion: string;
  run: IntegrationRun;
  planHash: string;
  comparisons: IntegrationComparison[];
  constructSummaries: IntegrationConstructSummary[];
  coverageContexts: IntegrationCoverageContext[];
  questionnaireUseAudits: QuestionnaireUseAudit[];
  evidenceEdges: IntegrationEvidenceEdge[];
  issues: IntegrationIssue[];
  summary: IntegrationResultSummary;
}
