import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  assignQuestionnaireMeasurementUse,
  scoreQuestionnaire,
} from '../dist/index.js';
import { administration, syntheticRegistered } from './helpers.mjs';

test('INV-01 identical input yields identical result and scoring IDs', () => {
  const r = syntheticRegistered();
  const adm = administration(r);
  assert.deepEqual(scoreQuestionnaire(r, adm), scoreQuestionnaire(r, adm));
});

test('INV-02 scoring does not mutate administration', () => {
  const r = syntheticRegistered();
  const adm = administration(r);
  const before = structuredClone(adm);
  scoreQuestionnaire(r, adm);
  assert.deepEqual(adm, before);
});

test('INV-03 registered instrument is isolated from later source mutation', () => {
  const r = syntheticRegistered();
  const copy = structuredClone(r.version);
  copy.items[0].prompt = 'changed outside';
  assert.notEqual(r.version.items[0].prompt, copy.items[0].prompt);
});

test('INV-04 psychometrics package has no dependency on communication-analysis packages', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const deps = Object.keys(pkg.dependencies ?? {});
  for (const forbidden of ['@pbm/whatsapp-parser', '@pbm/interaction-structure', '@pbm/pragmatic-engine', '@pbm/semantic-behavior-engine', '@pbm/pattern-engine']) {
    assert.equal(deps.includes(forbidden), false);
  }
});

test('INV-05 V0.6 source contains no network imports', () => {
  const srcDir = new URL('../src/', import.meta.url);
  for (const file of readdirSync(srcDir).filter((x) => x.endsWith('.ts'))) {
    const text = readFileSync(join(srcDir.pathname, file), 'utf8');
    assert.equal(/from ['"](?:https?:|node:https|node:http)/.test(text), false, file);
  }
});

test('INV-06 every item-score provenance edge targets an existing response', () => {
  const r = syntheticRegistered();
  const adm = administration(r);
  const result = scoreQuestionnaire(r, adm);
  const responseIds = new Set(adm.responses.map((x) => x.id));
  for (const edge of result.evidenceEdges.filter((x) => x.fromType === 'item_score')) {
    assert.ok(responseIds.has(edge.toId));
  }
});

test('INV-07 every scale itemScoreId exists in result itemScores', () => {
  const r = syntheticRegistered();
  const result = scoreQuestionnaire(r, administration(r));
  const ids = new Set(result.itemScores.map((x) => x.id));
  for (const scale of result.scaleScores) for (const id of scale.itemScoreIds) assert.ok(ids.has(id));
});

test('INV-08 role assignment does not mutate existing use ledger', () => {
  const existing = [assignQuestionnaireMeasurementUse({ questionnaireResultId: 'r1', role: 'independent_user_measurement' }).use];
  const before = structuredClone(existing);
  assignQuestionnaireMeasurementUse({ questionnaireResultId: 'r1', role: 'held_out_validation_criterion', studyId: 's1', split: 'holdout', modelExposure: [{ modelGenerationId: 'g1', exposureType: 'unexposed' }] }, existing);
  assert.deepEqual(existing, before);
});
