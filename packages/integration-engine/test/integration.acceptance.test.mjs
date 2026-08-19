import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePlanHash,
  integrateEvidenceChannels,
  validatePlan,
} from '../dist/index.js';
import {
  behaviorDefinition,
  claim,
  input,
  measurementUse,
  pattern,
  patternResult,
  plan,
  qInput,
  qSelfReportClaim,
  questionnaireDefinition,
  questionnaireInput,
  questionnaireResult,
  selfReportResult,
} from './helpers.mjs';

function only(result) {
  assert.equal(result.comparisons.length, 1);
  return result.comparisons[0];
}

function throwsCode(fn, code) {
  assert.throws(fn, (error) => Array.isArray(error.issues) && error.issues.some((x) => x.code === code));
}

// AC-01
 test('AC-01 integration plan has deterministic hash', () => {
  assert.match(computePlanHash(plan()), /^[a-f0-9]{64}$/);
});

// AC-02
 test('AC-02 identical plan yields identical hash', () => {
  assert.equal(computePlanHash(plan()), computePlanHash(plan()));
});

// AC-03
 test('AC-03 changed definition changes plan hash', () => {
  assert.notEqual(computePlanHash(plan()), computePlanHash(plan([behaviorDefinition({ label: 'Changed' })])));
});

// AC-04
 test('AC-04 duplicate construct ids rejected', () => {
  const issues = validatePlan(plan([behaviorDefinition(), behaviorDefinition({ label: 'Two' })]));
  assert.ok(issues.some((x) => x.code === 'DUPLICATE_CONSTRUCT_DEFINITION' && x.severity === 'error'));
});

// AC-05
 test('AC-05 empty construct id rejected', () => {
  assert.ok(validatePlan(plan([behaviorDefinition({ id: ' ' })])).some((x) => x.code === 'INVALID_CONSTRUCT_DEFINITION'));
});

// AC-06
 test('AC-06 direct communication questionnaire bridge rejected', () => {
  const definition = behaviorDefinition({
    questionnaireBindings: questionnaireDefinition().questionnaireBindings,
  });
  assert.ok(validatePlan(plan([definition])).some((x) => x.code === 'FORBIDDEN_COMMUNICATION_QUESTIONNAIRE_BRIDGE'));
});

// AC-07
 test('AC-07 v0.8 channel pair type has no communication_questionnaire runtime path', () => {
  const src = JSON.stringify(behaviorDefinition());
  assert.equal(src.includes('communication_questionnaire'), false);
});

// AC-08
 test('AC-08 invalid questionnaire neutral band rejected', () => {
  const d = questionnaireDefinition();
  d.questionnaireBindings[0].interpretation.neutralBandAbsZ = 0;
  assert.ok(validatePlan(plan([d])).some((x) => x.code === 'INVALID_QUESTIONNAIRE_DIRECTION_RULE'));
});

// AC-09
 test('AC-09 questionnaire subject mismatch rejected', () => {
  const qi = questionnaireInput(questionnaireResult({ subjectId: 'other' }));
  throwsCode(() => integrateEvidenceChannels(qInput({ questionnaireInputs: [qi] }), plan([questionnaireDefinition()])), 'SUBJECT_MISMATCH');
});

// AC-10
 test('AC-10 self-report subject mismatch rejected', () => {
  throwsCode(() => integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([claim()], { subjectId: 'other' })] }), plan()), 'SUBJECT_MISMATCH');
});

// AC-11
 test('AC-11 pattern focal subject mismatch rejected', () => {
  throwsCode(() => integrateEvidenceChannels(input({ patternResults: [patternResult([pattern({ focalSubjectId: 'other' })])] }), plan()), 'SUBJECT_MISMATCH');
});

// AC-12
 test('AC-12 empty channels allowed', () => {
  const result = integrateEvidenceChannels(input({ patternResults: [], questionnaireInputs: [], selfReportResults: [] }), plan());
  assert.equal(only(result).relation, 'missing_evidence');
});

// AC-13
 test('AC-13 support-dominant plus asserted yields agreement', () => {
  assert.equal(only(integrateEvidenceChannels(input(), plan())).relation, 'agreement');
});

// AC-14
 test('AC-14 counterevidence-dominant plus denied yields agreement', () => {
  const result = integrateEvidenceChannels(input({
    patternResults: [patternResult([pattern({ evidenceBalance: 'counterevidence_dominant' })])],
    selfReportResults: [selfReportResult([claim({ stance: 'denied' })])],
  }), plan());
  assert.equal(only(result).relation, 'agreement');
});

