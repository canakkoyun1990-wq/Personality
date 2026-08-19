import type {
  AnalysisManifestIssue,
  AnalysisMetricId,
  Bfi2FacetTarget,
  BigFiveDomainTarget,
  ResearchAnalysisManifestV01,
} from './types.js';
import { PILOT_FEATURE_SET_HASH, PILOT_FEATURE_SET_ID, PILOT_FEATURE_SET_VERSION, PILOT_STUDY_ID } from './validation.js';

export const BIG_FIVE_PRIMARY_DOMAINS: readonly BigFiveDomainTarget[] = [
  'extraversion',
  'agreeableness',
  'conscientiousness',
  'negative_emotionality',
  'open_mindedness',
] as const;

export const BFI2_SECONDARY_FACETS: readonly Bfi2FacetTarget[] = [
  'sociability',
  'assertiveness',
  'energy_level',
  'compassion',
  'respectfulness',
  'trust',
  'organization',
  'productiveness',
  'responsibility',
  'anxiety',
  'depression',
  'emotional_volatility',
  'aesthetic_sensitivity',
  'intellectual_curiosity',
  'creative_imagination',
] as const;

export const PRIMARY_VALIDATION_METRICS: readonly AnalysisMetricId[] = ['pearson_r', 'mae'] as const;
export const SECONDARY_VALIDATION_METRICS: readonly AnalysisMetricId[] = [
  'spearman_rho',
  'rmse',
  'out_of_sample_r_squared',
  'mean_prediction_bias',
  'predicted_observed_sd_ratio',
  'calibration_intercept',
  'calibration_slope',
] as const;

function issue(code: AnalysisManifestIssue['code'], message: string, relatedIds: string[] = []): AnalysisManifestIssue {
  return { code, message, relatedIds };
}

function sameSet<T extends string>(actual: T[], expected: readonly T[]): boolean {
  return actual.length === expected.length && expected.every((x) => actual.includes(x)) && new Set(actual).size === actual.length;
}

export function createPilotAnalysisManifest(): ResearchAnalysisManifestV01 {
  return {
    schemaVersion: '0.1.0',
    id: 'PBM-BF-CAL-PILOT-001-ANALYSIS-001',
    version: '0.1',
    studyId: PILOT_STUDY_ID,
    phase: 'pilot',
    targets: {
      primaryDomains: [...BIG_FIVE_PRIMARY_DOMAINS],
      secondaryFacets: [...BFI2_SECONDARY_FACETS],
      facetsAreExploratory: true,
      outcomeType: 'continuous',
      dichotomizationAllowed: false,
    },
    featureContract: {
      featureSetId: PILOT_FEATURE_SET_ID,
      featureSetVersion: PILOT_FEATURE_SET_VERSION,
      featureSetHash: PILOT_FEATURE_SET_HASH,
      primaryPredictorScope: 'focal_general',
      primaryPredictorValue: 'support_rate',
      metaEvidenceRole: 'eligibility_audit_stratification',
    },
    observationWindows: {
      candidatePolicyIds: ['pre-criterion-6m-v1', 'pre-criterion-12m-v1', 'pre-criterion-24m-v1'],
      selectedPolicyId: null,
      selectionUsesCriterionOutcome: false,
    },
    pilotAnalysis: {
      descriptiveOutputsRequired: true,
      exploratoryCorrelationMatrixAllowed: true,
      correlationUse: 'feasibility_redundancy_sample_planning_only',
      modelPromotionAllowed: false,
    },
    evaluation: {
      independentUnit: 'participant',
      resamplingStrategy: 'descriptive_only',
      preprocessingFitScope: 'none',
      dyadsResampledAsIndependent: false,
      primaryMetrics: [...PRIMARY_VALIDATION_METRICS],
      secondaryMetrics: [...SECONDARY_VALIDATION_METRICS],
      participantLevelUncertaintyRequired: true,
      negativeRSquaredRetained: true,
    },
    models: {
      baselines: ['mean_intercept', 'simple_lexical_statistical', 'direct_text_llm'],
      candidateFamilies: ['ridge_regression', 'elastic_net'],
      hyperparameterPlanId: null,
      noDeepLearningDefault: true,
    },
    abstention: {
      evaluateV05SufficiencyBaseline: true,
      riskCoverageRequired: true,
      performanceAndCoverageReportedTogether: true,
      learnedThresholdPolicy: 'dataset_c_inner_cv_only',
    },
    comparison: {
      sameParticipantsAcrossModelsRequired: true,
      pairedParticipantLevelUncertaintyRequired: true,
    },
    promotion: {
      targetSpecific: true,
      pilotCanPromote: false,
      heldOutEvidenceRequired: true,
      baselineValueRequired: true,
      constructConvergenceRequired: true,
      promotionRulesRef: null,
    },
    biasAudit: {
      fields: [
        'age_band',
        'gender_category',
        'primary_language',
        'additional_languages',
        'recruitment_source',
        'usable_dyad_count',
        'archive_size_band',
        'observation_window_length',
      ],
      abstentionRatesByGroupRequired: true,
    },
    sourceRefs: [
      'BIG_FIVE_CALIBRATION_VALIDATION_PLAN_v0.1#18-20',
      'BIG_FIVE_CALIBRATION_VALIDATION_PLAN_v0.1#25',
      'CALIBRATION_STUDY_PROTOCOL_v0.1#14',
      'RESEARCH_DATA_MANIFEST_v0.1#16',
    ],
  };
}

