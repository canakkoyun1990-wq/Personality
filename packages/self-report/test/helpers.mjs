import { captureSelfReport } from '../dist/index.js';

export function entryInput(overrides = {}) {
  return {
    id: 'sr_entry_1',
    subjectId: 'subject_focal',
    text: 'Mit meiner Familie bin ich in Konflikten oft indirekter.',
    locale: 'de-DE',
    capturedAt: '2026-08-18T16:00:00+02:00',
    source: 'synthetic_test',
    sourceRef: null,
    elicitation: {
      mode: 'spontaneous_free_text',
      promptText: null,
      promptRef: null,
    },
    supersedesEntryId: null,
    ...overrides,
  };
}

export function entry(overrides = {}) {
  return captureSelfReport(entryInput(overrides)).entry;
}

export function claim(overrides = {}) {
  return {
    claimType: 'context_difference',
    targetType: 'self',
    statement: 'The user reports being more indirect in family conflicts.',
    stance: 'asserted',
    temporalScope: { kind: 'habitual_general', status: 'derived' },
    contextScope: {
      relationshipIds: [],
      relationshipTypes: ['family'],
      situationTags: ['conflict'],
      channelTags: [],
      scopeStatus: 'derived',
    },
    constructTags: ['directness'],
    anchorRefs: [],
    ...overrides,
  };
}
