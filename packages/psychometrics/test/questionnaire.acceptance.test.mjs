import assert from 'node:assert/strict';
import test from 'node:test';
import {
  IPIP_BFM_50_EN_REFERENCE,
  IPIP_BFM_50_INSTRUMENT,
  assignQuestionnaireMeasurementUse,
  isInstrumentUseAllowed,
  registerInstrumentVersion,
  scoreQuestionnaire,
} from '../dist/index.js';
import { administration, scale, syntheticRegistered } from './helpers.mjs';

test('AC-01 instrument and version are distinct', () => {
  const r = syntheticRegistered();
  assert.equal(r.version.instrumentId, r.instrument.id);
  assert.notEqual(r.version.id, r.instrument.id);
});

test('AC-02 definition hash is deterministic', () => {
  assert.equal(syntheticRegistered().definitionHash, syntheticRegistered().definitionHash);
});

test('AC-03 definition hash changes with scoring definition', () => {
  const a = syntheticRegistered();
  const changed = structuredClone(a.version);
  delete changed.definitionHash;
  changed.scales[0].itemRules[0].transform = 'reverse';
  const b = registerInstrumentVersion(a.instrument, changed);
  assert.notEqual(a.definitionHash, b.definitionHash);
});

test('AC-04 item order is explicit and preserved', () => {
  assert.deepEqual(syntheticRegistered().version.items.map((x) => x.order), [1, 2, 3, 4]);
});

test('AC-05 response options are explicit', () => {
  const options = syntheticRegistered().version.responseScales[0].options;
  assert.deepEqual(options.map((x) => x.score), [1, 2, 3, 4, 5]);
});

test('AC-06 response value outside allowed scale is rejected', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r, { i1: 9, i2: 2, i3: 3, i4: 3 }));
  assert.ok(result.issues.some((x) => x.code === 'RESPONSE_VALUE_NOT_ALLOWED'));
  assert.equal(result.protocolStatus.scorability, 'unscorable');
});

test('AC-07 duplicate responses are rejected', () => {
  const r = syntheticRegistered();
  const adm = administration(r);
  adm.responses.push({ ...adm.responses[0], id: 'duplicate' });
  const result = scoreQuestionnaire(r, adm);
  assert.ok(result.issues.some((x) => x.code === 'DUPLICATE_RESPONSE'));
});

test('AC-08 unknown item responses are retained as issues not silently scored', () => {
  const r = syntheticRegistered();
  const adm = administration(r);
  adm.responses.push({ id: 'unknown-response', itemId: 'not-an-item', value: 3 });
  const result = scoreQuestionnaire(r, adm);
  assert.ok(result.issues.some((x) => x.code === 'UNKNOWN_ITEM_RESPONSE'));
  assert.ok(result.missingness.unexpectedResponseItemIds.includes('not-an-item'));
});

test('AC-09 response provenance is first-class', () => {
  const r = syntheticRegistered();
  const adm = administration(r);
  const result = scoreQuestionnaire(r, adm);
  assert.ok(result.itemScores.every((x) => adm.responses.some((response) => response.id === x.responseId)));
  assert.ok(result.evidenceEdges.some((x) => x.toType === 'response'));
});

test('AC-10 reverse coding uses response-scale bounds', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r, { i1: 1, i2: 2, i3: 3, i4: 3 }));
  const reversed = result.itemScores.find((x) => x.itemId === 'i2' && x.scaleId === 'domain_x');
  assert.equal(reversed.scoredValue, 4);
});

test('AC-11 sum scoring follows declared rules', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r, { i1: 4, i2: 2, i3: 5, i4: 3 }));
  assert.equal(scale(result, 'domain_x').score, 12); // 4*2 + reverse(2)=4
});

test('AC-12 mean scoring follows declared rules', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r, { i1: 4, i2: 2, i3: 5, i4: 3 }));
  assert.equal(scale(result, 'facet_y').score, 4);
});

test('AC-13 item weights are explicit', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r));
  const scored = result.itemScores.find((x) => x.itemId === 'i1' && x.scaleId === 'domain_x');
  assert.equal(scored.weight, 2);
});

test('AC-14 scale hierarchy is generic', () => {
  const r = syntheticRegistered();
  assert.equal(r.version.scales.find((x) => x.id === 'facet_y').parentScaleId, 'domain_x');
  assert.equal(r.version.scales.find((x) => x.id === 'facet_y').kind, 'facet');
});

test('AC-15 require-complete missing rule abstains for affected scale', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r, { i1: 4, i3: 5, i4: 3 }));
  assert.equal(scale(result, 'domain_x').status, 'insufficient_responses');
  assert.equal(scale(result, 'domain_x').score, null);
});

