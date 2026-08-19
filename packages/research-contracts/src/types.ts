export type StudyPhase = 'pilot' | 'calibration' | 'held_out_validation' | 'external_validation';
export type DatasetFamily = 'P' | 'C' | 'H' | 'external';
export type ResearchSplit = 'pilot' | 'train' | 'tune' | 'internal_validation' | 'held_out_test' | 'external_test';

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

export interface StudyManifest {
  studyId: string;
  protocolVersion: string;
  cohortId: string;
  studyPhase: StudyPhase;
  featureSetVersion: string;
  analysisManifestVersion: string;
}

export interface ParticipantResearchRecord {
  researchParticipantId: string;
  ageBand: string | null;
  genderCategory: string | null;
  primaryLanguage: string | null;
  additionalLanguages: string[];
  recruitmentSource: string;
  consentVersion: string;
  consentedAt: string;
}

export interface ResearchConversationSummary {
  researchConversationId: string;
  researchDyadId: string | null;
  platform: 'whatsapp';
  isOneToOne: boolean;
  firstObservedAt: string | null;
  lastObservedAt: string | null;
  messageCountBand: string;
  turnCount: number | null;
  processingStatus: 'usable' | 'partial' | 'failed';
}

export interface ResearchDyadSummary {
  researchDyadId: string;
  counterpartResearchAlias: string;
  relationshipType: string | null;
  relationshipTypeSource: 'explicit_user' | 'not_collected';
  usableForFocalGeneral: boolean;
  firstObservedAt: string | null;
  lastObservedAt: string | null;
}

export interface ResearchPatternFeature {
  patternType: BehaviorPatternType;
  scopeLevel: 'focal_general' | 'dyad' | 'conversation' | 'relationship_type';
  supportRate: number | null;
  sufficiency: string;
  eligibleEvidenceCount: number;
  supportingCount: number;
  counterevidenceCount: number;
  ambiguousCount: number;
  excludedCount: number;
  dyadCount: number;
  temporalBinCount: number;
  observabilityStatus: string;
  evidenceScopeIds: string[];
  patternProducerVersion: string;
  patternConfigHash: string;
}

export interface WindowSensitivitySummary {
  policyId: string;
  windowMonths: number;
  availablePatternCount: number;
  adequatePatternCount: number;
}

export interface CommunicationFeatureManifest {
  focalSubjectResearchId: string;
  observationWindow: { from: string; to: string; policyId: string };
  conversations: ResearchConversationSummary[];
  dyads: ResearchDyadSummary[];
  focalGeneralPatterns: ResearchPatternFeature[];
  windowSensitivity?: WindowSensitivitySummary[];
}

export interface CriterionScore {
  targetId: string;
  targetLevel: 'domain' | 'facet';
  rawInstrumentScore: number | null;
  missingnessStatus: string;
}

export interface QuestionnaireCriterionManifest {
  questionnaireResultId: string;
  subjectResearchId: string;
  instrumentId: string;
  instrumentVersionId: string;
  definitionHash: string;
  administeredAt: string;
  domainScores: CriterionScore[];
  facetScores: CriterionScore[];
  completionStatus: string;
  scorabilityStatus: string;
  responseQualityStatus: string;
  measurementUseId: string;
  measurementRole: string;
  modelExposure: string;
}

export interface ParticipantSplitAssignment {
  studyId: string;
  modelGenerationId: string | null;
  researchParticipantId: string;
  dataset: DatasetFamily;
  split: ResearchSplit;
  assignmentSeed: string | null;
  assignmentManifestHash: string;
}

export interface ProcessingProvenanceManifest {
  repositoryCommit: string;
  coreSchemaVersion: string;
  whatsappParserVersion: string;
  interactionStructureVersion: string;
  pragmaticEngineVersion: string;
  semanticBehaviorEngineVersion: string;
  patternEngineVersion: string;
  psychometricsVersion: string;
  featureSetVersion: string;
  observationWindowPolicyId: string;
  modelAdapterRefs: string[];
  configHashes: Record<string, string>;
  generatedAt: string;
}

