import assert from 'node:assert/strict';
import test from 'node:test';
import { inferBigFiveFromPatterns, validateBigFiveModelDefinition } from '../dist/index.js';
import { equation, input, model } from './helpers.mjs';

const target = {level:'facet',domain:'extraversion',facet:'assertiveness'};

const featureContract = (over={}) => ({
  featureSetId:'PBM-V05-BF-PILOT-FEATURES-001',
  featureSetVersion:'0.1',
  featureSetHash:'feature-hash',
  requiredPatternProducerVersion:'0.5.0',
  patternConfigCompatibility:'v0.5-default-compatible',
  sourceRefs:['synthetic'],
  ...over,
});

const extendedTraining = (over={}) => ({
  studyId:'study_1',modelGenerationId:'mg_1',targetInstrumentVersionIds:['iv_1'],targetDefinitionHashes:['def_1'],cohort:'c1',
  featureSetVersion:'0.1',researchDataManifestHash:'rdm',observationWindowPolicyId:'window-12m',evidenceEligibilityPolicyId:'elig-v1',
  splitManifestHash:'split',resamplingPlanId:'nested-group-cv-v1',preprocessingPlanId:'prep-v1',modelFamilyId:'ridge-v1',
  hyperparameterPlanId:'ridge-grid-v1',analysisManifestId:'analysis-v1',codeCommit:'abc',trainingDatasetHash:'train-hash',
  ...over,
});

const patchedEquation = (over={}) => equation({extendedTraining:extendedTraining(),featureContract:featureContract(),...over});

const ontology = {ontologyId:'bfi-2-hierarchical-15',version:'1',frameworkFamily:'big_five',domainSystem:'BFI-2 five domains',facetSystem:'BFI-2 15 facets',sourceRefs:['Soto & John 2017']};

const metrics = {pearsonR:.3,spearmanR:.28,mae:.5,rmse:.7,rSquared:.08,meanBias:.02,predictedSd:.6,criterionSd:.8,calibrationIntercept:0,calibrationSlope:.9,coverage:.8,confidenceIntervalsRef:'ci-ref',baselineComparisonRef:'baseline-ref'};

const validationRecord = (over={}) => ({
  id:'val-1',modelId:'model_1',modelVersion:'1',modelGenerationId:'mg_1',target,
  criterion:{instrumentId:'bfi-2',instrumentVersionId:'iv_1',definitionHash:'def_1'},
  validationDataset:{studyId:'study_1',cohortId:'heldout-a',split:'held_out_test',participantCount:50,datasetManifestHash:'heldout-hash'},
  scope:{language:['de'],populationRef:'german-adults-pilot-scope',communicationPlatform:['whatsapp'],patternScopeLevels:['focal_general'],observationWindowPolicyId:'window-12m',evidenceEligibilityPolicyId:'elig-v1'},
  metrics,status:'held_out_supported',sourceRefs:['synthetic'],
  ...over,
});

const patchedModel = (over={}) => model({
  status:'held_out_validated',calibrationContractVersion:'0.1',traitOntology:ontology,
  numericEquations:[patchedEquation()],validationRecords:[validationRecord()],...over,
});

const context = (over={}) => ({
  language:'de',populationRef:'german-adults-pilot-scope',communicationPlatform:'whatsapp',observationWindowPolicyId:'window-12m',evidenceEligibilityPolicyId:'elig-v1',
  featureSetId:'PBM-V05-BF-PILOT-FEATURES-001',featureSetVersion:'0.1',featureSetHash:'feature-hash',patternProducerVersion:'0.5.0',patternConfigCompatibility:'v0.5-default-compatible',
  ...over,
});

const estimate=(m=patchedModel(),ctx=context())=>inferBigFiveFromPatterns(input({model:m,inferenceContext:ctx})).estimates[0];

test('PATCH-01 patched numeric equation requires extended training provenance',()=>{
  const m=patchedModel({numericEquations:[equation({featureContract:featureContract()})],validationRecords:[]});
  assert.ok(validateBigFiveModelDefinition(m).includes('EXTENDED_TRAINING_PROVENANCE_REQUIRED'));
});

test('PATCH-02 patched numeric equation requires feature contract',()=>{
  const m=patchedModel({numericEquations:[equation({extendedTraining:extendedTraining()})],validationRecords:[]});
  assert.ok(validateBigFiveModelDefinition(m).includes('FEATURE_CONTRACT_REQUIRED'));
});