test('AC-16 minimum-answered mean rule scores only when declared', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r, { i1: 4, i2: 2, i3: 5 }));
  assert.equal(scale(result, 'facet_y').score, 5);
  assert.deepEqual(scale(result, 'facet_y').missingItemIds, ['i4']);
});

test('AC-17 no silent imputation', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r, { i1: 4, i2: 2, i3: 5 }));
  assert.equal(result.itemScores.some((x) => x.itemId === 'i4'), false);
});

test('AC-18 empty completion status', () => {
  const r = syntheticRegistered();
  assert.equal(scoreQuestionnaire(r, administration(r, {})).protocolStatus.completion, 'empty');
});

test('AC-19 partial completion status', () => {
  const r = syntheticRegistered();
  assert.equal(scoreQuestionnaire(r, administration(r, { i1: 3 })).protocolStatus.completion, 'partial');
});

test('AC-20 complete completion status', () => {
  const r = syntheticRegistered();
  assert.equal(scoreQuestionnaire(r, administration(r)).protocolStatus.completion, 'complete');
});

test('AC-21 partial scorability is distinct from completion', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r, { i1: 4, i3: 5 }));
  assert.equal(result.protocolStatus.completion, 'partial');
  assert.equal(result.protocolStatus.scorability, 'partially_scorable');
});

test('AC-22 response quality defaults to not assessed', () => {
  const r = syntheticRegistered();
  assert.equal(scoreQuestionnaire(r, administration(r)).protocolStatus.responseQuality, 'not_assessed');
});

test('AC-23 flagged response-quality assessment is preserved', () => {
  const r = syntheticRegistered();
  const adm = administration(r);
  adm.qualityAssessments = [{ id: 'qa1', kind: 'careless_response', status: 'flagged', methodRef: 'synthetic', details: [] }];
  assert.equal(scoreQuestionnaire(r, adm).protocolStatus.responseQuality, 'flagged');
});

test('AC-24 passed declared checks are distinct from universal validity', () => {
  const r = syntheticRegistered();
  const adm = administration(r);
  adm.qualityAssessments = [{ id: 'qa1', kind: 'attention_check', status: 'passed', methodRef: 'synthetic', details: [] }];
  assert.equal(scoreQuestionnaire(r, adm).protocolStatus.responseQuality, 'passed_declared_checks');
});

test('AC-25 no reference set means no normative comparison', () => {
  const r = syntheticRegistered();
  assert.deepEqual(scoreQuestionnaire(r, administration(r)).referenceComparisons, []);
});

test('AC-26 compatible reference mean and SD can yield z-score', () => {
  const r = syntheticRegistered();
  const ref = {
    id: 'ref-1', instrumentVersionId: r.version.id, definitionHash: r.definitionHash,
    kind: 'local_reference', label: 'Local', populationDescription: 'Synthetic sample', locale: 'en',
    sampleSize: 100, administrationMode: 'test', sourceRef: 'synthetic', limitations: [],
    statistics: [{ scaleId: 'domain_x', mean: 10, standardDeviation: 2 }],
  };
  const result = scoreQuestionnaire(r, administration(r), [ref]);
  const comparison = result.referenceComparisons.find((x) => x.scaleId === 'domain_x');
  assert.equal(comparison.zScore, 1);
});

test('AC-27 percentile tables are reference-bound', () => {
  const r = syntheticRegistered();
  const ref = {
    id: 'ref-p', instrumentVersionId: r.version.id, definitionHash: r.definitionHash,
    kind: 'descriptive_reference', label: 'Reference', populationDescription: 'Synthetic', locale: null,
    sampleSize: 20, administrationMode: null, sourceRef: 'synthetic', limitations: [],
    statistics: [{ scaleId: 'domain_x', percentiles: [{ percentile: 25, score: 8 }, { percentile: 75, score: 11 }] }],
  };
  const result = scoreQuestionnaire(r, administration(r), [ref]);
  assert.equal(result.referenceComparisons.find((x) => x.scaleId === 'domain_x').percentile, 75);
});

test('AC-28 incompatible reference set is not applied', () => {
  const r = syntheticRegistered();
  const ref = {
    id: 'bad-ref', instrumentVersionId: 'other', definitionHash: 'bad', kind: 'normative', label: 'Bad',
    populationDescription: 'Other', locale: null, sampleSize: null, administrationMode: null, sourceRef: 'bad',
    statistics: [], limitations: [],
  };
  const result = scoreQuestionnaire(r, administration(r), [ref]);
  assert.ok(result.referenceComparisons.every((x) => x.status === 'incompatible_reference'));
});