// AC-15
 test('AC-15 support-dominant plus denied yields discrepancy', () => {
  const result = integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([claim({ stance: 'denied' })])] }), plan());
  assert.equal(only(result).relation, 'discrepancy');
});

// AC-16
 test('AC-16 counterevidence-dominant plus asserted yields discrepancy', () => {
  const result = integrateEvidenceChannels(input({ patternResults: [patternResult([pattern({ evidenceBalance: 'counterevidence_dominant' })])] }), plan());
  assert.equal(only(result).relation, 'discrepancy');
});

// AC-17
 test('AC-17 mixed pattern yields partial agreement', () => {
  const result = integrateEvidenceChannels(input({ patternResults: [patternResult([pattern({ evidenceBalance: 'mixed' })])] }), plan());
  assert.equal(only(result).relation, 'partial_agreement');
});

// AC-18
 test('AC-18 ambivalent claim yields partial agreement', () => {
  const result = integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([claim({ stance: 'ambivalent' })])] }), plan());
  assert.equal(only(result).relation, 'partial_agreement');
});

// AC-19
 test('AC-19 unclear claim is not comparable', () => {
  const result = integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([claim({ stance: 'unclear' })])] }), plan());
  assert.equal(only(result).relation, 'not_comparable');
});

// AC-20
 test('AC-20 insufficient pattern is not comparable when still observable', () => {
  const result = integrateEvidenceChannels(input({ patternResults: [patternResult([pattern({ evidenceBalance: 'insufficient', sufficiency: { overall: 'insufficient' }, uncertainty: { status: 'insufficient', reasons: ['insufficient_evidence'] } })])] }), plan());
  assert.equal(only(result).relation, 'not_comparable');
});

// AC-21
 test('AC-21 not-observable pattern yields insufficient observability', () => {
  const result = integrateEvidenceChannels(input({ patternResults: [patternResult([pattern({ uncertainty: { status: 'not_observable', reasons: ['construct_not_observable'] } })])] }), plan());
  assert.equal(only(result).relation, 'insufficient_observability');
});

// AC-22
 test('AC-22 exact pattern anchor recorded', () => {
  const c = claim({ anchorRefs: [{ channel: 'communication', objectType: 'behavior_pattern', objectId: 'pat_1' }] });
  const cmp = only(integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([c])] }), plan()));
  assert.equal(cmp.scope.anchor, 'exact');
  assert.ok(cmp.rationaleCodes.includes('EXACT_PATTERN_ANCHOR'));
});

// AC-23
 test('AC-23 anchor does not force agreement direction', () => {
  const c = claim({ stance: 'denied', anchorRefs: [{ channel: 'communication', objectType: 'behavior_pattern', objectId: 'pat_1' }] });
  assert.equal(only(integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([c])] }), plan())).relation, 'discrepancy');
});

// AC-24
 test('AC-24 wrong construct tag yields no eligible pair', () => {
  const result = integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([claim({ constructTags: ['other'] })])] }), plan());
  assert.equal(only(result).relation, 'missing_evidence');
});

// AC-25
 test('AC-25 disallowed claim type not compared', () => {
  const result = integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([claim({ claimType: 'event_interpretation' })])] }), plan());
  assert.equal(only(result).relation, 'missing_evidence');
});

// AC-26
 test('AC-26 dyad-specific matching scope yields context-specific agreement', () => {
  const p = pattern({ scopeLevel: 'dyad', relationshipIds: ['rel_1'], counterpartSubjectId: 'other_1' });
  const c = claim({ contextScope: { relationshipIds: ['rel_1'], relationshipTypes: [], situationTags: [], channelTags: [], scopeStatus: 'explicit' } });
  assert.equal(only(integrateEvidenceChannels(input({ patternResults: [patternResult([p])], selfReportResults: [selfReportResult([c])] }), plan())).relation, 'context_specific_agreement');
});

// AC-27
 test('AC-27 relationship-type matching scope yields context-specific agreement', () => {
  const p = pattern({ scopeLevel: 'relationship_type', relationshipType: 'friendship' });
  const c = claim({ contextScope: { relationshipIds: [], relationshipTypes: ['friendship'], situationTags: [], channelTags: [], scopeStatus: 'explicit' } });
  assert.equal(only(integrateEvidenceChannels(input({ patternResults: [patternResult([p])], selfReportResults: [selfReportResult([c])] }), plan())).relation, 'context_specific_agreement');
});

