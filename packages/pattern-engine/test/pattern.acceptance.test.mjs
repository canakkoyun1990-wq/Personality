import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateBehaviorPatterns } from '../dist/index.js';
import { addEvent, addInteraction, addObservation, addOpportunity, addPragmatic, identityFor, inputFor, makeDataset, pattern, tiny } from './helpers.mjs';

function run(datasetOrDatasets, type, extra = {}, inputOptions = {}) {
  const datasets = Array.isArray(datasetOrDatasets) ? datasetOrDatasets : [datasetOrDatasets];
  return aggregateBehaviorPatterns(inputFor(datasets, inputOptions), { ...tiny, enabledPatterns: [type], ...extra });
}

function responseDataset(name, outcomes, partnerSubject = `person-${name}`, months = []) {
  const d = makeDataset(name, partnerSubject);
  outcomes.forEach((outcome, index) => {
    const eventId = `e-${name}-${index}`;
    addEvent(d, eventId, months[index] ?? `2026-${String(index + 1).padStart(2, '0')}-15T10:00`);
    const obsIds = [];
    if (outcome === 'behavior_observed') {
      const obs = addObservation(d, `o-${name}-${index}`, eventId, 'acknowledged_support');
      obsIds.push(obs.id);
    }
    addOpportunity(d, `op-${name}-${index}`, eventId, 'response', outcome, obsIds);
  });
  return d;
}

test('AC-01 Opportunity denominator', () => {
  const d = responseDataset('ac01', ['behavior_observed', 'no_observed_behavior']);
  const r = run(d, 'responsivity');
  const p = pattern(r, 'responsivity');
  assert.equal(p.distribution.presentOpportunityCount, 2);
  assert.equal(p.distribution.eligibleCount, 2);
  assert.equal(p.distribution.supportRate, 0.5);
});

test('AC-02 Uncertain opportunity exclusion', () => {
  const d = responseDataset('ac02', ['behavior_observed']);
  addEvent(d, 'e-uncertain', '2026-02-15T10:00');
  addOpportunity(d, 'op-uncertain', 'e-uncertain', 'response', 'unresolved', [], d.pMe, [d.pPartner], 'uncertain');
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.equal(p.distribution.eligibleCount, 1);
  assert.equal(p.distribution.ambiguousCount, 1);
});

test('AC-03 Absent opportunity exclusion', () => {
  const d = responseDataset('ac03', ['behavior_observed']);
  addEvent(d, 'e-absent', '2026-02-15T10:00');
  addOpportunity(d, 'op-absent', 'e-absent', 'response', 'unresolved', [], d.pMe, [d.pPartner], 'absent');
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.equal(p.distribution.eligibleCount, 1);
  assert.equal(p.distribution.excludedCount, 1);
});

test('AC-04 Evidence of absence', () => {
  const d = responseDataset('ac04', ['no_observed_behavior']);
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.equal(p.distribution.counterevidenceCount, 1);
  assert.equal(p.evidenceItems[0].rationaleCode, 'bounded_response_not_observed');
});

test('AC-05 Absence of evidence guard', () => {
  const d = makeDataset('ac05');
  addEvent(d, 'e1');
  const p = pattern(run(d, 'repair_initiation_tendency'), 'repair_initiation_tendency');
  assert.equal(p.distribution.counterevidenceCount, 0);
  assert.equal(p.distribution.eligibleCount, 0);
});

test('AC-06 Supporting evidence provenance', () => {
  const d = responseDataset('ac06', ['behavior_observed']);
  const r = run(d, 'responsivity');
  const p = pattern(r, 'responsivity');
  assert.equal(p.supportingEvidenceIds.length, 1);
  assert.ok(r.evidenceEdges.some((edge) => edge.fromPatternId === p.id && edge.relation === 'supported_by' && edge.toId === 'op-ac06-0'));
});

test('AC-07 Counterevidence provenance', () => {
  const d = responseDataset('ac07', ['no_observed_behavior']);
  const r = run(d, 'responsivity');
  const p = pattern(r, 'responsivity');
  assert.equal(p.counterevidenceIds.length, 1);
  assert.ok(r.evidenceEdges.some((edge) => edge.fromPatternId === p.id && edge.relation === 'counterevidence_from'));
});