test('AC-29 missing reference statistic remains missing', () => {
  const r = syntheticRegistered();
  const ref = {
    id: 'ref-missing', instrumentVersionId: r.version.id, definitionHash: r.definitionHash, kind: 'local_reference', label: 'Local',
    populationDescription: 'Synthetic', locale: null, sampleSize: 10, administrationMode: null, sourceRef: 'synthetic',
    statistics: [], limitations: [],
  };
  const result = scoreQuestionnaire(r, administration(r), [ref]);
  assert.ok(result.referenceComparisons.every((x) => x.status === 'reference_statistic_missing'));
});

test('AC-30 raw/base and transformed item scores remain distinguishable', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r, { i1: 4, i2: 2, i3: 5, i4: 3 }));
  const reverse = result.itemScores.find((x) => x.itemId === 'i2');
  assert.equal(reverse.baseScore, 2);
  assert.equal(reverse.scoredValue, 4);
});

test('AC-31 reference comparison has provenance edge', () => {
  const r = syntheticRegistered();
  const ref = {
    id: 'ref-edge', instrumentVersionId: r.version.id, definitionHash: r.definitionHash, kind: 'local_reference', label: 'Local',
    populationDescription: 'Synthetic', locale: null, sampleSize: 10, administrationMode: null, sourceRef: 'synthetic',
    statistics: [{ scaleId: 'domain_x', mean: 10, standardDeviation: 2 }], limitations: [],
  };
  const result = scoreQuestionnaire(r, administration(r), [ref]);
  assert.ok(result.evidenceEdges.some((x) => x.relation === 'compared_with' && x.toId === 'ref-edge'));
});

test('AC-32 public-domain license can explicitly allow commercial use', () => {
  const r = registerInstrumentVersion(IPIP_BFM_50_INSTRUMENT, IPIP_BFM_50_EN_REFERENCE);
  assert.equal(isInstrumentUseAllowed(r.version, 'commercial'), true);
});

test('AC-33 permission-required instrument can block commercial use', () => {
  const r = syntheticRegistered();
  const version = structuredClone(r.version);
  delete version.definitionHash;
  version.id = 'restricted-v1';
  version.license = { name: 'restricted', status: 'permission_required', allowedUses: ['personal', 'research'], copyrightHolder: 'holder', sourceRef: 'source', notes: [] };
  const restricted = registerInstrumentVersion(r.instrument, version);
  assert.equal(isInstrumentUseAllowed(restricted.version, 'commercial'), false);
});

test('AC-34 IPIP reference exposes five independently scored domains', () => {
  const r = registerInstrumentVersion(IPIP_BFM_50_INSTRUMENT, IPIP_BFM_50_EN_REFERENCE);
  assert.equal(r.version.scales.length, 5);
  assert.ok(r.version.scales.every((x) => x.kind === 'domain'));
});

test('AC-35 IPIP factor labels are preserved rather than silently renamed', () => {
  const r = registerInstrumentVersion(IPIP_BFM_50_INSTRUMENT, IPIP_BFM_50_EN_REFERENCE);
  assert.ok(r.version.scales.some((x) => x.id === 'emotional_stability'));
  assert.ok(r.version.scales.some((x) => x.id === 'intellect_imagination'));
});

test('AC-36 IPIP reference reverse-coding key is executable', () => {
  const r = registerInstrumentVersion(IPIP_BFM_50_INSTRUMENT, IPIP_BFM_50_EN_REFERENCE);
  const responses = Object.fromEntries(r.version.items.map((x) => [x.id, 1]));
  const result = scoreQuestionnaire(r, administration(r, responses, { id: 'ipip-adm' }));
  const reversed = result.itemScores.find((x) => x.itemId === 'ipip-bfm-50-item-2');
  assert.equal(reversed.scoredValue, 5);
});

test('AC-37 IPIP reference requires complete data per scale', () => {
  const r = registerInstrumentVersion(IPIP_BFM_50_INSTRUMENT, IPIP_BFM_50_EN_REFERENCE);
  const values = Object.fromEntries(r.version.items.filter((x) => x.id !== 'ipip-bfm-50-item-1').map((x) => [x.id, 3]));
  const result = scoreQuestionnaire(r, administration(r, values, { id: 'ipip-missing' }));
  assert.equal(scale(result, 'extraversion').status, 'insufficient_responses');
  assert.ok(result.scaleScores.filter((x) => x.scaleId !== 'extraversion').every((x) => x.status === 'scored'));
});

