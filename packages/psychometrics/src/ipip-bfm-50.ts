import type {
  QuestionnaireInstrument,
  QuestionnaireInstrumentVersion,
  QuestionnaireItemScoringRule,
} from './types.js';

export const IPIP_BFM_50_INSTRUMENT: QuestionnaireInstrument = {
  id: 'ipip-bfm-50',
  name: 'IPIP 50-item Big-Five Factor Markers',
  abbreviation: 'IPIP-BFM-50',
  constructFamily: 'big_five',
  description: 'Public-domain IPIP representation of Goldberg Big-Five factor markers.',
  canonicalCitation: 'Goldberg, L. R. (1992). The development of markers for the Big-Five factor structure.',
  publisherOrMaintainer: 'International Personality Item Pool',
};

const directions: Array<'identity' | 'reverse'> = [
  'identity','reverse','identity','reverse','identity',
  'reverse','identity','reverse','identity','reverse',
  'identity','reverse','identity','reverse','identity',
  'reverse','identity','reverse','identity','reverse',
  'identity','reverse','identity','reverse','identity',
  'reverse','identity','reverse','reverse','reverse',
  'identity','reverse','identity','reverse','identity',
  'reverse','identity','reverse','reverse','identity',
  'identity','identity','identity','reverse','identity',
  'reverse','identity','identity','reverse','identity',
];

const factorIds = [
  'extraversion',
  'agreeableness',
  'conscientiousness',
  'emotional_stability',
  'intellect_imagination',
] as const;

function rulesForFactor(index: number): QuestionnaireItemScoringRule[] {
  const rules: QuestionnaireItemScoringRule[] = [];
  for (let item = index + 1; item <= 50; item += 5) {
    rules.push({ itemId: `ipip-bfm-50-item-${item}`, transform: directions[item - 1] ?? 'identity' });
  }
  return rules;
}

export const IPIP_BFM_50_EN_REFERENCE: QuestionnaireInstrumentVersion = {
  id: 'ipip-bfm-50-en-reference-v1',
  instrumentId: IPIP_BFM_50_INSTRUMENT.id,
  versionLabel: 'official 50-item sample scoring reference',
  locale: 'en',
  status: 'reference',
  administrationInstructions: null,
  administrationInstructionsRef: 'IPIP official 50-item sample questionnaire',
  responseScales: [
    {
      id: 'ipip-accuracy-1-5',
      label: 'Accuracy 1-5',
      ordered: true,
      options: [
        { value: 1, label: 'Very Inaccurate', score: 1 },
        { value: 2, label: 'Moderately Inaccurate', score: 2 },
        { value: 3, label: 'Neither', score: 3 },
        { value: 4, label: 'Moderately Accurate', score: 4 },
        { value: 5, label: 'Very Accurate', score: 5 },
      ],
    },
  ],
  items: Array.from({ length: 50 }, (_, index) => ({
    id: `ipip-bfm-50-item-${index + 1}`,
    order: index + 1,
    responseScaleId: 'ipip-accuracy-1-5',
    required: true,
    prompt: null,
    promptRef: `IPIP official BFM-50 item ${index + 1}`,
    constructTags: [factorIds[index % 5] ?? 'unknown'],
  })),
  scales: factorIds.map((id, index) => ({
    id,
    label:
      id === 'emotional_stability'
        ? 'Emotional Stability'
        : id === 'intellect_imagination'
          ? 'Intellect / Imagination'
          : id[0]?.toUpperCase() + id.slice(1),
    kind: 'domain' as const,
    parentScaleId: null,
    itemRules: rulesForFactor(index),
    aggregation: 'sum' as const,
    missing: { strategy: 'require_complete' as const },
    scoreDirection: 'higher_more' as const,
  })),
  license: {
    name: 'IPIP public domain',
    status: 'public_domain',
    allowedUses: ['personal', 'research', 'commercial', 'redistribution'],
    copyrightHolder: null,
    sourceRef: 'IPIP official permission page',
    notes: [
      'The scoring reference is bundled without item wording; presentation text should be supplied from a verified content source or localization bundle.',
      'No canned population norms are bundled.',
    ],
  },
  sourceRefs: [
    'IPIP official permission page',
    'IPIP official 50-item sample questionnaire',
    'IPIP official scoring instructions',
    'Goldberg 1992 Big-Five factor markers',
  ],
};