test('AC-08 Ambiguous evidence preserved', () => {
  const d = makeDataset('ac08');
  addEvent(d, 'e1');
  addOpportunity(d, 'op1', 'e1', 'response', 'unresolved');
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.equal(p.distribution.ambiguousCount, 1);
  assert.equal(p.distribution.supportingCount, 0);
  assert.equal(p.distribution.counterevidenceCount, 0);
});

test('AC-09 Responsivity', () => {
  const d = responseDataset('ac09', ['behavior_observed', 'no_observed_behavior', 'unresolved']);
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.equal(p.distribution.supportingCount, 1);
  assert.equal(p.distribution.counterevidenceCount, 1);
  assert.equal(p.distribution.ambiguousCount, 1);
});

test('AC-10 Reciprocity directionality', () => {
  const d = makeDataset('ac10', 'partner-10');
  addEvent(d, 'e1', '2026-01-01T10:00');
  addEvent(d, 'e2', '2026-01-02T10:00');
  addOpportunity(d, 'op-a-b', 'e1', 'response', 'behavior_observed', [], d.pMe, [d.pPartner]);
  addOpportunity(d, 'op-b-a', 'e2', 'response', 'no_observed_behavior', [], d.pPartner, [d.pMe]);
  const p = pattern(run(d, 'reciprocity'), 'reciprocity', 'dyad', 'partner-10');
  assert.equal(p.distribution.directional.length, 2);
  assert.deepEqual(new Set(p.distribution.directional.map((x) => x.directionKey)), new Set(['subject-me->partner-10', 'partner-10->subject-me']));
});

test('AC-11 Reciprocity sufficiency', () => {
  const d = makeDataset('ac11', 'partner-11');
  addEvent(d, 'e1');
  addOpportunity(d, 'op1', 'e1', 'response', 'behavior_observed');
  const p = pattern(run(d, 'reciprocity'), 'reciprocity', 'dyad', 'partner-11');
  assert.equal(p.sufficiency.overall, 'insufficient');
});

test('AC-12 Conversation initiation', () => {
  const d = makeDataset('ac12');
  addInteraction(d, [
    { first: 'focal', time: '2026-01-01T10:00' },
    { first: 'counterpart', time: '2026-02-01T10:00' },
  ]);
  const p = pattern(run(d, 'conversation_initiation_tendency'), 'conversation_initiation_tendency');
  assert.equal(p.distribution.supportingCount, 1);
  assert.equal(p.distribution.counterevidenceCount, 1);
});

test('AC-13 Session threshold provenance', () => {
  const d = makeDataset('ac13');
  addInteraction(d, [{ first: 'focal', time: '2026-01-01T10:00' }]);
  const r = run(d, 'conversation_initiation_tendency');
  assert.deepEqual(r.run.interactionConfigHashes, [`int-${d.semanticBehavior.conversationId}`]);
});

test('AC-14 Repair initiation', () => {
  const d = makeDataset('ac14');
  addEvent(d, 'e1');
  const o = addObservation(d, 'repair-o', 'e1', 'repair_initiated');
  addOpportunity(d, 'repair-op', 'e1', 'repair', 'behavior_observed', [o.id]);
  const p = pattern(run(d, 'repair_initiation_tendency'), 'repair_initiation_tendency');
  assert.equal(p.distribution.supportingCount, 1);
});

test('AC-15 Conflict avoidance support', () => {
  const d = makeDataset('ac15');
  addEvent(d, 'e1', '2026-01-01T10:00', ['conflict_or_disagreement_episode']);
  const o = addObservation(d, 'o1', 'e1', 'conflict_response_deferred');
  addOpportunity(d, 'op1', 'e1', 'direct_confrontation', 'behavior_observed', [o.id]);
  const p = pattern(run(d, 'conflict_avoidance'), 'conflict_avoidance');
  assert.equal(p.distribution.supportingCount, 1);
});

test('AC-16 Conflict avoidance counterevidence', () => {
  const d = makeDataset('ac16');
  addEvent(d, 'e1', '2026-01-01T10:00', ['conflict_or_disagreement_episode']);
  const o = addObservation(d, 'o1', 'e1', 'direct_confrontation');
  addOpportunity(d, 'op1', 'e1', 'direct_confrontation', 'behavior_observed', [o.id]);
  const p = pattern(run(d, 'conflict_avoidance'), 'conflict_avoidance');
  assert.equal(p.distribution.counterevidenceCount, 1);
});