export function validateAnalysisManifest(manifest: ResearchAnalysisManifestV01): AnalysisManifestIssue[] {
  const issues: AnalysisManifestIssue[] = [];
  if (manifest.schemaVersion !== '0.1.0') issues.push(issue('ANALYSIS_SCHEMA_VERSION_INVALID', 'Analysis manifest schemaVersion must be 0.1.0.'));
  if (!manifest.studyId) issues.push(issue('ANALYSIS_STUDY_ID_REQUIRED', 'Analysis manifest requires studyId.'));
  if (!sameSet(manifest.targets.primaryDomains, BIG_FIVE_PRIMARY_DOMAINS)) issues.push(issue('PRIMARY_DOMAIN_TARGETS_INVALID', 'Primary targets must be exactly the five Big-Five domains.'));
  if (!sameSet(manifest.targets.secondaryFacets, BFI2_SECONDARY_FACETS) || manifest.targets.facetsAreExploratory !== true) issues.push(issue('SECONDARY_FACET_TARGETS_INVALID', 'Secondary targets must be the 15 BFI-2 facets and remain exploratory.'));
  if (manifest.targets.outcomeType !== 'continuous' || manifest.targets.dichotomizationAllowed !== false) issues.push(issue('CONTINUOUS_OUTCOME_REQUIRED', 'Big-Five prediction must remain continuous; high/low dichotomization is not allowed.'));
  if (!manifest.featureContract.featureSetId || !manifest.featureContract.featureSetVersion || manifest.featureContract.primaryPredictorScope !== 'focal_general' || manifest.featureContract.primaryPredictorValue !== 'support_rate' || manifest.featureContract.metaEvidenceRole !== 'eligibility_audit_stratification' || (manifest.phase === 'pilot' && (manifest.featureContract.featureSetId !== PILOT_FEATURE_SET_ID || manifest.featureContract.featureSetVersion !== PILOT_FEATURE_SET_VERSION || manifest.featureContract.featureSetHash !== PILOT_FEATURE_SET_HASH))) {
    issues.push(issue('FEATURE_CONTRACT_INVALID', 'Analysis feature contract must use the frozen focal-general V0.5 support-rate bundle and keep meta-evidence outside the default trait predictor set.'));
  }
  if (manifest.observationWindows.selectionUsesCriterionOutcome !== false) issues.push(issue('OUTCOME_BASED_WINDOW_SELECTION_FORBIDDEN', 'Observation-window selection may not use criterion outcomes in CV-0/pilot.'));
  if (manifest.evaluation.independentUnit !== 'participant') issues.push(issue('PARTICIPANT_UNIT_REQUIRED', 'Participant is the independent evaluation unit.'));
  if (manifest.evaluation.dyadsResampledAsIndependent !== false) issues.push(issue('DYAD_INDEPENDENCE_FORBIDDEN', 'Dyads from one participant may not be resampled as independent participants.'));
  if (!sameSet(manifest.evaluation.primaryMetrics, PRIMARY_VALIDATION_METRICS)) issues.push(issue('PRIMARY_METRICS_INVALID', 'Primary validation metrics must be Pearson r and MAE.'));
  if (!sameSet(manifest.evaluation.secondaryMetrics, SECONDARY_VALIDATION_METRICS) || manifest.evaluation.negativeRSquaredRetained !== true) issues.push(issue('SECONDARY_METRICS_INCOMPLETE', 'Secondary metrics and negative out-of-sample R² retention must match the frozen validation plan.'));
  if (manifest.phase === 'pilot' && (manifest.pilotAnalysis.modelPromotionAllowed !== false || manifest.promotion.pilotCanPromote !== false)) issues.push(issue('PILOT_PROMOTION_FORBIDDEN', 'Pilot analysis cannot promote a model or target to validated status.'));
  if (manifest.phase === 'pilot' && (manifest.evaluation.resamplingStrategy !== 'descriptive_only' || manifest.evaluation.preprocessingFitScope !== 'none')) issues.push(issue('PILOT_RESAMPLING_INVALID', 'Pilot CV-0 manifest is descriptive/feasibility only; predictive resampling is not part of model promotion.'));
  if (!sameSet(manifest.models.baselines, ['mean_intercept', 'simple_lexical_statistical', 'direct_text_llm'])) issues.push(issue('BASELINES_INCOMPLETE', 'Frozen comparison set must retain intercept/mean, lexical/statistical, and direct-text LLM baselines.'));
  if (!sameSet(manifest.models.candidateFamilies, ['ridge_regression', 'elastic_net']) || manifest.models.noDeepLearningDefault !== true) issues.push(issue('MODEL_FAMILIES_INVALID', 'Initial candidate families are Ridge and Elastic Net; deep learning is not a default small-N model.'));
  if (!manifest.abstention.evaluateV05SufficiencyBaseline || !manifest.abstention.riskCoverageRequired || !manifest.abstention.performanceAndCoverageReportedTogether || manifest.abstention.learnedThresholdPolicy !== 'dataset_c_inner_cv_only') issues.push(issue('ABSTENTION_EVALUATION_REQUIRED', 'Abstention must be evaluated with risk-coverage and learned thresholds restricted to Dataset C inner CV.'));
  if (!manifest.promotion.targetSpecific || !manifest.promotion.heldOutEvidenceRequired || !manifest.promotion.baselineValueRequired || !manifest.promotion.constructConvergenceRequired) issues.push(issue('TARGET_SPECIFIC_PROMOTION_REQUIRED', 'Promotion must be target-specific and require held-out evidence, baseline value, and construct convergence.'));
  if (!manifest.sourceRefs.length) issues.push(issue('SOURCE_REFS_REQUIRED', 'Analysis manifest requires provenance source references.'));
  return issues;
}
