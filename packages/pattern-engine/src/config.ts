import type { BehaviorPatternType, PatternEngineOptions, ResolvedPatternEngineConfig } from './types.js';

export const ALL_PATTERN_TYPES: BehaviorPatternType[] = [
  'responsivity',
  'reciprocity',
  'conversation_initiation_tendency',
  'repair_initiation_tendency',
  'conflict_avoidance',
  'reassurance_seeking_tendency',
  'self_disclosure_tendency',
  'directness_tendency',
  'boundary_setting_tendency',
  'withdrawal_tendency',
];

export function resolvePatternConfig(options: PatternEngineOptions = {}): ResolvedPatternEngineConfig {
  const enabled = options.enabledPatterns ?? ALL_PATTERN_TYPES;
  const unknown = enabled.filter((value) => !ALL_PATTERN_TYPES.includes(value));
  if (unknown.length > 0) throw new Error(`Unknown V0.5 pattern type: ${unknown.join(', ')}`);

  const config: ResolvedPatternEngineConfig = {
    enabledPatterns: [...new Set(enabled)],
    sufficiency: {
      minimumEligibleEvidence: options.sufficiency?.minimumEligibleEvidence ?? 5,
      adequateEligibleEvidence: options.sufficiency?.adequateEligibleEvidence ?? 10,
      minimumDyadsForFocalGeneral: options.sufficiency?.minimumDyadsForFocalGeneral ?? 2,
      adequateDyadsForFocalGeneral: options.sufficiency?.adequateDyadsForFocalGeneral ?? 3,
      minimumRelationshipsPerType: options.sufficiency?.minimumRelationshipsPerType ?? 2,
      minimumTemporalBins: options.sufficiency?.minimumTemporalBins ?? 2,
      minimumEligiblePerTemporalBin: options.sufficiency?.minimumEligiblePerTemporalBin ?? 2,
    },
    temporal: {
      binning: options.temporal?.binning ?? 'calendar_quarter',
      stabilityRangeThreshold: options.temporal?.stabilityRangeThreshold ?? 0.2,
      changeDeltaThreshold: options.temporal?.changeDeltaThreshold ?? 0.2,
    },
    aggregation: {
      includeAmbiguousEvidenceInDenominator: false,
      relationshipTypeAggregation: options.aggregation?.relationshipTypeAggregation ?? true,
      emitConversationPatterns: options.aggregation?.emitConversationPatterns ?? true,
      emitDyadPatterns: options.aggregation?.emitDyadPatterns ?? true,
      emitFocalGeneralPatterns: options.aggregation?.emitFocalGeneralPatterns ?? true,
      reciprocityDifferenceThreshold: options.aggregation?.reciprocityDifferenceThreshold ?? 0.2,
    },
  };

  const integers = [
    config.sufficiency.minimumEligibleEvidence,
    config.sufficiency.adequateEligibleEvidence,
    config.sufficiency.minimumDyadsForFocalGeneral,
    config.sufficiency.adequateDyadsForFocalGeneral,
    config.sufficiency.minimumRelationshipsPerType,
    config.sufficiency.minimumTemporalBins,
    config.sufficiency.minimumEligiblePerTemporalBin,
  ];
  if (integers.some((value) => !Number.isInteger(value) || value < 1)) throw new Error('V0.5 sufficiency counts must be positive integers.');
  if (config.sufficiency.adequateEligibleEvidence < config.sufficiency.minimumEligibleEvidence) {
    throw new Error('adequateEligibleEvidence must be >= minimumEligibleEvidence.');
  }
  if (config.sufficiency.adequateDyadsForFocalGeneral < config.sufficiency.minimumDyadsForFocalGeneral) {
    throw new Error('adequateDyadsForFocalGeneral must be >= minimumDyadsForFocalGeneral.');
  }
  const rates = [config.temporal.stabilityRangeThreshold, config.temporal.changeDeltaThreshold, config.aggregation.reciprocityDifferenceThreshold];
  if (rates.some((value) => value < 0 || value > 1)) throw new Error('V0.5 rate thresholds must be between 0 and 1.');
  return config;
}
