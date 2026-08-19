import type {
  BigFiveInferenceInput,
  BigFiveModelDefinition,
  ExtendedNumericEquationTrainingProvenance,
  FeatureContractRef,
  TargetValidationRecord,
  ValidationEligibility,
  ValidationMeasurementUse,
} from './types.js';

const domains = new Set(['extraversion','agreeableness','conscientiousness','negative_emotionality','open_mindedness']);

function hasText(value:string|undefined|null):boolean { return typeof value==='string' && value.trim().length>0; }
function finiteOrNull(value:number|null):boolean { return value===null || Number.isFinite(value); }

function validateExtendedTraining(training: ExtendedNumericEquationTrainingProvenance | undefined): boolean {
  if (!training) return false;
  return [
    training.studyId,training.modelGenerationId,training.featureSetVersion,training.researchDataManifestHash,
    training.observationWindowPolicyId,training.evidenceEligibilityPolicyId,training.splitManifestHash,training.resamplingPlanId,
    training.preprocessingPlanId,training.modelFamilyId,training.hyperparameterPlanId,training.analysisManifestId,
    training.codeCommit,training.trainingDatasetHash,
  ].every(hasText) && training.targetInstrumentVersionIds.length>0 && training.targetDefinitionHashes.length>0;
}

function validateFeatureContract(contract: FeatureContractRef | undefined): boolean {
  if (!contract) return false;
  return [contract.featureSetId,contract.featureSetVersion,contract.featureSetHash,contract.requiredPatternProducerVersion,contract.patternConfigCompatibility].every(hasText);
}

function validateTargetValidationRecord(record:TargetValidationRecord, model:BigFiveModelDefinition):string[] {
  const issues:string[]=[];
  if(!record.id || record.modelId!==model.id || record.modelVersion!==model.version || !record.modelGenerationId) issues.push('INVALID_TARGET_VALIDATION_IDENTITY');
  if(!domains.has(record.target.domain)) issues.push('UNKNOWN_DOMAIN');
  if(!record.criterion.instrumentId || !record.criterion.instrumentVersionId || !record.criterion.definitionHash) issues.push('TARGET_VALIDATION_CRITERION_REQUIRED');
  if(!record.validationDataset.studyId || !record.validationDataset.cohortId || !record.validationDataset.datasetManifestHash || record.validationDataset.participantCount<1) issues.push('TARGET_VALIDATION_DATASET_REQUIRED');
  if(record.scope.language.length===0 || !record.scope.populationRef || record.scope.communicationPlatform.length===0 || record.scope.patternScopeLevels.length===0 || !record.scope.observationWindowPolicyId || !record.scope.evidenceEligibilityPolicyId) issues.push('TARGET_VALIDATION_SCOPE_REQUIRED');
  const m=record.metrics;
  if(![m.pearsonR,m.spearmanR,m.mae,m.rmse,m.rSquared,m.meanBias,m.predictedSd,m.criterionSd,m.calibrationIntercept,m.calibrationSlope].every(finiteOrNull)) issues.push('TARGET_VALIDATION_METRIC_INVALID');
  if(!Number.isFinite(m.coverage)||m.coverage<0||m.coverage>1) issues.push('TARGET_VALIDATION_COVERAGE_INVALID');
  if(!m.confidenceIntervalsRef || !m.baselineComparisonRef) issues.push('TARGET_VALIDATION_METRIC_PROVENANCE_REQUIRED');
  return issues;
}

export function validateBigFiveModelDefinition(model: BigFiveModelDefinition): string[] {
  const issues:string[]=[];
  if (!model.id || !model.version) issues.push('MODEL_ID_VERSION_REQUIRED');
  const ids=new Set<string>();
  for (const m of model.directionalMappings) {
    if(ids.has(m.id)) issues.push('DUPLICATE_MAPPING_ID'); ids.add(m.id);
    if(!domains.has(m.target.domain)) issues.push('UNKNOWN_DOMAIN');
    if(m.eligibleForNumericScoring && m.basis!=='empirically_estimated') issues.push('NUMERIC_MAPPING_REQUIRES_EMPIRICAL_BASIS');
  }
  for (const eq of model.numericEquations) {
    if(ids.has(eq.id)) issues.push('DUPLICATE_EQUATION_ID'); ids.add(eq.id);
    if(!eq.training.studyId || !eq.training.modelGenerationId || eq.training.targetInstrumentVersionIds.length===0) issues.push('NUMERIC_EQUATION_REQUIRES_TRAINING_PROVENANCE');
    if(eq.minimumObservedTerms<1 || eq.minimumObservedTerms>eq.terms.length) issues.push('INVALID_MINIMUM_TERMS');
    if(model.calibrationContractVersion==='0.1') {
      if(!validateExtendedTraining(eq.extendedTraining)) issues.push('EXTENDED_TRAINING_PROVENANCE_REQUIRED');
      if(!validateFeatureContract(eq.featureContract)) issues.push('FEATURE_CONTRACT_REQUIRED');
      if(eq.extendedTraining && eq.extendedTraining.modelGenerationId!==eq.training.modelGenerationId) issues.push('MODEL_GENERATION_PROVENANCE_MISMATCH');
      if(eq.extendedTraining && eq.extendedTraining.studyId!==eq.training.studyId) issues.push('STUDY_PROVENANCE_MISMATCH');
    }
  }
  if (model.status==='hypothesis_only' && model.numericEquations.length) issues.push('HYPOTHESIS_MODEL_CANNOT_HAVE_NUMERIC_EQUATIONS');
  if(model.calibrationContractVersion==='0.1' && !model.traitOntology) issues.push('TRAIT_ONTOLOGY_REQUIRED');
  const validationIds=new Set<string>();
  for(const record of model.validationRecords??[]) {
    if(validationIds.has(record.id)) issues.push('DUPLICATE_TARGET_VALIDATION_ID');
    validationIds.add(record.id);
    issues.push(...validateTargetValidationRecord(record,model));
    if(!model.numericEquations.some(eq=>eq.training.modelGenerationId===record.modelGenerationId && JSON.stringify(eq.target)===JSON.stringify(record.target))) issues.push('TARGET_VALIDATION_WITHOUT_MATCHING_EQUATION');
  }
  return [...new Set(issues)];
}

export function validateInferenceBoundary(input: BigFiveInferenceInput & Record<string, unknown>): string[] {
  const issues:string[]=[];
  for (const forbidden of ['questionnaireInputs','questionnaireResults','selfReportResults','integrationResult','integrationResults']) if (forbidden in input) issues.push(`FORBIDDEN_INFERENCE_INPUT:${forbidden}`);
  return issues;
}

export function assessHeldOutValidationEligibility(use: ValidationMeasurementUse, studyId:string, modelGenerationId:string): ValidationEligibility {
  if (use.role!=='held_out_validation_criterion') return {eligible:false,reason:'wrong_role'};
  if (use.studyId!==studyId) return {eligible:false,reason:'study_mismatch'};
  if (!modelGenerationId) return {eligible:false,reason:'model_generation_missing'};
  const exposures=use.modelExposure.filter(x=>x.modelGenerationId===modelGenerationId);
  if (exposures.some(x=>x.exposureType==='training_target'||x.exposureType==='tuning_target')) return {eligible:false,reason:'contaminated'};
  return {eligible:true,reason:'eligible_held_out'};
}
