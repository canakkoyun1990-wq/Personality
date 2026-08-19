import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { integrateEvidenceChannels } from '../dist/index.js';
import {
  behaviorDefinition,
  claim,
  input,
  pattern,
  patternResult,
  plan,
  qInput,
  questionnaireDefinition,
  questionnaireInput,
  questionnaireResult,
  selfReportResult,
} from './helpers.mjs';

// INV-01
 test('INV-01 source inputs remain structurally unchanged', () => {
  const source = input();
  const before = structuredClone(source);
  integrateEvidenceChannels(source, plan());
  assert.deepEqual(source, before);
});

// INV-02
 test('INV-02 result exposes no trait or consensus score fields', () => {
  const result = integrateEvidenceChannels(input(), plan());
  const text = JSON.stringify(result);
  for (const forbidden of ['bigFive', 'traitScore', 'personalityScore', 'consensusScore', 'attachmentScore']) {
    assert.equal(text.includes(forbidden), false, forbidden);
  }
});

// INV-03
 test('INV-03 package source imports no V0.9 or trait model', () => {
  const dir = path.resolve('packages/integration-engine/src');
  const text = fs.readdirSync(dir).filter((name) => name.endsWith('.ts')).map((name) => fs.readFileSync(path.join(dir, name), 'utf8')).join('\n');
  const imports = text.split('\n').filter((line) => line.trimStart().startsWith('import ')).join('\n');
  assert.equal(/v0\.9|trait-model|personality-model/i.test(imports), false);
});

// INV-04
 test('INV-04 construct definition has no fuzzy or embedding mapping method', () => {
  const definition = behaviorDefinition();
  assert.equal(JSON.stringify(definition).includes('embedding'), false);
  assert.equal(JSON.stringify(definition).includes('fuzzy'), false);
});

// INV-05
 test('INV-05 self-report statement text does not change projection', () => {
  const a = integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([claim({ statement: 'A' })])] }), plan());
  const b = integrateEvidenceChannels(input({ selfReportResults: [selfReportResult([claim({ statement: 'Completely different raw wording' })])] }), plan());
  assert.equal(a.comparisons[0].relation, b.comparisons[0].relation);
  assert.equal(a.comparisons[0].leftDirection, b.comparisons[0].leftDirection);
  assert.equal(a.comparisons[0].rightDirection, b.comparisons[0].rightDirection);
});

// INV-06
 test('INV-06 pattern supportRate does not create a new threshold classification', () => {
  const a = integrateEvidenceChannels(input({ patternResults: [patternResult([pattern({ distribution: { supportRate: 0.99, eligibleCount: 12, supportingCount: 9, counterevidenceCount: 3, ambiguousCount: 0 } })])] }), plan());
  const b = integrateEvidenceChannels(input({ patternResults: [patternResult([pattern({ distribution: { supportRate: 0.51, eligibleCount: 12, supportingCount: 9, counterevidenceCount: 3, ambiguousCount: 0 } })])] }), plan());
  assert.equal(a.comparisons[0].leftDirection, 'positive');
  assert.equal(b.comparisons[0].leftDirection, 'positive');
});

// INV-07
 test('INV-07 questionnaire raw score without reference interpretation stays unknown', () => {
  const d = questionnaireDefinition();
  d.questionnaireBindings[0].interpretation = null;
  const q = questionnaireResult({ scaleScores: [{ scaleId: 'extraversion', status: 'scored', score: 50 }], referenceComparisons: [] });
  const result = integrateEvidenceChannels(qInput({ questionnaireInputs: [questionnaireInput(q)] }), plan([d]));
  assert.equal(result.comparisons[0].leftDirection, 'unknown');
  assert.equal(result.comparisons[0].relation, 'not_comparable');
});

// INV-08
 test('INV-08 no communication-questionnaire comparison can be emitted', () => {
  const result = integrateEvidenceChannels(qInput(), plan([questionnaireDefinition()]));
  assert.ok(result.comparisons.every((x) => x.pair !== 'communication_questionnaire'));
});

// INV-09
 test('INV-09 comparison communication/self-report source ids exist in input', () => {
  const source = input();
  const result = integrateEvidenceChannels(source, plan());
  const patternIds = new Set(source.patternResults.flatMap((x) => x.patterns.map((p) => p.id)));
  const claimIds = new Set(source.selfReportResults.flatMap((x) => x.claims.map((c) => c.id)));
  for (const ref of [...result.comparisons[0].left, ...result.comparisons[0].right]) {
    if (ref.channel === 'communication') assert.ok(patternIds.has(ref.objectId));
    if (ref.channel === 'self_report') assert.ok(claimIds.has(ref.objectId));
  }
});

// INV-10
 test('INV-10 plan change changes run and comparison ids', () => {
  const a = integrateEvidenceChannels(input(), plan());
  const b = integrateEvidenceChannels(input(), plan([behaviorDefinition({ sourceRef: 'new mapping source' })]));
  assert.notEqual(a.run.id, b.run.id);
  assert.notEqual(a.comparisons[0].id, b.comparisons[0].id);
});