export interface PrivacyManifest {
  consentVersion: string;
  rawChatExported: false;
  rawTextCloudProcessing: boolean;
  counterpartDirectIdentifiersExported: false;
  pseudonymizationSchemeVersion: string;
  retentionPolicyId: string;
  dataControllerRef: string;
  legalBasisRef: string;
}

export interface BigFiveResearchBundleV01 {
  schemaVersion: '0.1.0';
  study: StudyManifest;
  participant: ParticipantResearchRecord;
  communication: CommunicationFeatureManifest;
  questionnaire: QuestionnaireCriterionManifest;
  split: ParticipantSplitAssignment | null;
  processing: ProcessingProvenanceManifest;
  privacy: PrivacyManifest;
}

export interface ResearchContractIssue {
  code:
    | 'INVALID_SCHEMA_VERSION'
    | 'STUDY_ID_REQUIRED'
    | 'PARTICIPANT_PSEUDONYM_REQUIRED'
    | 'CONSENT_PROVENANCE_REQUIRED'
    | 'RAW_CHAT_EXPORT_FORBIDDEN'
    | 'RAW_TEXT_CLOUD_PROCESSING_FORBIDDEN'
    | 'COUNTERPART_IDENTIFIER_EXPORT_FORBIDDEN'
    | 'FORBIDDEN_CENTRAL_FIELD'
    | 'SUBJECT_ID_MISMATCH'
    | 'OBSERVATION_WINDOW_REQUIRED'
    | 'FEATURE_SET_VERSION_REQUIRED'
    | 'FEATURE_SET_MISMATCH'
    | 'PATTERN_SET_INCOMPLETE'
    | 'DUPLICATE_PATTERN_TYPE'
    | 'QUESTIONNAIRE_PROVENANCE_REQUIRED'
    | 'MEASUREMENT_ROLE_REQUIRED'
    | 'PROCESSING_PROVENANCE_REQUIRED'
    | 'SPLIT_STUDY_MISMATCH'
    | 'SPLIT_PARTICIPANT_MISMATCH'
    | 'PARTICIPANT_SPLIT_LEAKAGE';
  message: string;
  relatedIds: string[];
}

export interface DatasetFreezeIdentity {
  protocolHash: string;
  featureSetHash: string;
  questionnaireDefinitionHash: string;
  splitManifestHash: string;
  analysisManifestHash: string;
  codeCommit: string;
}

export interface HeldOutFreezeIdentity extends DatasetFreezeIdentity {
  modelGenerationHash: string;
  coefficientHash: string;
  preprocessingHash: string;
  abstentionPolicyHash: string;
  analysisScriptHash: string;
}

export type BigFiveDomainTarget =
  | 'extraversion'
  | 'agreeableness'
  | 'conscientiousness'
  | 'negative_emotionality'
  | 'open_mindedness';

export type Bfi2FacetTarget =
  | 'sociability'
  | 'assertiveness'
  | 'energy_level'
  | 'compassion'
  | 'respectfulness'
  | 'trust'
  | 'organization'
  | 'productiveness'
  | 'responsibility'
  | 'anxiety'
  | 'depression'
  | 'emotional_volatility'
  | 'aesthetic_sensitivity'
  | 'intellectual_curiosity'
  | 'creative_imagination';

export type AnalysisMetricId =
  | 'pearson_r'
  | 'mae'
  | 'spearman_rho'
  | 'rmse'
  | 'out_of_sample_r_squared'
  | 'mean_prediction_bias'
  | 'predicted_observed_sd_ratio'
  | 'calibration_intercept'
  | 'calibration_slope';

export type BaselineModelId =
  | 'mean_intercept'
  | 'simple_lexical_statistical'
  | 'direct_text_llm';

export type CandidateModelFamilyId = 'ridge_regression' | 'elastic_net';