test('AC-38 independent measurement role is first-class', () => {
  const assigned = assignQuestionnaireMeasurementUse({ questionnaireResultId: 'r1', role: 'independent_user_measurement' });
  assert.equal(assigned.use.role, 'independent_user_measurement');
  assert.equal(assigned.use.studyId, null);
});

test('AC-39 independent measurement cannot masquerade as research split', () => {
  const assigned = assignQuestionnaireMeasurementUse({ questionnaireResultId: 'r1', role: 'independent_user_measurement', split: 'test' });
  assert.equal(assigned.use, null);
  assert.ok(assigned.issues.some((x) => x.code === 'ROLE_SPLIT_MISMATCH'));
});

test('AC-40 calibration/training target requires study provenance', () => {
  const assigned = assignQuestionnaireMeasurementUse({ questionnaireResultId: 'r1', role: 'calibration_training_target', split: 'train' });
  assert.equal(assigned.use, null);
  assert.ok(assigned.issues.some((x) => x.code === 'RESEARCH_ROLE_REQUIRES_STUDY'));
});

test('AC-41 calibration role permits train/tune but not holdout split', () => {
  const ok = assignQuestionnaireMeasurementUse({ questionnaireResultId: 'r1', role: 'calibration_training_target', studyId: 's1', split: 'train' });
  const bad = assignQuestionnaireMeasurementUse({ questionnaireResultId: 'r1', role: 'calibration_training_target', studyId: 's1', split: 'holdout' });
  assert.ok(ok.use);
  assert.equal(bad.use, null);
});

test('AC-42 held-out validation requires study provenance', () => {
  const assigned = assignQuestionnaireMeasurementUse({ questionnaireResultId: 'r1', role: 'held_out_validation_criterion', split: 'holdout' });
  assert.equal(assigned.use, null);
});

test('AC-43 held-out role permits only validation/test/holdout splits', () => {
  const ok = assignQuestionnaireMeasurementUse({ questionnaireResultId: 'r1', role: 'held_out_validation_criterion', studyId: 's1', split: 'test' });
  const bad = assignQuestionnaireMeasurementUse({ questionnaireResultId: 'r1', role: 'held_out_validation_criterion', studyId: 's1', split: 'train' });
  assert.ok(ok.use);
  assert.equal(bad.use, null);
});

test('AC-44 training target cannot later be independent held-out criterion for same model generation', () => {
  const training = assignQuestionnaireMeasurementUse({
    questionnaireResultId: 'r1', role: 'calibration_training_target', studyId: 's1', split: 'train',
    modelExposure: [{ modelGenerationId: 'model-g1', exposureType: 'training_target' }],
  }).use;
  const held = assignQuestionnaireMeasurementUse({
    questionnaireResultId: 'r1', role: 'held_out_validation_criterion', studyId: 's1', split: 'holdout',
    modelExposure: [{ modelGenerationId: 'model-g1', exposureType: 'unexposed' }],
  }, [training]);
  assert.equal(held.use, null);
  assert.ok(held.issues.some((x) => x.code === 'HELD_OUT_CONTAMINATED'));
});

test('AC-45 role can be held out for a distinct unexposed model generation', () => {
  const training = assignQuestionnaireMeasurementUse({
    questionnaireResultId: 'r1', role: 'calibration_training_target', studyId: 's1', split: 'train',
    modelExposure: [{ modelGenerationId: 'model-g1', exposureType: 'training_target' }],
  }).use;
  const held = assignQuestionnaireMeasurementUse({
    questionnaireResultId: 'r1', role: 'held_out_validation_criterion', studyId: 's1', split: 'holdout',
    modelExposure: [{ modelGenerationId: 'model-g2', exposureType: 'unexposed' }],
  }, [training]);
  assert.ok(held.use);
});

test('AC-46 cohort and model exposure are retained explicitly', () => {
  const assigned = assignQuestionnaireMeasurementUse({
    questionnaireResultId: 'r1', role: 'held_out_validation_criterion', studyId: 's1', split: 'validation', cohort: 'cohort-a',
    modelExposure: [{ modelGenerationId: 'g2', exposureType: 'unexposed' }],
  });
  assert.equal(assigned.use.cohort, 'cohort-a');
  assert.deepEqual(assigned.use.modelExposure, [{ modelGenerationId: 'g2', exposureType: 'unexposed' }]);
});

test('AC-47 questionnaire results remain independent instrument scores', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r));
  assert.equal(result.sourceChannel, 'questionnaire');
  assert.equal(result.scoreKind, 'instrument_score');
  assert.equal('behaviorPatternIds' in result, false);
  assert.equal('communicationEstimate' in result, false);
  assert.equal('traitModelEstimate' in result, false);
});
