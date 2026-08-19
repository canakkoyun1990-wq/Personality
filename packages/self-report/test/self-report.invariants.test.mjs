import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { captureSelfReport, structureSelfReport } from '../dist/index.js';
import { claim, entry, entryInput } from './helpers.mjs';

test('INV-01 identical input yields identical capture and derived IDs', () => {
  const e1 = captureSelfReport(entryInput()).entry;
  const e2 = captureSelfReport(entryInput()).entry;
  assert.deepEqual(e1, e2);
  assert.deepEqual(structureSelfReport(e1, [claim()]), structureSelfReport(e2, [claim()]));
});

test('INV-02 capture does not mutate input', () => {
  const input = entryInput();
  const before = structuredClone(input);
  captureSelfReport(input);
  assert.deepEqual(input, before);
});

test('INV-03 structuring does not mutate entry or claim inputs', () => {
  const e = entry();
  const claims = [claim()];
  const beforeE = structuredClone(e);
  const beforeC = structuredClone(claims);
  structureSelfReport(e, claims);
  assert.deepEqual(e, beforeE);
  assert.deepEqual(claims, beforeC);
});

test('INV-04 self-report package has no dependency on communication or psychometrics packages', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const deps = Object.keys(pkg.dependencies ?? {});
  for (const forbidden of ['@pbm/whatsapp-parser', '@pbm/interaction-structure', '@pbm/pragmatic-engine', '@pbm/semantic-behavior-engine', '@pbm/pattern-engine', '@pbm/psychometrics']) {
    assert.equal(deps.includes(forbidden), false, forbidden);
  }
});

test('INV-05 V0.7 source contains no network imports', () => {
  const srcDir = new URL('../src/', import.meta.url);
  for (const file of readdirSync(srcDir).filter((x) => x.endsWith('.ts'))) {
    const text = readFileSync(join(srcDir.pathname, file), 'utf8');
    assert.equal(/from ['"](?:https?:|node:https|node:http)/.test(text), false, file);
  }
});

test('INV-06 raw text is present in result and never replaced by structured claim text', () => {
  const e = entry({ text: 'Original wording bleibt exakt.' });
  const result = structureSelfReport(e, [claim({ statement: 'Derived structured wording.' })]);
  assert.equal(result.entry.text, 'Original wording bleibt exakt.');
  assert.equal(result.claims[0].statement, 'Derived structured wording.');
});

test('INV-07 every claim has a derived_from edge to the raw entry', () => {
  const result = structureSelfReport(entry(), [claim(), claim({ statement: 'second' })]);
  for (const c of result.claims) assert.ok(result.evidenceEdges.some((e) => e.fromId === c.id && e.relation === 'derived_from' && e.toId === result.entry.id));
});

test('INV-08 explicit anchor IDs are preserved but no external object payload is stored', () => {
  const result = structureSelfReport(entry(), [claim({ anchorRefs: [{ channel: 'communication', objectType: 'behavior_pattern', objectId: 'pattern_123' }] })]);
  assert.equal(result.claims[0].anchorRefs[0].objectId, 'pattern_123');
  assert.equal('pattern' in result, false);
});

test('INV-09 superseding self-report never mutates prior entry', () => {
  const first = entry();
  const before = structuredClone(first);
  entry({ id: 'second', supersedesEntryId: first.id, text: 'revision' });
  assert.deepEqual(first, before);
});

test('INV-10 V0.7 produces no agreement/discrepancy classification', () => {
  const result = structureSelfReport(entry(), [claim()]);
  for (const key of ['agreement', 'discrepancy', 'partialAgreement', 'integrationStatus']) assert.equal(key in result, false);
});