test('PATCH-03 patched model requires explicit trait ontology',()=>{
  const m=patchedModel({traitOntology:undefined,validationRecords:[]});
  assert.ok(validateBigFiveModelDefinition(m).includes('TRAIT_ONTOLOGY_REQUIRED'));
});

test('PATCH-04 matching target validation record enables held-out estimate',()=>{
  const e=estimate();
  assert.equal(e.status,'held_out_validated_estimate');
  assert.equal(e.validationRecordId,'val-1');
});

test('PATCH-05 language mismatch prevents silent generalization',()=>{
  const e=estimate(patchedModel(),context({language:'en'}));
  assert.equal(e.status,'provisional_estimate');
  assert.equal(e.validationRecordId,null);
});

test('PATCH-06 population mismatch prevents silent generalization',()=>{
  assert.equal(estimate(patchedModel(),context({populationRef:'other'})).status,'provisional_estimate');
});

test('PATCH-07 platform mismatch prevents silent generalization',()=>{
  assert.equal(estimate(patchedModel(),context({communicationPlatform:'signal'})).status,'provisional_estimate');
});

test('PATCH-08 observation-window mismatch prevents validated label',()=>{
  assert.equal(estimate(patchedModel(),context({observationWindowPolicyId:'window-24m'})).status,'provisional_estimate');
});

test('PATCH-09 evidence-policy mismatch prevents validated label',()=>{
  assert.equal(estimate(patchedModel(),context({evidenceEligibilityPolicyId:'elig-v2'})).status,'provisional_estimate');
});

test('PATCH-10 feature-set mismatch blocks numeric inference',()=>{
  const e=estimate(patchedModel(),context({featureSetHash:'different'}));
  assert.equal(e.status,'insufficient_evidence');
  assert.equal(e.value,null);
  assert.ok(e.uncertaintyReasons.includes('FEATURE_CONTRACT_INCOMPATIBLE'));
});

test('PATCH-11 validation criterion definition hash must match training target contract',()=>{
  const m=patchedModel({validationRecords:[validationRecord({criterion:{instrumentId:'bfi-2',instrumentVersionId:'iv_1',definitionHash:'other-def'}})]});
  assert.equal(estimate(m).status,'provisional_estimate');
});

test('PATCH-12 externally replicated target also qualifies for validated estimate label',()=>{
  const m=patchedModel({validationRecords:[validationRecord({status:'externally_replicated',validationDataset:{studyId:'external-study',cohortId:'ext',split:'external_test',participantCount:80,datasetManifestHash:'ext-hash'}})]});
  assert.equal(estimate(m).status,'held_out_validated_estimate');
});

test('PATCH-13 validation record without matching equation is rejected',()=>{
  const m=patchedModel({numericEquations:[patchedEquation({target:{level:'domain',domain:'extraversion'}})]});
  assert.ok(validateBigFiveModelDefinition(m).includes('TARGET_VALIDATION_WITHOUT_MATCHING_EQUATION'));
});

test('PATCH-14 extended and legacy model-generation provenance must agree',()=>{
  const m=patchedModel({numericEquations:[patchedEquation({extendedTraining:extendedTraining({modelGenerationId:'other'})})],validationRecords:[]});
  assert.ok(validateBigFiveModelDefinition(m).includes('MODEL_GENERATION_PROVENANCE_MISMATCH'));
});

test('PATCH-15 model status alone remains insufficient even with matching inference context',()=>{
  const m=patchedModel({validationRecords:[]});
  assert.equal(estimate(m).status,'provisional_estimate');
});

test('PATCH-16 inference context cannot smuggle questionnaire payloads',()=>{
  const m=patchedModel();
  assert.throws(()=>inferBigFiveFromPatterns({...input({model:m,inferenceContext:context()}),questionnaireResults:[]}));
});

test('PATCH-17 target-specific validation record identity is deterministic in output selection',()=>{
  const e1=estimate(); const e2=estimate();
  assert.equal(e1.validationRecordId,e2.validationRecordId);
  assert.equal(e1.id,e2.id);
});

test('PATCH-18 compatible record is target-specific rather than global',()=>{
  const other=validationRecord({id:'val-other',target:{level:'domain',domain:'agreeableness'}});
  const m=patchedModel({validationRecords:[other]});
  assert.ok(validateBigFiveModelDefinition(m).includes('TARGET_VALIDATION_WITHOUT_MATCHING_EQUATION'));
});
