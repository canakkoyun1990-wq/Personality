import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateBehaviorPatterns } from '../dist/index.js';
import { addEvent, addOpportunity, inputFor, makeDataset, tiny } from './helpers.mjs';

test('Invariant: evidence role IDs are disjoint inside a pattern', () => {
  const d = makeDataset('inv1');
  addEvent(d, 'e1');
  addEvent(d, 'e2', '2026-02-01T10:00');
  addOpportunity(d, 'op1', 'e1', 'response', 'behavior_observed');
  addOpportunity(d, 'op2', 'e2', 'response', 'no_observed_behavior');
  const result = aggregateBehaviorPatterns(inputFor([d]), { ...tiny, enabledPatterns: ['responsivity'] });
  for (const p of result.patterns) {
    const all = [...p.supportingEvidenceIds, ...p.counterevidenceIds, ...p.ambiguousEvidenceIds, ...p.excludedEvidenceIds];
    assert.equal(all.length, new Set(all).size);
  }
});

test('Invariant: rates use only supporting + counterevidence', () => {
  const d = makeDataset('inv2');
  addEvent(d, 'e1');
  addEvent(d, 'e2', '2026-02-01T10:00');
  addOpportunity(d, 'op1', 'e1', 'response', 'behavior_observed');
  addOpportunity(d, 'op2', 'e2', 'response', 'unresolved');
  const result = aggregateBehaviorPatterns(inputFor([d]), { ...tiny, enabledPatterns: ['responsivity'] });
  const p = result.patterns.find((x) => x.scopeLevel === 'conversation');
  assert.equal(p.distribution.eligibleCount, p.distribution.supportingCount + p.distribution.counterevidenceCount);
  assert.equal(p.distribution.supportRate, 1);
});

test('Invariant: relationship metadata cannot claim lower inference use', () => {
  const d = makeDataset('inv3');
  assert.throws(
    () => aggregateBehaviorPatterns(inputFor([d], { relationships: [{ relationshipId: 'r', focalSubjectId: 'subject-me', counterpartSubjectId: d.partnerSubject, relationshipType: 'friendship', source: 'explicit_user', usedForLowerInference: true }] }), { ...tiny, enabledPatterns: ['responsivity'] }),
    /aggregation-only/,
  );
});

test('Invariant: cross-layer conversation mismatch is rejected', () => {
  const d = makeDataset('inv4');
  d.interaction = { conversationId: 'wrong', configHash: 'x', turns: [], sessions: [] };
  assert.throws(() => aggregateBehaviorPatterns(inputFor([d]), { ...tiny, enabledPatterns: ['conversation_initiation_tendency'] }), /Conversation ID mismatch/);
});


test('Invariant: empty conversation patterns keep unique scope-bound IDs', () => {
  const a = makeDataset('empty-a');
  const b = makeDataset('empty-b');
  const result = aggregateBehaviorPatterns(inputFor([a, b]), { ...tiny, enabledPatterns: ['directness_tendency'] });
  const conversations = result.patterns.filter((x) => x.scopeLevel === 'conversation');
  assert.equal(conversations.length, 2);
  assert.equal(new Set(conversations.map((x) => x.id)).size, 2);
  assert.deepEqual(new Set(conversations.flatMap((x) => x.conversationIds)), new Set([a.semanticBehavior.conversationId, b.semanticBehavior.conversationId]));
});
