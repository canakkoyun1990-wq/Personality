import assert from 'node:assert/strict';
import test from 'node:test';
import { captureSelfReport, structureSelfReport, validateSelfReportEntryInput } from '../dist/index.js';
import { claim, entry, entryInput } from './helpers.mjs';

const throwsCode = (fn, code) => assert.throws(fn, (error) => error?.issues?.some((x) => x.code === code));

test('AC-01 captures raw self-report without changing text', () => {
  const input = entryInput({ text: '  Ich bin manchmal unsicher.  ' });
  assert.equal(captureSelfReport(input).entry.text, input.text);
});

test('AC-02 source channel is self_report on result', () => {
  assert.equal(structureSelfReport(entry(), [claim()]).sourceChannel, 'self_report');
});

test('AC-03 empty text is rejected', () => throwsCode(() => captureSelfReport(entryInput({ text: '   ' })), 'EMPTY_TEXT'));

test('AC-04 missing subject is rejected', () => throwsCode(() => captureSelfReport(entryInput({ subjectId: ' ' })), 'MISSING_SUBJECT'));

test('AC-05 invalid capture timestamp is rejected', () => throwsCode(() => captureSelfReport(entryInput({ capturedAt: 'not-a-date' })), 'INVALID_CAPTURE_TIME'));

test('AC-06 capture time may be unknown', () => assert.equal(captureSelfReport(entryInput({ capturedAt: null })).entry.capturedAt, null));

test('AC-07 spontaneous entry does not require prompt provenance', () => assert.equal(validateSelfReportEntryInput(entryInput()).length, 0));

test('AC-08 prompted entry records prompt provenance warning when missing', () => {
  const issues = validateSelfReportEntryInput(entryInput({ elicitation: { mode: 'prompted_general', promptText: null, promptRef: null } }));
  assert.ok(issues.some((x) => x.code === 'PROMPT_PROVENANCE_MISSING'));
});

test('AC-09 prompt text is preserved', () => {
  const e = captureSelfReport(entryInput({ elicitation: { mode: 'prompted_general', promptText: 'Wie erlebst du Konflikte?', promptRef: null } })).entry;
  assert.equal(e.elicitation.promptText, 'Wie erlebst du Konflikte?');
});

test('AC-10 entry content hash is deterministic', () => {
  assert.equal(captureSelfReport(entryInput()).entry.contentHash, captureSelfReport(entryInput()).entry.contentHash);
});

test('AC-11 changed raw text changes content hash', () => {
  assert.notEqual(captureSelfReport(entryInput()).entry.contentHash, captureSelfReport(entryInput({ text: 'anders' })).entry.contentHash);
});

test('AC-12 supersession is explicit and old entry remains independent', () => {
  const first = entry();
  const second = entry({ id: 'sr_entry_2', supersedesEntryId: first.id, text: 'Korrektur meiner früheren Aussage.' });
  assert.equal(second.supersedesEntryId, first.id);
  assert.notEqual(second.contentHash, first.contentHash);
});

test('AC-13 supports self_description claim', () => assert.equal(structureSelfReport(entry(), [claim({ claimType: 'self_description' })]).claims[0].claimType, 'self_description'));

test('AC-14 supports felt_experience claim', () => assert.equal(structureSelfReport(entry(), [claim({ claimType: 'felt_experience' })]).claims[0].claimType, 'felt_experience'));

test('AC-15 supports behavioral_tendency claim', () => assert.equal(structureSelfReport(entry(), [claim({ claimType: 'behavioral_tendency' })]).claims[0].claimType, 'behavioral_tendency'));

test('AC-16 supports context_difference claim', () => assert.equal(structureSelfReport(entry(), [claim()]).claims[0].claimType, 'context_difference'));

test('AC-17 supports event_interpretation claim', () => assert.equal(structureSelfReport(entry(), [claim({ claimType: 'event_interpretation', targetType: 'event' })]).claims[0].targetType, 'event'));

test('AC-18 supports representativeness_feedback claim', () => assert.equal(structureSelfReport(entry(), [claim({ claimType: 'representativeness_feedback', targetType: 'behavior_pattern' })]).claims[0].claimType, 'representativeness_feedback'));