// AC-28
 test('AC-28 disjoint relationship scopes are not comparable', () => {
  const p = pattern({ scopeLevel: 'dyad', relationshipIds: ['rel_1'] });
  const c = claim({ contextScope: { relationshipIds: ['rel_2'], relationshipTypes: [], situationTags: [], channelTags: [], scopeStatus: 'explicit' } });
  const cmp = only(integrateEvidenceChannels(input({ patternResults: [patternResult([p])], selfReportResults: [selfReportResult([c])] }), plan()));
  assert.equal(cmp.relation, 'not_comparable');
  assert.equal(cmp.scope.relationship, 'disjoint');
});

// AC-29
 test('AC-29 disjoint bounded temporal scopes are not comparable', () => {
  const c = claim({ temporalScope: { kind: 'bounded_period', from: '2020-01-01', to: '2020-12-31', status: 'explicit' } });
  const cmp = only(integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([c])] }), plan()));
  assert.equal(cmp.relation, 'not_comparable');
  assert.equal(cmp.scope.temporal, 'disjoint');
});

// AC-30
 test('AC-30 partial temporal overlap retained', () => {
  const c = claim({ temporalScope: { kind: 'bounded_period', from: '2024-01-01', to: '2025-06-01', status: 'explicit' } });
  const cmp = only(integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([c])] }), plan()));
  assert.equal(cmp.scope.temporal, 'partial_overlap');
  assert.equal(cmp.relation, 'partial_agreement');
});

// AC-31
 test('AC-31 future expectation not treated as current pattern agreement', () => {
  const c = claim({ temporalScope: { kind: 'future_expectation', status: 'explicit' } });
  assert.equal(only(integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([c])] }), plan())).relation, 'not_comparable');
});

// AC-32
 test('AC-32 questionnaire scale without interpretation rule is not comparable', () => {
  const d = questionnaireDefinition();
  d.questionnaireBindings[0].interpretation = null;
  assert.equal(only(integrateEvidenceChannels(qInput(), plan([d]))).relation, 'not_comparable');
});

// AC-33
 test('AC-33 positive z produces positive questionnaire direction', () => {
  assert.equal(only(integrateEvidenceChannels(qInput(), plan([questionnaireDefinition()]))).leftDirection, 'positive');
});

// AC-34
 test('AC-34 negative z produces negative questionnaire direction', () => {
  const q = questionnaireResult({ referenceComparisons: [{ referenceSetId: 'ref_1', scaleId: 'extraversion', zScore: -1.2, percentile: 10, status: 'computed' }] });
  const result = integrateEvidenceChannels(qInput({ questionnaireInputs: [questionnaireInput(q)] }), plan([questionnaireDefinition()]));
  assert.equal(only(result).leftDirection, 'negative');
});

// AC-35
 test('AC-35 z within neutral band produces mixed direction', () => {
  const q = questionnaireResult({ referenceComparisons: [{ referenceSetId: 'ref_1', scaleId: 'extraversion', zScore: 0.2, percentile: 55, status: 'computed' }] });
  const result = integrateEvidenceChannels(qInput({ questionnaireInputs: [questionnaireInput(q)] }), plan([questionnaireDefinition()]));
  assert.equal(only(result).leftDirection, 'mixed');
});

// AC-36
 test('AC-36 higherRepresents negative inverts direction', () => {
  const d = questionnaireDefinition();
  d.questionnaireBindings[0].interpretation.higherRepresents = 'negative';
  assert.equal(only(integrateEvidenceChannels(qInput(), plan([d]))).leftDirection, 'negative');
});

// AC-37
 test('AC-37 missing reference comparison is not comparable', () => {
  const q = questionnaireResult({ referenceComparisons: [] });
  assert.equal(only(integrateEvidenceChannels(qInput({ questionnaireInputs: [questionnaireInput(q)] }), plan([questionnaireDefinition()]))).relation, 'not_comparable');
});

// AC-38
 test('AC-38 wrong reference set is not comparable', () => {
  const q = questionnaireResult({ referenceComparisons: [{ referenceSetId: 'other_ref', scaleId: 'extraversion', zScore: 1, percentile: 84, status: 'computed' }] });
  assert.equal(only(integrateEvidenceChannels(qInput({ questionnaireInputs: [questionnaireInput(q)] }), plan([questionnaireDefinition()]))).relation, 'not_comparable');
});