test('AC-17 Softened disagreement ambiguity', () => {
  const d = makeDataset('ac17');
  addEvent(d, 'e1', '2026-01-01T10:00', ['conflict_or_disagreement_episode']);
  const o = addObservation(d, 'o1', 'e1', 'disagreement_softened');
  addOpportunity(d, 'op1', 'e1', 'direct_confrontation', 'behavior_observed', [o.id]);
  const p = pattern(run(d, 'conflict_avoidance'), 'conflict_avoidance');
  assert.equal(p.distribution.ambiguousCount, 1);
});

test('AC-18 Reassurance scope', () => {
  const d = makeDataset('ac18');
  addEvent(d, 'e1');
  const o = addObservation(d, 'o1', 'e1', 'support_requested');
  addOpportunity(d, 'op1', 'e1', 'reassurance', 'behavior_observed', [o.id]);
  const p = pattern(run(d, 'reassurance_seeking_tendency'), 'reassurance_seeking_tendency');
  assert.equal(p.distribution.supportingCount, 1);
});

test('AC-19 Disclosure', () => {
  const d = makeDataset('ac19');
  addEvent(d, 'e1', '2026-01-01T10:00', ['self_disclosure_episode']);
  const o = addObservation(d, 'o1', 'e1', 'self_disclosure_made');
  addOpportunity(d, 'op1', 'e1', 'disclosure', 'behavior_observed', [o.id]);
  const p = pattern(run(d, 'self_disclosure_tendency'), 'self_disclosure_tendency');
  assert.equal(p.distribution.supportingCount, 1);
});

test('AC-20 Directness lower-layer requirement', () => {
  const d = makeDataset('ac20');
  addEvent(d, 'e1');
  addObservation(d, 'o1', 'e1', 'made_request');
  const p = pattern(run(d, 'directness_tendency'), 'directness_tendency');
  assert.equal(p.uncertainty.status, 'not_observable');
  assert.ok(p.uncertainty.reasons.includes('required_lower_layer_missing'));
  assert.deepEqual(p.conversationIds, [d.semanticBehavior.conversationId]);
});

test('AC-21 Boundary setting', () => {
  const d = makeDataset('ac21');
  addEvent(d, 'e1', '2026-01-01T10:00', ['boundary_or_negotiation']);
  const o = addObservation(d, 'o1', 'e1', 'boundary_set');
  addOpportunity(d, 'op1', 'e1', 'boundary_setting', 'behavior_observed', [o.id]);
  const p = pattern(run(d, 'boundary_setting_tendency'), 'boundary_setting_tendency');
  assert.equal(p.distribution.supportingCount, 1);
});

test('AC-22 Withdrawal conservatism', () => {
  const d = makeDataset('ac22');
  addEvent(d, 'e1');
  addOpportunity(d, 'op1', 'e1', 'direct_confrontation', 'no_observed_behavior');
  const p = pattern(run(d, 'withdrawal_tendency'), 'withdrawal_tendency');
  assert.equal(p.distribution.supportingCount, 0);
  assert.equal(p.distribution.ambiguousCount, 1);
});

test('AC-23 Distributional output', () => {
  const d = responseDataset('ac23', ['behavior_observed', 'no_observed_behavior']);
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.ok(Array.isArray(p.distribution.byTime));
  assert.ok(Array.isArray(p.distribution.byDyad));
  assert.equal(p.distribution.eligibleCount, 2);
});

test('AC-24 Context stratification', () => {
  const d = makeDataset('ac24');
  addEvent(d, 'e1', '2026-01-01T10:00', ['support_episode']);
  addEvent(d, 'e2', '2026-02-01T10:00', ['request_response_sequence']);
  addOpportunity(d, 'op1', 'e1', 'response', 'behavior_observed');
  addOpportunity(d, 'op2', 'e2', 'response', 'no_observed_behavior');
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.equal(p.distribution.byEventFamily.length, 2);
});

test('AC-25 Dyad stratification', () => {
  const a = responseDataset('ac25a', ['behavior_observed'], 'dyad-a');
  const b = responseDataset('ac25b', ['no_observed_behavior'], 'dyad-b');
  const p = pattern(run([a, b], 'responsivity'), 'responsivity', 'focal_general');
  assert.equal(p.distribution.byDyad.length, 2);
});

test('AC-26 Explicit identity', () => {
  const a = responseDataset('ac26a', ['behavior_observed'], 'dyad-a');
  const b = responseDataset('ac26b', ['behavior_observed'], 'dyad-b');
  const r = run([a, b], 'responsivity');
  assert.ok(pattern(r, 'responsivity', 'focal_general'));
});

