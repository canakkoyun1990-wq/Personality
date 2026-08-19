import {
  registerInstrumentVersion,
  stableId,
} from '../dist/index.js';

export function syntheticRegistered(overrides = {}) {
  const instrument = {
    id: 'synthetic-q',
    name: 'Synthetic Questionnaire',
    abbreviation: 'SQ',
    constructFamily: 'other',
    description: 'Synthetic test instrument.',
    canonicalCitation: null,
    publisherOrMaintainer: 'PBM tests',
    ...(overrides.instrument ?? {}),
  };
  const version = {
    id: 'synthetic-q-v1',
    instrumentId: instrument.id,
    versionLabel: '1',
    locale: 'en',
    status: 'reference',
    administrationInstructions: 'Answer all items.',
    administrationInstructionsRef: null,
    responseScales: [
      {
        id: 'likert-1-5',
        label: 'Likert',
        ordered: true,
        options: [1, 2, 3, 4, 5].map((value) => ({ value, label: String(value), score: value })),
      },
    ],
    items: [1, 2, 3, 4].map((n) => ({
      id: `i${n}`,
      order: n,
      responseScaleId: 'likert-1-5',
      required: true,
      prompt: `Synthetic item ${n}`,
      promptRef: null,
      constructTags: [],
    })),
    scales: [
      {
        id: 'domain_x',
        label: 'Domain X',
        kind: 'domain',
        parentScaleId: null,
        itemRules: [
          { itemId: 'i1', transform: 'identity', weight: 2 },
          { itemId: 'i2', transform: 'reverse' },
        ],
        aggregation: 'sum',
        missing: { strategy: 'require_complete' },
        scoreDirection: 'higher_more',
      },
      {
        id: 'facet_y',
        label: 'Facet Y',
        kind: 'facet',
        parentScaleId: 'domain_x',
        itemRules: [
          { itemId: 'i3', transform: 'identity' },
          { itemId: 'i4', transform: 'identity' },
        ],
        aggregation: 'mean',
        missing: { strategy: 'minimum_answered_mean', minimumAnswered: 1 },
        scoreDirection: 'higher_more',
      },
    ],
    license: {
      name: 'synthetic',
      status: 'public_domain',
      allowedUses: ['personal', 'research', 'commercial', 'redistribution'],
      copyrightHolder: null,
      sourceRef: 'synthetic',
      notes: [],
    },
    sourceRefs: ['synthetic'],
    ...(overrides.version ?? {}),
  };
  return registerInstrumentVersion(instrument, version);
}

export function administration(registered, values = { i1: 4, i2: 2, i3: 5, i4: 3 }, overrides = {}) {
  const id = overrides.id ?? 'adm-1';
  const responses = Object.entries(values).map(([itemId, value]) => ({
    id: stableId('qresp', 'test-response:v1', { id, itemId, value }),
    itemId,
    value,
  }));
  return {
    id,
    subjectId: 'subject-1',
    instrumentId: registered.instrument.id,
    instrumentVersionId: registered.version.id,
    definitionHash: registered.definitionHash,
    responses,
    qualityAssessments: [],
    status: 'submitted',
    startedAt: '2026-08-18T10:00:00+02:00',
    submittedAt: '2026-08-18T10:05:00+02:00',
    supersedesAdministrationId: null,
    provenance: { source: 'synthetic_test', importRef: null },
    ...overrides,
  };
}

export function scale(result, id) {
  const found = result.scaleScores.find((x) => x.scaleId === id);
  if (!found) throw new Error(`Scale ${id} not found`);
  return found;
}
