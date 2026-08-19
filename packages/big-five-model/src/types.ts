export interface ProducerRef { name: string; version: string }
export type BehaviorPatternType = 'responsivity'|'reciprocity'|'conversation_initiation_tendency'|'repair_initiation_tendency'|'conflict_avoidance'|'reassurance_seeking_tendency'|'self_disclosure_tendency'|'directness_tendency'|'boundary_setting_tendency'|'withdrawal_tendency';
export type BigFiveDomain = 'extraversion'|'agreeableness'|'conscientiousness'|'negative_emotionality'|'open_mindedness';
export type BigFiveFacet = 'sociability'|'assertiveness'|'energy_level'|'compassion'|'respectfulness'|'trust'|'organization'|'productiveness'|'responsibility'|'anxiety'|'depression'|'emotional_volatility'|'intellectual_curiosity'|'aesthetic_sensitivity'|'creative_imagination';
export type TraitTarget = { level:'domain'; domain:BigFiveDomain } | { level:'facet'; domain:BigFiveDomain; facet:BigFiveFacet };
export type PatternScopeLevel = 'conversation'|'dyad'|'focal_general'|'relationship_type';

export interface UpstreamBehaviorPattern {
  id:string; patternType:BehaviorPatternType; scopeLevel:PatternScopeLevel; focalSubjectId:string;
  distribution:{supportRate:number|null; eligibleCount:number; supportingCount:number; counterevidenceCount:number; ambiguousCount:number};
  evidenceBalance:'support_dominant'|'counterevidence_dominant'|'mixed'|'insufficient';
  sufficiency:{overall:'insufficient'|'provisional'|'adequate'};
  uncertainty:{status:'resolved'|'mixed'|'insufficient'|'not_observable'; reasons:string[]};
  evidenceScope:{evidenceScopeIds:string[]; channels:string[]; observedPeriod:{from:string|null;to:string|null}; mediaIncluded:boolean; callsObserved:boolean; offlineInteractionsObserved:boolean; knownMissingChannels:string[]};
}
export interface UpstreamPatternEngineResult { run:{id:string; producerVersion?:string; configHash?:string}; patterns:UpstreamBehaviorPattern[] }

export interface DirectionalPatternTraitMapping {
  id:string; patternType:BehaviorPatternType; target:TraitTarget; direction:'positive'|'negative'; allowedScopeLevels:PatternScopeLevel[];
  basis:'research_hypothesis'|'empirically_estimated'; sourceRefs:string[]; eligibleForNumericScoring:boolean;
}

export interface TraitOntologyRef {
  ontologyId:string;
  version:string;
  frameworkFamily:'big_five';
  domainSystem:string;
  facetSystem:string|null;
  sourceRefs:string[];
}

export interface FeatureContractRef {
  featureSetId:string;
  featureSetVersion:string;
  featureSetHash:string;
  requiredPatternProducerVersion:string;
  patternConfigCompatibility:string;
  sourceRefs:string[];
}

export interface NumericTraitTerm { patternType:BehaviorPatternType; coefficient:number; feature:'support_rate'; allowedScopeLevels:Array<'focal_general'>; }

export interface ExtendedNumericEquationTrainingProvenance {
  studyId:string;
  modelGenerationId:string;
  targetInstrumentVersionIds:string[];
  targetDefinitionHashes:string[];
  cohort:string|null;
  featureSetVersion:string;
  researchDataManifestHash:string;
  observationWindowPolicyId:string;
  evidenceEligibilityPolicyId:string;
  splitManifestHash:string;
  resamplingPlanId:string;
  preprocessingPlanId:string;
  modelFamilyId:string;
  hyperparameterPlanId:string;
  analysisManifestId:string;
  codeCommit:string;
  trainingDatasetHash:string;
}

export interface NumericTraitEquation {
  id:string; target:TraitTarget; intercept:number; terms:NumericTraitTerm[]; minimumObservedTerms:number; outputScale:'latent_linear_score';
  training:{studyId:string; modelGenerationId:string; targetInstrumentVersionIds:string[]; split:'train'|'tune'; cohort:string|null};
  extendedTraining?:ExtendedNumericEquationTrainingProvenance;
  featureContract?:FeatureContractRef;
}

