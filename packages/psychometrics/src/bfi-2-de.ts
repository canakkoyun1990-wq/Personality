import type {
  QuestionnaireInstrument,
  QuestionnaireInstrumentVersion,
  QuestionnaireItemScoringRule,
  QuestionnaireScaleDefinition,
} from './types.js';

/**
 * Research-scoring reference for the German full BFI-2.
 *
 * Item wording is intentionally not bundled. The German adaptation is licensed for
 * non-commercial research use in its documented form; an administrable content
 * bundle must therefore be sourced and licensed separately.
 */
export const BFI_2_INSTRUMENT: QuestionnaireInstrument = {
  id: 'bfi-2',
  name: 'Big Five Inventory 2',
  abbreviation: 'BFI-2',
  constructFamily: 'big_five',
  description: 'Hierarchical 60-item Big Five inventory with five domains and 15 facets.',
  canonicalCitation:
    'Soto, C. J., & John, O. P. (2017). The next Big Five Inventory (BFI-2): Developing and assessing a hierarchical model with 15 facets.',
  publisherOrMaintainer: 'Oliver P. John & Christopher J. Soto',
};

type Transform = QuestionnaireItemScoringRule['transform'];
type KeyedItem = readonly [number, Transform];

const key = (...entries: Array<number | `${number}R`>): KeyedItem[] =>
  entries.map((entry) => {
    if (typeof entry === 'number') return [entry, 'identity'] as const;
    return [Number.parseInt(entry.slice(0, -1), 10), 'reverse'] as const;
  });

const DOMAIN_KEYS = {
  extraversion: key(1, 6, '11R', '16R', 21, '26R', '31R', '36R', 41, 46, '51R', 56),
  agreeableness: key(2, 7, '12R', '17R', '22R', 27, 32, '37R', '42R', '47R', 52, 57),
  conscientiousness: key('3R', '8R', 13, 18, '23R', '28R', 33, 38, 43, '48R', 53, '58R'),
  negative_emotionality: key('4R', '9R', 14, 19, '24R', '29R', 34, 39, '44R', '49R', 54, 59),
  open_mindedness: key('5R', 10, 15, 20, '25R', '30R', 35, 40, '45R', '50R', '55R', 60),
} as const;

const FACET_KEYS = {
  sociability: key(1, '16R', '31R', 46),
  assertiveness: key(6, 21, '36R', '51R'),
  energy_level: key('11R', '26R', 41, 56),
  compassion: key(2, '17R', 32, '47R'),
  respectfulness: key(7, '22R', '37R', 52),
  trust: key('12R', 27, '42R', 57),
  organization: key('3R', 18, 33, '48R'),
  productiveness: key('8R', '23R', 38, 53),
  responsibility: key(13, '28R', 43, '58R'),
  anxiety: key('4R', 19, 34, '49R'),
  depression: key('9R', '24R', 39, 54),
  emotional_volatility: key(14, '29R', '44R', 59),
  aesthetic_sensitivity: key('5R', 20, 35, '50R'),
  intellectual_curiosity: key(10, '25R', 40, '55R'),
  creative_imagination: key(15, '30R', '45R', 60),
} as const;

const DOMAIN_LABELS: Record<keyof typeof DOMAIN_KEYS, string> = {
  extraversion: 'Extraversion',
  agreeableness: 'Verträglichkeit',
  conscientiousness: 'Gewissenhaftigkeit',
  negative_emotionality: 'Negative Emotionalität',
  open_mindedness: 'Offenheit',
};

const FACET_META: Record<keyof typeof FACET_KEYS, { label: string; parent: keyof typeof DOMAIN_KEYS }> = {
  sociability: { label: 'Geselligkeit', parent: 'extraversion' },
  assertiveness: { label: 'Durchsetzungsfähigkeit', parent: 'extraversion' },
  energy_level: { label: 'Aktivität', parent: 'extraversion' },
  compassion: { label: 'Mitgefühl', parent: 'agreeableness' },
  respectfulness: { label: 'Höflichkeit', parent: 'agreeableness' },
  trust: { label: 'Vertrauen', parent: 'agreeableness' },
  organization: { label: 'Ordnungsliebe', parent: 'conscientiousness' },
  productiveness: { label: 'Fleiß', parent: 'conscientiousness' },
  responsibility: { label: 'Verlässlichkeit', parent: 'conscientiousness' },
  anxiety: { label: 'Ängstlichkeit', parent: 'negative_emotionality' },
  depression: { label: 'Niedergeschlagenheit', parent: 'negative_emotionality' },
  emotional_volatility: { label: 'Unbeständigkeit der Gefühle', parent: 'negative_emotionality' },
  aesthetic_sensitivity: { label: 'Ästhetisches Empfinden', parent: 'open_mindedness' },
  intellectual_curiosity: { label: 'Intellektuelle Neugierde', parent: 'open_mindedness' },
  creative_imagination: { label: 'Kreativer Einfallsreichtum', parent: 'open_mindedness' },
};