test('AC-27 No identity guessing', () => {
  const a = responseDataset('ac27a', ['behavior_observed'], 'dyad-a');
  const b = responseDataset('ac27b', ['behavior_observed'], 'dyad-b');
  const identity = identityFor([a, b]);
  const target = identity.bindings.find((x) => x.conversationId === b.semanticBehavior.conversationId && x.participantId === b.pPartner);
  target.status = 'ambiguous';
  const r = run([a, b], 'responsivity', {}, { identity });
  assert.equal(r.patterns.filter((x) => x.scopeLevel === 'focal_general').length, 0);
});

test('AC-28 Focal-general minimum', () => {
  const a = responseDataset('ac28', ['behavior_observed'], 'dyad-a');
  const r = run(a, 'responsivity');
  assert.equal(r.patterns.some((x) => x.scopeLevel === 'focal_general'), false);
});

test('AC-29 Focal-general distribution', () => {
  const a = responseDataset('ac29a', ['behavior_observed'], 'dyad-a');
  const b = responseDataset('ac29b', ['no_observed_behavior'], 'dyad-b');
  const p = pattern(run([a, b], 'responsivity'), 'responsivity', 'focal_general');
  assert.deepEqual(new Set(p.distribution.byDyad.map((x) => x.key)), new Set(['dyad-a', 'dyad-b']));
});

test('AC-30 Dyad deviation', () => {
  const a = responseDataset('ac30a', ['behavior_observed', 'behavior_observed'], 'dyad-a');
  const b = responseDataset('ac30b', ['no_observed_behavior', 'no_observed_behavior'], 'dyad-b');
  const r = run([a, b], 'responsivity');
  const p = pattern(r, 'responsivity', 'dyad', 'dyad-a');
  assert.equal(p.comparison.comparable, true);
  assert.equal(p.comparison.direction, 'higher_in_dyad');
});

test('AC-31 No causal partner effect', () => {
  const d = responseDataset('ac31', ['behavior_observed']);
  const serialized = JSON.stringify(run(d, 'responsivity'));
  assert.equal(serialized.includes('partner_effect'), false);
  assert.equal(serialized.includes('caused_by_partner'), false);
});

test('AC-32 Relationship-type aggregation only', () => {
  const a = responseDataset('ac32a', ['behavior_observed'], 'dyad-a');
  const b = responseDataset('ac32b', ['behavior_observed'], 'dyad-b');
  const relationships = [
    { relationshipId: 'r-a', focalSubjectId: 'subject-me', counterpartSubjectId: 'dyad-a', relationshipType: 'friendship', source: 'explicit_user', usedForLowerInference: false },
    { relationshipId: 'r-b', focalSubjectId: 'subject-me', counterpartSubjectId: 'dyad-b', relationshipType: 'friendship', source: 'explicit_user', usedForLowerInference: false },
  ];
  const r = run([a, b], 'responsivity', {}, { relationships });
  assert.equal(r.run.relationshipMetadataUsed, true);
  assert.ok(pattern(r, 'responsivity', 'relationship_type', null, 'friendship'));
});

test('AC-33 Relationship-type minimum', () => {
  const a = responseDataset('ac33', ['behavior_observed'], 'dyad-a');
  const relationships = [{ relationshipId: 'r-a', focalSubjectId: 'subject-me', counterpartSubjectId: 'dyad-a', relationshipType: 'romantic', source: 'explicit_user', usedForLowerInference: false }];
  const r = run(a, 'responsivity', {}, { relationships });
  assert.equal(r.patterns.some((x) => x.scopeLevel === 'relationship_type'), false);
});

test('AC-34 Temporal bins', () => {
  const d = responseDataset('ac34', ['behavior_observed', 'no_observed_behavior'], 'dyad-a', ['2026-01-15T10:00', '2026-02-15T10:00']);
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.deepEqual(p.distribution.byTime.map((x) => x.key), ['2026-01', '2026-02']);
});

test('AC-35 Sparse temporal abstention', () => {
  const d = responseDataset('ac35', ['behavior_observed']);
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.equal(p.temporalProfile.status, 'insufficient_temporal_evidence');
});

test('AC-36 Stability', () => {
  const d = responseDataset('ac36', ['behavior_observed', 'behavior_observed'], 'dyad-a', ['2026-01-15T10:00', '2026-02-15T10:00']);
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.equal(p.temporalProfile.status, 'stable_under_engineering_threshold');
});