// AC-39
 test('AC-39 unscored questionnaire scale is not comparable', () => {
  const q = questionnaireResult({ scaleScores: [{ scaleId: 'extraversion', status: 'insufficient_responses', score: null }] });
  assert.equal(only(integrateEvidenceChannels(qInput({ questionnaireInputs: [questionnaireInput(q)] }), plan([questionnaireDefinition()]))).relation, 'not_comparable');
});

// AC-40
 test('AC-40 positive questionnaire direction plus asserted claim yields agreement', () => {
  assert.equal(only(integrateEvidenceChannels(qInput(), plan([questionnaireDefinition()]))).relation, 'agreement');
});

// AC-41
 test('AC-41 positive questionnaire direction plus denied claim yields discrepancy', () => {
  const sr = selfReportResult([qSelfReportClaim({ stance: 'denied' })]);
  assert.equal(only(integrateEvidenceChannels(qInput({ selfReportResults: [sr] }), plan([questionnaireDefinition()]))).relation, 'discrepancy');
});

// AC-42
 test('AC-42 questionnaire self-report comparison does not import communication patterns', () => {
  const result = integrateEvidenceChannels(qInput(), plan([questionnaireDefinition()]));
  assert.ok(result.comparisons.every((cmp) => [...cmp.left, ...cmp.right].every((ref) => ref.channel !== 'communication')));
});

// AC-43
 test('AC-43 planned pair without left source yields missing evidence', () => {
  assert.equal(only(integrateEvidenceChannels(input({ patternResults: [] }), plan())).relation, 'missing_evidence');
});

// AC-44
 test('AC-44 planned pair without right source yields missing evidence', () => {
  assert.equal(only(integrateEvidenceChannels(input({ selfReportResults: [] }), plan())).relation, 'missing_evidence');
});

// AC-45
 test('AC-45 missing evidence is not discrepancy', () => {
  const cmp = only(integrateEvidenceChannels(input({ selfReportResults: [] }), plan()));
  assert.equal(cmp.relation, 'missing_evidence');
  assert.notEqual(cmp.relation, 'discrepancy');
});

// AC-46
 test('AC-46 observability claim can contextualize pattern id', () => {
  const obs = claim({ id: 'obs_1', claimType: 'observability_context', constructTags: [], anchorRefs: [{ channel: 'communication', objectType: 'behavior_pattern', objectId: 'pat_1' }] });
  const result = integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([claim(), obs])] }), plan());
  assert.equal(result.coverageContexts.length, 1);
  assert.deepEqual(result.coverageContexts[0].targetPatternIds, ['pat_1']);
});

// AC-47
 test('AC-47 coverage context does not mutate pattern evidence scope', () => {
  const p = pattern();
  const before = structuredClone(p.evidenceScope);
  const obs = claim({ id: 'obs_1', claimType: 'observability_context', constructTags: [], anchorRefs: [{ channel: 'communication', objectType: 'behavior_pattern', objectId: 'pat_1' }] });
  integrateEvidenceChannels(input({ patternResults: [patternResult([p])], selfReportResults: [selfReportResult([claim(), obs])] }), plan());
  assert.deepEqual(p.evidenceScope, before);
});

// AC-48
 test('AC-48 no numeric coverage score is generated', () => {
  const obs = claim({ id: 'obs_1', claimType: 'observability_context', constructTags: [], anchorRefs: [{ channel: 'communication', objectType: 'behavior_pattern', objectId: 'pat_1' }] });
  const result = integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([claim(), obs])] }), plan());
  assert.equal(JSON.stringify(result.coverageContexts).includes('coverageScore'), false);
});

// AC-49
 test('AC-49 held-out validation without study id rejected', () => {
  const p = plan([questionnaireDefinition()], { researchContext: { purpose: 'held_out_validation', studyId: null, modelGenerationId: 'model_1' } });
  throwsCode(() => integrateEvidenceChannels(qInput(), p), 'HELD_OUT_RESEARCH_CONTEXT_INCOMPLETE');
});

// AC-50
 test('AC-50 held-out validation without model generation rejected', () => {
  const p = plan([questionnaireDefinition()], { researchContext: { purpose: 'held_out_validation', studyId: 'study_1', modelGenerationId: null } });
  throwsCode(() => integrateEvidenceChannels(qInput(), p), 'HELD_OUT_RESEARCH_CONTEXT_INCOMPLETE');
});