function itemId(item: number): string {
  return `bfi-2-de-item-${item}`;
}

function rules(entries: readonly KeyedItem[]): QuestionnaireItemScoringRule[] {
  return entries.map(([item, transform]) => ({ itemId: itemId(item), transform }));
}

const domainScales: QuestionnaireScaleDefinition[] = Object.entries(DOMAIN_KEYS).map(([id, entries]) => ({
  id,
  label: DOMAIN_LABELS[id as keyof typeof DOMAIN_KEYS],
  kind: 'domain',
  parentScaleId: null,
  itemRules: rules(entries),
  // Published descriptive scale values are on the original 1-5 response metric.
  aggregation: 'mean',
  // The ZIS documentation does not define a missing-data scoring rule; the research
  // reference therefore conservatively requires all keyed items for a scale.
  missing: { strategy: 'require_complete' },
  scoreDirection: 'higher_more',
}));

const facetScales: QuestionnaireScaleDefinition[] = Object.entries(FACET_KEYS).map(([id, entries]) => {
  const meta = FACET_META[id as keyof typeof FACET_KEYS];
  return {
    id,
    label: meta.label,
    kind: 'facet',
    parentScaleId: meta.parent,
    itemRules: rules(entries),
    aggregation: 'mean',
    missing: { strategy: 'require_complete' },
    scoreDirection: 'higher_more',
  };
});

const itemTags = new Map<number, string[]>();
for (const [domain, entries] of Object.entries(DOMAIN_KEYS)) {
  for (const [item] of entries) itemTags.set(item, [`big_five.domain.${domain}`]);
}
for (const [facet, entries] of Object.entries(FACET_KEYS)) {
  for (const [item] of entries) itemTags.set(item, [...(itemTags.get(item) ?? []), `big_five.facet.${facet}`]);
}

export const BFI_2_DE_GESIS_RESEARCH_REFERENCE: QuestionnaireInstrumentVersion = {
  id: 'bfi-2-de-gesis-zis247-research-v1',
  instrumentId: BFI_2_INSTRUMENT.id,
  versionLabel: 'German full BFI-2 research scoring reference (GESIS ZIS 247)',
  locale: 'de-DE',
  status: 'reference',
  administrationInstructions: null,
  administrationInstructionsRef: 'GESIS ZIS DOI 10.6102/zis247, Instrument section',
  responseScales: [
    {
      id: 'bfi-2-de-agreement-1-5',
      label: 'Zustimmung 1-5',
      ordered: true,
      options: [
        { value: 1, label: 'stimme überhaupt nicht zu', score: 1 },
        { value: 2, label: 'stimme eher nicht zu', score: 2 },
        { value: 3, label: 'teils, teils', score: 3 },
        { value: 4, label: 'stimme eher zu', score: 4 },
        { value: 5, label: 'stimme voll und ganz zu', score: 5 },
      ],
    },
  ],
  items: Array.from({ length: 60 }, (_, index) => {
    const n = index + 1;
    return {
      id: itemId(n),
      order: n,
      responseScaleId: 'bfi-2-de-agreement-1-5',
      required: true,
      prompt: null,
      promptRef: `GESIS ZIS DOI 10.6102/zis247, Table 1, item ${n}`,
      constructTags: itemTags.get(n) ?? [],
    };
  }),
  scales: [...domainScales, ...facetScales],
  license: {
    name: 'GESIS ZIS Standard License / BFI-2 German documented research use',
    status: 'licensed',
    allowedUses: ['research'],
    copyrightHolder: 'BFI-2 authors / German adaptation authors',
    sourceRef: 'GESIS ZIS DOI 10.6102/zis247, Nutzungsbedingungen',
    notes: [
      'Free use is documented for non-commercial research in the documented form.',
      'Other purposes or use in another form require author permission.',
      'Item wording is intentionally not redistributed in this executable scoring reference.',
      'Commercial product use and redistribution are not authorized by this record.',
    ],
  },
  sourceRefs: [
    'GESIS ZIS DOI 10.6102/zis247',
    'Danner et al. (2019), Diagnostica 65(3), 121-132, DOI 10.1026/0012-1924/a000218',
    'Soto & John (2017), Journal of Personality and Social Psychology, BFI-2',
  ],
};

export const BFI_2_DE_DOMAIN_KEYS = DOMAIN_KEYS;
export const BFI_2_DE_FACET_KEYS = FACET_KEYS;
