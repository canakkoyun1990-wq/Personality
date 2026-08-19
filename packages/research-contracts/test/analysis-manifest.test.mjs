import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analysisManifestHash,
  BFI2_SECONDARY_FACETS,
  BIG_FIVE_PRIMARY_DOMAINS,
  createPilotAnalysisManifest,
  PRIMARY_VALIDATION_METRICS,
  PILOT_FEATURE_SET_HASH,
  SECONDARY_VALIDATION_METRICS,
  validateAnalysisManifest,
} from '../dist/index.js';

const codes = (m) => validateAnalysisManifest(m).map((x) => x.code);
const manifest = () => structuredClone(createPilotAnalysisManifest());

test('AM-01 canonical pilot analysis manifest validates', () => assert.deepEqual(validateAnalysisManifest(manifest()), []));
test('AM-02 analysis manifest hash is deterministic', () => assert.equal(analysisManifestHash(manifest()), analysisManifestHash(manifest())));
test('AM-03 exactly five primary domains are frozen', () => assert.equal(BIG_FIVE_PRIMARY_DOMAINS.length, 5));
test('AM-04 exactly fifteen BFI-2 facets are secondary', () => assert.equal(BFI2_SECONDARY_FACETS.length, 15));
test('AM-05 primary metrics are Pearson r and MAE', () => assert.deepEqual([...PRIMARY_VALIDATION_METRICS], ['pearson_r', 'mae']));
test('AM-06 secondary metric set retains distribution and calibration checks', () => assert.deepEqual([...SECONDARY_VALIDATION_METRICS], ['spearman_rho','rmse','out_of_sample_r_squared','mean_prediction_bias','predicted_observed_sd_ratio','calibration_intercept','calibration_slope']));
test('AM-07 high-low dichotomization is rejected', () => { const m=manifest(); m.targets.dichotomizationAllowed=true; assert.ok(codes(m).includes('CONTINUOUS_OUTCOME_REQUIRED')); });
test('AM-08 facet set cannot be silently shortened', () => { const m=manifest(); m.targets.secondaryFacets=m.targets.secondaryFacets.slice(1); assert.ok(codes(m).includes('SECONDARY_FACET_TARGETS_INVALID')); });
test('AM-09 outcome-based observation-window selection is rejected', () => { const m=manifest(); m.observationWindows.selectionUsesCriterionOutcome=true; assert.ok(codes(m).includes('OUTCOME_BASED_WINDOW_SELECTION_FORBIDDEN')); });
test('AM-10 participant is the independent unit', () => { const m=manifest(); m.evaluation.independentUnit='dyad'; assert.ok(codes(m).includes('PARTICIPANT_UNIT_REQUIRED')); });
test('AM-11 dyads cannot be treated as independent resampling units', () => { const m=manifest(); m.evaluation.dyadsResampledAsIndependent=true; assert.ok(codes(m).includes('DYAD_INDEPENDENCE_FORBIDDEN')); });
test('AM-12 pilot model promotion is rejected', () => { const m=manifest(); m.pilotAnalysis.modelPromotionAllowed=true; assert.ok(codes(m).includes('PILOT_PROMOTION_FORBIDDEN')); });
test('AM-13 pilot cannot quietly become predictive CV', () => { const m=manifest(); m.evaluation.resamplingStrategy='nested_participant_grouped_cv'; assert.ok(codes(m).includes('PILOT_RESAMPLING_INVALID')); });
test('AM-14 mean lexical and direct-LLM baselines are all retained', () => { const m=manifest(); m.models.baselines=['mean_intercept']; assert.ok(codes(m).includes('BASELINES_INCOMPLETE')); });
test('AM-15 Ridge and Elastic Net remain initial candidate families', () => { const m=manifest(); m.models.candidateFamilies=['ridge_regression']; assert.ok(codes(m).includes('MODEL_FAMILIES_INVALID')); });
test('AM-16 no deep-learning default can be switched on silently', () => { const m=manifest(); m.models.noDeepLearningDefault=false; assert.ok(codes(m).includes('MODEL_FAMILIES_INVALID')); });
test('AM-17 risk-coverage evaluation is mandatory', () => { const m=manifest(); m.abstention.riskCoverageRequired=false; assert.ok(codes(m).includes('ABSTENTION_EVALUATION_REQUIRED')); });
test('AM-18 learned abstention thresholds are restricted to Dataset C inner CV', () => { const m=manifest(); m.abstention.learnedThresholdPolicy='held_out'; assert.ok(codes(m).includes('ABSTENTION_EVALUATION_REQUIRED')); });
test('AM-19 validation promotion remains target-specific', () => { const m=manifest(); m.promotion.targetSpecific=false; assert.ok(codes(m).includes('TARGET_SPECIFIC_PROMOTION_REQUIRED')); });
test('AM-20 analysis provenance refs are mandatory', () => { const m=manifest(); m.sourceRefs=[]; assert.ok(codes(m).includes('SOURCE_REFS_REQUIRED')); });

test('AM-21 pilot analysis manifest binds the frozen feature-set hash', () => assert.equal(manifest().featureContract.featureSetHash, PILOT_FEATURE_SET_HASH));
test('AM-22 feature-set hash mismatch is rejected', () => { const m=manifest(); m.featureContract.featureSetHash='wrong'; assert.ok(codes(m).includes('FEATURE_CONTRACT_INVALID')); });