test('AC-37 Change', () => {
  const d = responseDataset('ac37', ['no_observed_behavior', 'behavior_observed'], 'dyad-a', ['2026-01-15T10:00', '2026-02-15T10:00']);
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.equal(p.temporalProfile.status, 'change_detected');
  assert.equal(p.temporalProfile.direction, 'increasing');
});

test('AC-38 Mixed time course', () => {
  const d = responseDataset('ac38', ['behavior_observed', 'no_observed_behavior', 'behavior_observed'], 'dyad-a', ['2026-01-15T10:00', '2026-02-15T10:00', '2026-03-15T10:00']);
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.equal(p.temporalProfile.status, 'mixed_or_nonmonotonic');
});

test('AC-39 Evidence sufficiency', () => {
  const d = responseDataset('ac39', ['behavior_observed']);
  const r = aggregateBehaviorPatterns(inputFor([d]), { enabledPatterns: ['responsivity'] });
  const p = pattern(r, 'responsivity');
  assert.equal(p.sufficiency.overall, 'insufficient');
});

test('AC-40 Scope propagation', () => {
  const d = responseDataset('ac40', ['behavior_observed']);
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.deepEqual(p.evidenceScope.evidenceScopeIds, [d.semanticBehavior.evidenceScope.id]);
});

test('AC-41 Observability guard', () => {
  const d = responseDataset('ac41', ['behavior_observed']);
  d.semanticBehavior.evidenceScope.knownMissingChannels = ['signal'];
  const p = pattern(run(d, 'responsivity'), 'responsivity');
  assert.equal(p.evidenceScope.offlineInteractionsObserved, false);
  assert.ok(p.uncertainty.reasons.includes('offline_unobserved'));
  assert.ok(p.uncertainty.reasons.includes('known_missing_channels'));
  assert.equal('relationshipCoverage' in p, false);
});

test('AC-42 Alternative hypotheses', () => {
  const d = makeDataset('ac42');
  const p = pattern(run(d, 'conflict_avoidance'), 'conflict_avoidance');
  assert.ok(p.alternativeHypotheses.some((x) => x.type === 'low_conflict_exposure'));
  assert.ok(p.alternativeHypotheses.some((x) => x.type === 'observability_limited'));
  assert.ok(p.alternativeHypotheses.every((x) => x.evidenceRefs.length > 0));
});

test('AC-43 No trait output', () => {
  const d = responseDataset('ac43', ['behavior_observed']);
  const serialized = JSON.stringify(run(d, 'responsivity'));
  for (const token of ['extraversion', 'agreeableness', 'neuroticism', 'attachment_anxiety', 'diagnosis']) assert.equal(serialized.includes(`"${token}"`), false);
});

test('AC-44 Determinism', () => {
  const d = responseDataset('ac44', ['behavior_observed', 'no_observed_behavior']);
  const a = run(d, 'responsivity');
  const b = run(d, 'responsivity');
  assert.equal(a.run.id, b.run.id);
  assert.deepEqual(a.patterns, b.patterns);
  assert.deepEqual(a.evidenceEdges, b.evidenceEdges);
});

test('AC-45 Lower-layer immutability', () => {
  const d = responseDataset('ac45', ['behavior_observed']);
  const before = structuredClone(d.semanticBehavior);
  run(d, 'responsivity');
  assert.deepEqual(d.semanticBehavior, before);
});

test('Directness positive bridge', () => {
  const d = makeDataset('directness');
  addEvent(d, 'e1', '2026-01-15T10:00', ['request_response_sequence']);
  addObservation(d, 'o1', 'e1', 'made_request', d.pMe, [d.pPartner], ['m1']);
  addPragmatic(d, [{ id: 'm1', value: 'direct' }]);
  const p = pattern(run(d, 'directness_tendency'), 'directness_tendency');
  assert.equal(p.distribution.supportingCount, 1);
});

test('Support request outside reassurance opportunity does not count', () => {
  const d = makeDataset('reassurance-guard');
  addEvent(d, 'e1');
  const o = addObservation(d, 'o1', 'e1', 'support_requested');
  addOpportunity(d, 'op1', 'e1', 'support', 'behavior_observed', [o.id]);
  const p = pattern(run(d, 'reassurance_seeking_tendency'), 'reassurance_seeking_tendency');
  assert.equal(p.distribution.supportingCount, 0);
});