// AC-51
 test('AC-51 held-out validation without held-out use rejected', () => {
  const p = plan([questionnaireDefinition()], { researchContext: { purpose: 'held_out_validation', studyId: 'study_1', modelGenerationId: 'model_1' } });
  throwsCode(() => integrateEvidenceChannels(qInput(), p), 'HELD_OUT_USE_MISSING');
});

// AC-52
 test('AC-52 training exposure for same generation is contaminated', () => {
  const held = measurementUse({ id: 'held', role: 'held_out_validation_criterion', studyId: 'study_1', split: 'holdout', modelExposure: [{ modelGenerationId: 'model_1', exposureType: 'unexposed' }] });
  const train = measurementUse({ id: 'train', role: 'calibration_training_target', studyId: 'study_1', split: 'train', modelExposure: [{ modelGenerationId: 'model_1', exposureType: 'training_target' }] });
  const p = plan([questionnaireDefinition()], { researchContext: { purpose: 'held_out_validation', studyId: 'study_1', modelGenerationId: 'model_1' } });
  throwsCode(() => integrateEvidenceChannels(qInput({ questionnaireInputs: [questionnaireInput(questionnaireResult(), [held, train])] }), p), 'HELD_OUT_CONTAMINATED');
});

// AC-53
 test('AC-53 valid held-out use is independent', () => {
  const held = measurementUse({ id: 'held', role: 'held_out_validation_criterion', studyId: 'study_1', split: 'holdout', modelExposure: [{ modelGenerationId: 'model_1', exposureType: 'unexposed' }] });
  const p = plan([questionnaireDefinition()], { researchContext: { purpose: 'held_out_validation', studyId: 'study_1', modelGenerationId: 'model_1' } });
  const result = integrateEvidenceChannels(qInput({ questionnaireInputs: [questionnaireInput(questionnaireResult(), [held])] }), p);
  assert.equal(result.run.researchIndependence, 'independent');
  assert.equal(result.questionnaireUseAudits[0].independence, 'independent');
});

// AC-54
 test('AC-54 integration run deterministic', () => {
  assert.deepEqual(integrateEvidenceChannels(input(), plan()), integrateEvidenceChannels(input(), plan()));
});

// AC-55
 test('AC-55 comparison ids stable for identical input', () => {
  assert.equal(only(integrateEvidenceChannels(input(), plan())).id, only(integrateEvidenceChannels(input(), plan())).id);
});

// AC-56
 test('AC-56 source evidence refs remain channel typed', () => {
  const cmp = only(integrateEvidenceChannels(input(), plan()));
  assert.deepEqual(cmp.left.map((x) => x.channel), ['communication']);
  assert.deepEqual(cmp.right.map((x) => x.channel), ['self_report']);
});

// AC-57
 test('AC-57 evidence edges point to source ids', () => {
  const result = integrateEvidenceChannels(input(), plan());
  assert.ok(result.evidenceEdges.some((edge) => edge.toId === 'pat_1'));
  assert.ok(result.evidenceEdges.some((edge) => edge.toId === 'claim_1'));
});

// AC-58
 test('AC-58 construct summary has relation counts and no score', () => {
  const summary = integrateEvidenceChannels(input(), plan()).constructSummaries[0];
  assert.equal(summary.relationCounts.agreement, 1);
  assert.equal(Object.prototype.hasOwnProperty.call(summary, 'score'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(summary, 'overallScore'), false);
});

// AC-59
 test('AC-59 mixed agreement and discrepancy yields overall mixed', () => {
  const sr = selfReportResult([claim({ id: 'c1', stance: 'asserted' }), claim({ id: 'c2', stance: 'denied' })]);
  const summary = integrateEvidenceChannels(input({ selfReportResults: [sr] }), plan()).constructSummaries[0];
  assert.equal(summary.overallStatus, 'mixed');
});

// AC-60
 test('AC-60 only agreement/context-specific agreement yields convergent', () => {
  const p1 = pattern({ id: 'p1', scopeLevel: 'dyad', relationshipIds: ['r1'] });
  const c1 = claim({ id: 'c1', contextScope: { relationshipIds: ['r1'], relationshipTypes: [], situationTags: [], channelTags: [], scopeStatus: 'explicit' } });
  const summary = integrateEvidenceChannels(input({ patternResults: [patternResult([p1])], selfReportResults: [selfReportResult([c1])] }), plan()).constructSummaries[0];
  assert.equal(summary.overallStatus, 'convergent');
});
