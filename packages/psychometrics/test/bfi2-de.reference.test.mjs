import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BFI_2_DE_DOMAIN_KEYS,
  BFI_2_DE_FACET_KEYS,
  BFI_2_DE_GESIS_RESEARCH_REFERENCE,
  BFI_2_INSTRUMENT,
  isInstrumentUseAllowed,
  registerInstrumentVersion,
  scoreQuestionnaire,
  stableId,
} from '../dist/index.js';

function registered() {
  return registerInstrumentVersion(BFI_2_INSTRUMENT, BFI_2_DE_GESIS_RESEARCH_REFERENCE);
}

function administration(r, value = 1) {
  return {
    id: 'bfi2-de-adm', subjectId: 'subject-1', instrumentId: r.instrument.id,
    instrumentVersionId: r.version.id, definitionHash: r.definitionHash,
    responses: r.version.items.map((item) => ({
      id: stableId('qresp', 'bfi2-de-test:v1', { itemId: item.id, value }),
      itemId: item.id, value,
    })),
    qualityAssessments: [], status: 'submitted', startedAt: null, submittedAt: '2026-08-18T17:00:00+02:00',
    supersedesAdministrationId: null, provenance: { source: 'synthetic_test', importRef: null },
  };
}

const scale = (result, id) => result.scaleScores.find((x) => x.scaleId === id);

test('BFI2-DE-01 registers a 60-item German BFI-2 reference', () => {
  const r = registered();
  assert.equal(r.version.locale, 'de-DE');
  assert.equal(r.version.items.length, 60);
});

test('BFI2-DE-02 exposes five domains and fifteen facets', () => {
  const r = registered();
  assert.equal(r.version.scales.filter((x) => x.kind === 'domain').length, 5);
  assert.equal(r.version.scales.filter((x) => x.kind === 'facet').length, 15);
});

test('BFI2-DE-03 item wording is not redistributed by the scoring reference', () => {
  const r = registered();
  assert.ok(r.version.items.every((x) => x.prompt === null && x.promptRef));
});

test('BFI2-DE-04 domain scales each use twelve items', () => {
  const r = registered();
  assert.ok(r.version.scales.filter((x) => x.kind === 'domain').every((x) => x.itemRules.length === 12));
});

test('BFI2-DE-05 facet scales each use four items', () => {
  const r = registered();
  assert.ok(r.version.scales.filter((x) => x.kind === 'facet').every((x) => x.itemRules.length === 4));
});

test('BFI2-DE-06 exact extraversion key is retained', () => {
  assert.deepEqual(BFI_2_DE_DOMAIN_KEYS.extraversion, [
    [1,'identity'],[6,'identity'],[11,'reverse'],[16,'reverse'],[21,'identity'],[26,'reverse'],
    [31,'reverse'],[36,'reverse'],[41,'identity'],[46,'identity'],[51,'reverse'],[56,'identity'],
  ]);
});

test('BFI2-DE-07 exact openness key is retained', () => {
  assert.deepEqual(BFI_2_DE_DOMAIN_KEYS.open_mindedness, [
    [5,'reverse'],[10,'identity'],[15,'identity'],[20,'identity'],[25,'reverse'],[30,'reverse'],
    [35,'identity'],[40,'identity'],[45,'reverse'],[50,'reverse'],[55,'reverse'],[60,'identity'],
  ]);
});

test('BFI2-DE-08 sociability facet key is retained', () => {
  assert.deepEqual(BFI_2_DE_FACET_KEYS.sociability, [[1,'identity'],[16,'reverse'],[31,'reverse'],[46,'identity']]);
});

test('BFI2-DE-09 negative emotionality key is retained', () => {
  assert.deepEqual(BFI_2_DE_DOMAIN_KEYS.negative_emotionality, [
    [4,'reverse'],[9,'reverse'],[14,'identity'],[19,'identity'],[24,'reverse'],[29,'reverse'],
    [34,'identity'],[39,'identity'],[44,'reverse'],[49,'reverse'],[54,'identity'],[59,'identity'],
  ]);
});

test('BFI2-DE-10 reverse coding executes on the 1-5 scale', () => {
  const r = registered();
  const result = scoreQuestionnaire(r, administration(r, 1));
  const reversed = result.itemScores.find((x) => x.itemId === 'bfi-2-de-item-3' && x.scaleId === 'conscientiousness');
  assert.equal(reversed.scoredValue, 5);
});

test('BFI2-DE-11 scale output stays on the 1-5 metric via mean aggregation', () => {
  const r = registered();
  const result = scoreQuestionnaire(r, administration(r, 3));
  assert.equal(scale(result, 'extraversion').score, 3);
  assert.equal(scale(result, 'sociability').score, 3);
});

test('BFI2-DE-12 conservative reference requires complete scale data', () => {
  const r = registered();
  const adm = administration(r, 3);
  adm.responses = adm.responses.filter((x) => x.itemId !== 'bfi-2-de-item-1');
  const result = scoreQuestionnaire(r, adm);
  assert.equal(scale(result, 'extraversion').status, 'insufficient_responses');
  assert.equal(scale(result, 'sociability').status, 'insufficient_responses');
});

test('BFI2-DE-13 research use is explicitly allowed', () => {
  const r = registered();
  assert.equal(isInstrumentUseAllowed(r.version, 'research'), true);
});

test('BFI2-DE-14 commercial and redistribution use are not authorized', () => {
  const r = registered();
  assert.equal(isInstrumentUseAllowed(r.version, 'commercial'), false);
  assert.equal(isInstrumentUseAllowed(r.version, 'redistribution'), false);
});

test('BFI2-DE-15 definition hash is deterministic', () => {
  assert.equal(registered().definitionHash, registered().definitionHash);
});