test('AC-19 supports observability_context claim', () => assert.equal(structureSelfReport(entry(), [claim({ claimType: 'observability_context', targetType: 'communication_scope' })]).claims[0].targetType, 'communication_scope'));

test('AC-20 supports factual_context without treating it as verified fact', () => assert.equal(structureSelfReport(entry(), [claim({ claimType: 'factual_context' })]).claims[0].claimType, 'factual_context'));

test('AC-21 habitual and current temporal scopes remain distinct', () => {
  const result = structureSelfReport(entry(), [claim(), claim({ statement: 'Current report', temporalScope: { kind: 'current', status: 'explicit' } })]);
  assert.deepEqual(result.claims.map((x) => x.temporalScope.kind), ['habitual_general', 'current']);
});

test('AC-22 bounded retrospective period is preserved', () => {
  const scope = { kind: 'bounded_period', from: '2025-01-01', to: '2025-12-31', status: 'explicit' };
  assert.deepEqual(structureSelfReport(entry(), [claim({ temporalScope: scope })]).claims[0].temporalScope, scope);
});

test('AC-23 invalid bounded period is rejected', () => throwsCode(() => structureSelfReport(entry(), [claim({ temporalScope: { kind: 'bounded_period', from: '2026-12-31', to: '2026-01-01', status: 'explicit' } })]), 'TEMPORAL_SCOPE_INVALID'));

test('AC-24 unspecified temporal scope is valid abstention', () => assert.equal(structureSelfReport(entry(), [claim({ temporalScope: { kind: 'unspecified', status: 'unresolved' } })]).claims[0].temporalScope.kind, 'unspecified'));

test('AC-25 context scope preserves relationship type and situation tags', () => {
  const c = structureSelfReport(entry(), [claim()]).claims[0];
  assert.deepEqual(c.contextScope.relationshipTypes, ['family']);
  assert.deepEqual(c.contextScope.situationTags, ['conflict']);
});

test('AC-26 stance preserves tentativeness instead of converting to confidence probability', () => assert.equal(structureSelfReport(entry(), [claim({ stance: 'tentative' })]).claims[0].stance, 'tentative'));

test('AC-27 ambivalence is representable', () => assert.equal(structureSelfReport(entry(), [claim({ stance: 'ambivalent' })]).claims[0].stance, 'ambivalent'));

test('AC-28 denial is representable', () => assert.equal(structureSelfReport(entry(), [claim({ stance: 'denied' })]).claims[0].stance, 'denied'));

test('AC-29 uncalibrated model support is not rewritten as probability', () => {
  const support = { score: 0.8, scale: 'normalized_0_1', calibrationStatus: 'uncalibrated' };
  assert.deepEqual(structureSelfReport(entry(), [claim({ support })]).claims[0].support, support);
});

test('AC-30 calibrated model support requires calibration reference', () => throwsCode(() => structureSelfReport(entry(), [claim({ support: { score: 0.8, scale: 'normalized_0_1', calibrationStatus: 'calibrated' } })]), 'MODEL_SUPPORT_INVALID'));

test('AC-31 pattern feedback requires explicit pattern anchor', () => {
  const e = entry({ elicitation: { mode: 'pattern_feedback', promptText: 'Ist dieses Pattern repräsentativ?', promptRef: null } });
  throwsCode(() => structureSelfReport(e, [claim({ claimType: 'representativeness_feedback', targetType: 'behavior_pattern' })]), 'PATTERN_FEEDBACK_REQUIRES_ANCHOR');
});

test('AC-32 pattern feedback can anchor by id without importing pattern content', () => {
  const e = entry({ elicitation: { mode: 'pattern_feedback', promptText: 'Ist dieses Pattern repräsentativ?', promptRef: null } });
  const result = structureSelfReport(e, [claim({ claimType: 'representativeness_feedback', targetType: 'behavior_pattern', anchorRefs: [{ channel: 'communication', objectType: 'behavior_pattern', objectId: 'pattern_123' }] })]);
  assert.equal(result.claims[0].anchorRefs[0].objectId, 'pattern_123');
});