export interface ResearchAnalysisManifestV01 {
  schemaVersion: '0.1.0';
  id: string;
  version: string;
  studyId: string;
  phase: StudyPhase;

  targets: {
    primaryDomains: BigFiveDomainTarget[];
    secondaryFacets: Bfi2FacetTarget[];
    facetsAreExploratory: true;
    outcomeType: 'continuous';
    dichotomizationAllowed: false;
  };

  featureContract: {
    featureSetId: string;
    featureSetVersion: string;
    featureSetHash: string | null;
    primaryPredictorScope: 'focal_general';
    primaryPredictorValue: 'support_rate';
    metaEvidenceRole: 'eligibility_audit_stratification';
  };

  observationWindows: {
    candidatePolicyIds: string[];
    selectedPolicyId: string | null;
    selectionUsesCriterionOutcome: false;
  };

  pilotAnalysis: {
    descriptiveOutputsRequired: true;
    exploratoryCorrelationMatrixAllowed: true;
    correlationUse: 'feasibility_redundancy_sample_planning_only';
    modelPromotionAllowed: false;
  };

  evaluation: {
    independentUnit: 'participant';
    resamplingStrategy:
      | 'descriptive_only'
      | 'nested_participant_grouped_cv'
      | 'frozen_held_out_once'
      | 'external_test_once';
    preprocessingFitScope: 'none' | 'training_fold_only';
    dyadsResampledAsIndependent: false;
    primaryMetrics: AnalysisMetricId[];
    secondaryMetrics: AnalysisMetricId[];
    participantLevelUncertaintyRequired: boolean;
    negativeRSquaredRetained: true;
  };

  models: {
    baselines: BaselineModelId[];
    candidateFamilies: CandidateModelFamilyId[];
    hyperparameterPlanId: string | null;
    noDeepLearningDefault: true;
  };

  abstention: {
    evaluateV05SufficiencyBaseline: true;
    riskCoverageRequired: true;
    performanceAndCoverageReportedTogether: true;
    learnedThresholdPolicy: 'dataset_c_inner_cv_only';
  };

  comparison: {
    sameParticipantsAcrossModelsRequired: true;
    pairedParticipantLevelUncertaintyRequired: true;
  };

  promotion: {
    targetSpecific: true;
    pilotCanPromote: false;
    heldOutEvidenceRequired: true;
    baselineValueRequired: true;
    constructConvergenceRequired: true;
    promotionRulesRef: string | null;
  };

  biasAudit: {
    fields: string[];
    abstentionRatesByGroupRequired: true;
  };

  sourceRefs: string[];
}

export interface AnalysisManifestIssue {
  code:
    | 'ANALYSIS_SCHEMA_VERSION_INVALID'
    | 'ANALYSIS_STUDY_ID_REQUIRED'
    | 'PRIMARY_DOMAIN_TARGETS_INVALID'
    | 'SECONDARY_FACET_TARGETS_INVALID'
    | 'CONTINUOUS_OUTCOME_REQUIRED'
    | 'FEATURE_CONTRACT_INVALID'
    | 'OUTCOME_BASED_WINDOW_SELECTION_FORBIDDEN'
    | 'PARTICIPANT_UNIT_REQUIRED'
    | 'DYAD_INDEPENDENCE_FORBIDDEN'
    | 'PRIMARY_METRICS_INVALID'
    | 'SECONDARY_METRICS_INCOMPLETE'
    | 'PILOT_PROMOTION_FORBIDDEN'
    | 'PILOT_RESAMPLING_INVALID'
    | 'BASELINES_INCOMPLETE'
    | 'MODEL_FAMILIES_INVALID'
    | 'ABSTENTION_EVALUATION_REQUIRED'
    | 'TARGET_SPECIFIC_PROMOTION_REQUIRED'
    | 'SOURCE_REFS_REQUIRED';
  message: string;
  relatedIds: string[];
}