export interface TargetValidationMetrics {
  pearsonR:number|null;
  spearmanR:number|null;
  mae:number|null;
  rmse:number|null;
  rSquared:number|null;
  meanBias:number|null;
  predictedSd:number|null;
  criterionSd:number|null;
  calibrationIntercept:number|null;
  calibrationSlope:number|null;
  coverage:number;
  confidenceIntervalsRef:string;
  baselineComparisonRef:string;
}

export interface TargetValidationRecord {
  id:string;
  modelId:string;
  modelVersion:string;
  modelGenerationId:string;
  target:TraitTarget;
  criterion:{instrumentId:string; instrumentVersionId:string; definitionHash:string};
  validationDataset:{studyId:string; cohortId:string; split:'held_out_test'|'external_test'; participantCount:number; datasetManifestHash:string};
  scope:{
    language:string[];
    populationRef:string;
    communicationPlatform:string[];
    patternScopeLevels:PatternScopeLevel[];
    observationWindowPolicyId:string;
    evidenceEligibilityPolicyId:string;
  };
  metrics:TargetValidationMetrics;
  status:'unsupported'|'provisional'|'held_out_supported'|'externally_replicated';
  sourceRefs:string[];
}

export interface BigFiveModelDefinition {
  id:string; version:string; label:string; framework:'big_five_hierarchical_15_facet_reference';
  status:'hypothesis_only'|'calibration_candidate'|'held_out_validated';
  directionalMappings:DirectionalPatternTraitMapping[]; numericEquations:NumericTraitEquation[]; sourceRefs:string[];
  calibrationContractVersion?:'0.1';
  traitOntology?:TraitOntologyRef;
  validationRecords?:TargetValidationRecord[];
}

export interface BigFiveInferenceContext {
  language:string;
  populationRef:string;
  communicationPlatform:string;
  observationWindowPolicyId:string;
  evidenceEligibilityPolicyId:string;
  featureSetId:string;
  featureSetVersion:string;
  featureSetHash:string;
  patternProducerVersion:string;
  patternConfigCompatibility:string;
}

export interface BigFiveInferenceInput {
  subjectId:string;
  patternResults:UpstreamPatternEngineResult[];
  model:BigFiveModelDefinition;
  inferenceContext?:BigFiveInferenceContext;
}

export interface TraitEvidenceItem {
  id:string; target:TraitTarget; mappingId:string; patternId:string|null; patternType:BehaviorPatternType; direction:'positive'|'negative'|'mixed'|'unknown';
  status:'usable'|'insufficient'|'not_observable'|'missing'; scopeLevel:string|null; evidenceScopeIds:string[]; rationale:string[];
}
export interface TraitEstimate {
  id:string; target:TraitTarget; equationId:string|null; status:'unsupported'|'insufficient_evidence'|'provisional_estimate'|'held_out_validated_estimate';
  value:number|null; outputScale:'latent_linear_score'|null; observedTermCount:number; requiredTermCount:number; sourcePatternIds:string[];
  uncertaintyReasons:string[];
  validationRecordId:string|null;
}
export interface BigFiveInferenceResult {
  schemaVersion:string; producer:ProducerRef; run:{id:string; modelId:string; modelVersion:string; modelStatus:BigFiveModelDefinition['status']; calibrationContractVersion:string|null}; subjectId:string;
  evidence:TraitEvidenceItem[]; estimates:TraitEstimate[]; issues:Array<{code:string;message:string;relatedIds:string[]}>;
}
export type QuestionnaireMeasurementRole='independent_user_measurement'|'calibration_training_target'|'held_out_validation_criterion';
export interface ValidationMeasurementUse { questionnaireResultId:string; role:QuestionnaireMeasurementRole; studyId:string|null; split:'none'|'train'|'tune'|'validation'|'test'|'holdout'; modelExposure:Array<{modelGenerationId:string;exposureType:'unexposed'|'training_target'|'tuning_target'|'evaluation_used'|'prediction_seen'|'unknown'}> }
export interface ValidationEligibility { eligible:boolean; reason:'eligible_held_out'|'wrong_role'|'study_mismatch'|'model_generation_missing'|'contaminated'; }