test('AC-33 event feedback requires explicit communication anchor', () => {
  const e = entry({ elicitation: { mode: 'event_feedback', promptText: 'Wie war das gemeint?', promptRef: null } });
  throwsCode(() => structureSelfReport(e, [claim({ claimType: 'event_interpretation', targetType: 'event' })]), 'EVENT_FEEDBACK_REQUIRES_ANCHOR');
});

test('AC-34 event feedback can anchor to event id', () => {
  const e = entry({ elicitation: { mode: 'event_feedback', promptText: 'Wie war das gemeint?', promptRef: null } });
  const result = structureSelfReport(e, [claim({ claimType: 'event_interpretation', targetType: 'event', anchorRefs: [{ channel: 'communication', objectType: 'semantic_social_event', objectId: 'evt_1' }] })]);
  assert.equal(result.claims[0].anchorRefs[0].objectId, 'evt_1');
});

test('AC-35 multiple claims from one entry are preserved', () => assert.equal(structureSelfReport(entry(), [claim(), claim({ statement: 'Second claim', claimType: 'behavioral_tendency' })]).claims.length, 2));

test('AC-36 duplicate structured claims are de-duplicated with warning', () => {
  const c = claim();
  const result = structureSelfReport(entry(), [c, c]);
  assert.equal(result.claims.length, 1);
  assert.ok(result.issues.some((x) => x.code === 'DUPLICATE_CLAIM'));
});

test('AC-37 derived claim points back to immutable raw entry', () => {
  const result = structureSelfReport(entry(), [claim()]);
  assert.ok(result.evidenceEdges.some((x) => x.fromType === 'self_report_claim' && x.relation === 'derived_from' && x.toId === result.entry.id));
});

test('AC-38 communication anchor is provenance only, not comparison result', () => {
  const result = structureSelfReport(entry(), [claim({ anchorRefs: [{ channel: 'communication', objectType: 'message', objectId: 'msg_1' }] })]);
  const edge = result.evidenceEdges.find((x) => x.relation === 'anchored_to');
  assert.equal(edge.externalChannel, 'communication');
  assert.equal('agreement' in result, false);
});

test('AC-39 extraction method is explicit', () => assert.equal(structureSelfReport(entry(), [claim()], { method: 'human_annotation' }).extractionRun.method, 'human_annotation'));

test('AC-40 model provenance can be stored without model dependency', () => {
  const run = structureSelfReport(entry(), [claim()], { method: 'model_adapter', adapterId: 'local-stub', adapterVersion: '1', modelId: 'm', modelVersion: '1' }).extractionRun;
  assert.equal(run.adapterId, 'local-stub');
  assert.equal(run.modelId, 'm');
});

test('AC-41 extraction context allowlist excludes questionnaire and communication content', () => assert.deepEqual(structureSelfReport(entry(), [claim()]).extractionRun.allowedContextSources, ['self_report_entry', 'explicit_anchor_ids']));

test('AC-42 construct tags remain descriptive metadata, not trait scores', () => {
  const c = structureSelfReport(entry(), [claim({ constructTags: ['conflict_avoidance'] })]).claims[0];
  assert.deepEqual(c.constructTags, ['conflict_avoidance']);
  assert.equal('score' in c, false);
});

test('AC-43 no questionnaire score field exists on result', () => {
  const result = structureSelfReport(entry(), [claim()]);
  assert.equal('questionnaireResultId' in result, false);
  assert.equal('scaleScores' in result, false);
});

test('AC-44 no communication pattern mutation field exists on result', () => {
  const result = structureSelfReport(entry(), [claim()]);
  assert.equal('updatedPattern' in result, false);
  assert.equal('patternScore' in result, false);
});

test('AC-45 contradictory reports can coexist without adjudication', () => {
  const a = structureSelfReport(entry(), [claim({ statement: 'I avoid conflict.', stance: 'asserted' })]);
  const b = structureSelfReport(entry({ id: 'sr_entry_2', text: 'Ich vermeide Konflikte eigentlich nicht.' }), [claim({ statement: 'I do not avoid conflict.', stance: 'asserted' })]);
  assert.notEqual(a.id, b.id);
  assert.equal('resolvedContradiction' in a, false);
  assert.equal('resolvedContradiction' in b, false);
});
