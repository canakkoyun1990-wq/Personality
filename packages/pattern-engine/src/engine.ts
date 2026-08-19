import { resolvePatternConfig } from './config.js';
import { deterministicId, sha256, stableJson } from './hash.js';
import type {
  AlternativePatternHypothesis,
  BehaviorPattern,
  BehaviorPatternType,
  DirectionalPatternSummary,
  PatternDatasetInput,
  PatternDenominatorType,
  PatternDistribution,
  PatternEngineInput,
  PatternEngineOptions,
  PatternEngineResult,
  PatternEvidenceBalance,
  PatternEvidenceEdge,
  PatternEvidenceItem,
  PatternEvidenceRole,
  PatternEvidenceScopeSummary,
  PatternEvidenceSufficiency,
  PatternIssue,
  PatternScopeLevel,
  PatternStratum,
  PatternTemporalBin,
  PatternTemporalProfile,
  PatternUncertainty,
  PatternUncertaintyReason,
  RelationshipAggregationContext,
  RelationshipType,
  ResolvedPatternEngineConfig,
  UpstreamBehaviorObservation,
  UpstreamBehaviorOpportunity,
  UpstreamEvidenceScope,
  UpstreamSemanticEvent,
} from './types.js';

export const PATTERN_SCHEMA_VERSION = '0.5.0';
export const PATTERN_PRODUCER = { name: 'pattern-engine', version: '0.5.0' } as const;

interface InternalSample {
  patternType: BehaviorPatternType;
  sourceRef: string;
  sourceType: PatternEvidenceItem['sourceType'];
  role: PatternEvidenceRole;
  rationaleCode: string;
  conversationId: string;
  actorSubjectId: string | null;
  counterpartSubjectId: string | null;
  time: string | null;
  evidenceScopeId: string | null;
  eventFamilies: string[];
  relationshipId: string | null;
  relationshipType: RelationshipType | null;
  directionKey: string | null;
  presentOpportunity: boolean;
}

interface DatasetContext {
  dataset: PatternDatasetInput;
  eventMap: Map<string, UpstreamSemanticEvent>;
  observationMap: Map<string, UpstreamBehaviorObservation>;
  modifierMap: Map<string, { id: string; modifier: string; value: string }>;
}

const SUPPORT = 'supporting' as const;
const COUNTER = 'counterevidence' as const;
const AMBIGUOUS = 'ambiguous' as const;
const EXCLUDED = 'excluded' as const;

const REPAIR_INITIATION = new Set(['repair_initiated', 'repair_attempted', 'initiated_repair', 'attempted_repair']);
const REPAIR_RESPONSE_ONLY = new Set(['repair_accepted', 'repair_rejected', 'accepted_repair', 'rejected_repair']);
const CONFLICT_DEFERRED = new Set(['conflict_response_deferred', 'deferred_confrontation']);
const CONFLICT_DIRECT = new Set([
  'direct_confrontation',
  'disagreement_expressed',
  'disagreement_intensified',
  'expressed_disagreement',
  'intensified_disagreement',
]);
const CONFLICT_SOFTENED = new Set(['disagreement_softened', 'softened_disagreement']);
const REASSURANCE_REQUEST = new Set(['reassurance_requested', 'requested_support', 'support_requested']);
const DISCLOSURE = new Set(['self_disclosure_made', 'self_disclosed_personal_content']);
const BOUNDARY_SET = new Set(['boundary_set', 'set_boundary']);
const BOUNDARY_CONTEXTUAL = new Set(['boundary_softened', 'boundary_negotiated', 'accepted_boundary', 'challenged_boundary']);

function uniq<T>(values: Iterable<T>): T[] {
  return [...new Set(values)];
}

function sortedUniq(values: Iterable<string>): string[] {
  return uniq(values).sort();
}

function ratio(numerator: number, denominator: number): number | null {
  return denominator > 0 ? numerator / denominator : null;
}

function selectedFamilies(event: UpstreamSemanticEvent | undefined): string[] {
  if (!event) return [];
  return sortedUniq(event.familyCandidates.filter((candidate) => candidate.selectionStatus === 'selected').map((candidate) => candidate.family));
}

function eventTime(event: UpstreamSemanticEvent | undefined): string | null {
  return event?.timeRange.from ?? event?.timeRange.to ?? null;
}

function opportunityIsPresent(opportunity: UpstreamBehaviorOpportunity): boolean {
  return opportunity.status === 'present';
}

function opportunityIsUncertain(opportunity: UpstreamBehaviorOpportunity): boolean {
  return opportunity.status === 'uncertain';
}

function opportunityIsAbsent(opportunity: UpstreamBehaviorOpportunity): boolean {
  return opportunity.status === 'absent';
}

function outcomeObserved(outcome: string): boolean {
  return outcome === 'behavior_observed' || outcome === 'alternative_behavior_observed';
}

function outcomeNoBehavior(outcome: string): boolean {
  return outcome === 'no_behavior_observed' || outcome === 'no_observed_behavior';
}

function behaviorTypes(opportunity: UpstreamBehaviorOpportunity, observationMap: Map<string, UpstreamBehaviorObservation>): string[] {
  return sortedUniq(
    opportunity.observedBehaviorIds
      .map((id) => observationMap.get(id)?.behaviorType)
      .filter((value): value is string => Boolean(value)),
  );
}

function hasAny(values: string[], candidates: Set<string>): boolean {
  return values.some((value) => candidates.has(value));
}

function timeBinKey(time: string | null, config: ResolvedPatternEngineConfig): string | null {
  if (!time || !/^\d{4}-\d{2}/.test(time)) return null;
  const year = Number(time.slice(0, 4));
  const month = Number(time.slice(5, 7));
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return null;
  if (config.temporal.binning === 'calendar_year') return String(year);
  if (config.temporal.binning === 'calendar_month') return `${year}-${String(month).padStart(2, '0')}`;
  return `${year}-Q${Math.floor((month - 1) / 3) + 1}`;
}

function sampleToEvidenceItem(sample: InternalSample): PatternEvidenceItem {
  const id = deterministicId(
    'pevi',
    sample.patternType,
    sample.sourceType,
    sample.sourceRef,
    sample.role,
    sample.rationaleCode,
    sample.conversationId,
    sample.actorSubjectId ?? '',
    sample.counterpartSubjectId ?? '',
  );
  return {
    id,
    patternType: sample.patternType,
    sourceRef: sample.sourceRef,
    sourceType: sample.sourceType,
    role: sample.role,
    rationaleCode: sample.rationaleCode,
    conversationId: sample.conversationId,
    actorSubjectId: sample.actorSubjectId,
    counterpartSubjectId: sample.counterpartSubjectId,
    time: sample.time,
    evidenceScopeId: sample.evidenceScopeId,
    eventFamilies: sample.eventFamilies,
    relationshipId: sample.relationshipId,
    relationshipType: sample.relationshipType,
    directionKey: sample.directionKey,
  };
}

function stratum(key: string, samples: InternalSample[]): PatternStratum {
  const supportingCount = samples.filter((sample) => sample.role === SUPPORT).length;
  const counterevidenceCount = samples.filter((sample) => sample.role === COUNTER).length;
  const ambiguousCount = samples.filter((sample) => sample.role === AMBIGUOUS).length;
  const eligibleCount = supportingCount + counterevidenceCount;
  return { key, eligibleCount, supportingCount, counterevidenceCount, ambiguousCount, supportRate: ratio(supportingCount, eligibleCount) };
}

function strata(samples: InternalSample[], keyer: (sample: InternalSample) => string | null): PatternStratum[] {
  const groups = new Map<string, InternalSample[]>();
  for (const sample of samples) {
    const key = keyer(sample);
    if (!key) continue;
    const group = groups.get(key) ?? [];
    group.push(sample);
    groups.set(key, group);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, group]) => stratum(key, group));
}

function temporalBins(samples: InternalSample[], config: ResolvedPatternEngineConfig): PatternTemporalBin[] {
  const groups = new Map<string, InternalSample[]>();
  for (const sample of samples) {
    const key = timeBinKey(sample.time, config);
    if (!key) continue;
    const group = groups.get(key) ?? [];
    group.push(sample);
    groups.set(key, group);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, group]) => {
      const base = stratum(key, group);
      const times = group.map((sample) => sample.time).filter((value): value is string => Boolean(value)).sort();
      return { ...base, from: times[0] ?? null, to: times.at(-1) ?? null };
    });
}

function directionalSummaries(samples: InternalSample[]): DirectionalPatternSummary[] {
  return strata(samples, (sample) => sample.directionKey).map((value) => ({
    directionKey: value.key,
    eligibleCount: value.eligibleCount,
    supportingCount: value.supportingCount,
    counterevidenceCount: value.counterevidenceCount,
    ambiguousCount: value.ambiguousCount,
    supportRate: value.supportRate,
  }));
}

function distribution(patternType: BehaviorPatternType, samples: InternalSample[], denominatorType: PatternDenominatorType, config: ResolvedPatternEngineConfig): PatternDistribution {
  const supportingCount = samples.filter((sample) => sample.role === SUPPORT).length;
  const counterevidenceCount = samples.filter((sample) => sample.role === COUNTER).length;
  const ambiguousCount = samples.filter((sample) => sample.role === AMBIGUOUS).length;
  const excludedCount = samples.filter((sample) => sample.role === EXCLUDED).length;
  const eligibleCount = supportingCount + counterevidenceCount;
  const presentOpportunityCount = samples.filter((sample) => sample.presentOpportunity).length;
  const categoricalCounts: Record<string, number> = {};
  for (const sample of samples) {
    categoricalCounts[`role:${sample.role}`] = (categoricalCounts[`role:${sample.role}`] ?? 0) + 1;
    categoricalCounts[`reason:${sample.rationaleCode}`] = (categoricalCounts[`reason:${sample.rationaleCode}`] ?? 0) + 1;
  }
  const byEventFamilyGroups: InternalSample[] = [];
  for (const sample of samples) {
    if (sample.eventFamilies.length === 0) continue;
    for (const family of sample.eventFamilies) byEventFamilyGroups.push({ ...sample, eventFamilies: [family] });
  }
  const directional = directionalSummaries(samples);
  const directionalRates = directional.map((entry) => entry.supportRate).filter((value): value is number => value !== null);
  const absoluteDirectionalRateDifference = directionalRates.length === 2 ? Math.abs(directionalRates[0]! - directionalRates[1]!) : null;
  const pooledSupportRate = patternType === 'reciprocity' ? null : ratio(supportingCount, eligibleCount);
  const pooledCounterRate = patternType === 'reciprocity' ? null : ratio(counterevidenceCount, eligibleCount);
  return {
    denominatorType,
    presentOpportunityCount,
    eligibleCount,
    supportingCount,
    counterevidenceCount,
    ambiguousCount,
    excludedCount,
    supportRate: pooledSupportRate,
    counterevidenceRate: pooledCounterRate,
    categoricalCounts,
    byConversation: strata(samples, (sample) => sample.conversationId),
    byDyad: strata(samples, (sample) => sample.counterpartSubjectId),
    byRelationshipType: strata(samples, (sample) => sample.relationshipType),
    byEventFamily: strata(byEventFamilyGroups, (sample) => sample.eventFamilies[0] ?? null),
    byTime: temporalBins(samples, config),
    directional,
    absoluteDirectionalRateDifference,
  };
}

function temporalProfile(bins: PatternTemporalBin[], config: ResolvedPatternEngineConfig): PatternTemporalProfile {
  const sufficient = bins.filter((bin) => bin.eligibleCount >= config.sufficiency.minimumEligiblePerTemporalBin && bin.supportRate !== null);
  if (sufficient.length < config.sufficiency.minimumTemporalBins) {
    return {
      bins,
      sufficientBinCount: sufficient.length,
      status: 'insufficient_temporal_evidence',
      firstLastDelta: null,
      observedRange: null,
      direction: 'indeterminate',
    };
  }
  const rates = sufficient.map((bin) => bin.supportRate as number);
  const firstLastDelta = rates.at(-1)! - rates[0]!;
  const observedRange = Math.max(...rates) - Math.min(...rates);
  if (observedRange <= config.temporal.stabilityRangeThreshold) {
    return { bins, sufficientBinCount: sufficient.length, status: 'stable_under_engineering_threshold', firstLastDelta, observedRange, direction: 'stable' };
  }
  const deltas = rates.slice(1).map((rate, index) => rate - rates[index]!);
  const nonDecreasing = deltas.every((delta) => delta >= 0);
  const nonIncreasing = deltas.every((delta) => delta <= 0);
  if (Math.abs(firstLastDelta) >= config.temporal.changeDeltaThreshold && (nonDecreasing || nonIncreasing)) {
    return {
      bins,
      sufficientBinCount: sufficient.length,
      status: 'change_detected',
      firstLastDelta,
      observedRange,
      direction: firstLastDelta > 0 ? 'increasing' : 'decreasing',
    };
  }
  return { bins, sufficientBinCount: sufficient.length, status: 'mixed_or_nonmonotonic', firstLastDelta, observedRange, direction: 'mixed' };
}

function denominatorType(patternType: BehaviorPatternType): PatternDenominatorType {
  if (patternType === 'conversation_initiation_tendency') return 'temporal_sessions';
  if (patternType === 'directness_tendency') return 'classified_pragmatic_modifiers';
  if (patternType === 'reciprocity') return 'directional_behavior_opportunities';
  return 'behavior_opportunities';
}

function sufficiency(
  patternType: BehaviorPatternType,
  scopeLevel: PatternScopeLevel,
  value: PatternDistribution,
  temporal: PatternTemporalProfile,
  config: ResolvedPatternEngineConfig,
): PatternEvidenceSufficiency {
  const eligible = value.eligibleCount;
  const quantity: PatternEvidenceSufficiency['quantity'] =
    eligible === 0 ? 'none' : eligible < config.sufficiency.minimumEligibleEvidence ? 'low' : eligible < config.sufficiency.adequateEligibleEvidence ? 'moderate' : 'adequate';
  const denominator: PatternEvidenceSufficiency['denominator'] =
    denominatorType(patternType) === 'none' ? 'not_applicable' : eligible < config.sufficiency.minimumEligibleEvidence ? 'insufficient' : 'adequate';
  const dyadsWithEvidence = value.byDyad.filter((entry) => entry.eligibleCount > 0).length;
  let dyadDiversity: PatternEvidenceSufficiency['dyadDiversity'] = 'not_applicable';
  if (scopeLevel === 'dyad') dyadDiversity = 'single_dyad';
  if (scopeLevel === 'focal_general' || scopeLevel === 'relationship_type') {
    dyadDiversity =
      dyadsWithEvidence < config.sufficiency.minimumDyadsForFocalGeneral
        ? 'limited'
        : dyadsWithEvidence < config.sufficiency.adequateDyadsForFocalGeneral
          ? 'limited'
          : 'adequate';
  }
  const temporalCoverage: PatternEvidenceSufficiency['temporalCoverage'] =
    temporal.sufficientBinCount === 0
      ? 'insufficient'
      : temporal.sufficientBinCount < config.sufficiency.minimumTemporalBins
        ? 'limited'
        : 'adequate';
  const ambiguousBase = eligible + value.ambiguousCount;
  const ambiguousRatio = ambiguousBase > 0 ? value.ambiguousCount / ambiguousBase : 0;
  const lowerLayerAmbiguity: PatternEvidenceSufficiency['lowerLayerAmbiguity'] = ambiguousRatio > 0.3 ? 'high' : ambiguousRatio > 0.1 ? 'moderate' : 'low';

  let overall: PatternEvidenceSufficiency['overall'] = 'insufficient';
  const reciprocityDirectionalSufficient =
    patternType !== 'reciprocity' ||
    (value.directional.length === 2 && value.directional.every((entry) => entry.eligibleCount >= config.sufficiency.minimumEligibleEvidence));
  if (eligible >= config.sufficiency.minimumEligibleEvidence && reciprocityDirectionalSufficient) {
    overall = eligible >= config.sufficiency.adequateEligibleEvidence ? 'adequate' : 'provisional';
    if (scopeLevel === 'focal_general' && dyadsWithEvidence < config.sufficiency.adequateDyadsForFocalGeneral) overall = 'provisional';
    if (scopeLevel === 'relationship_type' && dyadsWithEvidence < config.sufficiency.minimumRelationshipsPerType) overall = 'insufficient';
  }
  return { overall, quantity, denominator, dyadDiversity, temporalCoverage, lowerLayerAmbiguity };
}

function scopeSummary(scopeIds: string[], scopeMap: Map<string, UpstreamEvidenceScope>): PatternEvidenceScopeSummary {
  const scopes = sortedUniq(scopeIds).map((id) => scopeMap.get(id)).filter((scope): scope is UpstreamEvidenceScope => Boolean(scope));
  const froms = scopes.map((scope) => scope.observedPeriod.from).filter((value): value is string => Boolean(value)).sort();
  const tos = scopes.map((scope) => scope.observedPeriod.to).filter((value): value is string => Boolean(value)).sort();
  return {
    evidenceScopeIds: sortedUniq(scopes.map((scope) => scope.id)),
    channels: sortedUniq(scopes.flatMap((scope) => scope.channels)),
    observedPeriod: { from: froms[0] ?? null, to: tos.at(-1) ?? null },
    mediaIncluded: scopes.length > 0 && scopes.every((scope) => scope.mediaIncluded),
    callsObserved: scopes.length > 0 && scopes.every((scope) => scope.callsObserved),
    offlineInteractionsObserved: scopes.length > 0 && scopes.every((scope) => scope.offlineInteractionsObserved),
    knownMissingChannels: sortedUniq(scopes.flatMap((scope) => scope.knownMissingChannels)),
  };
}

function evidenceBalance(patternType: BehaviorPatternType, value: PatternDistribution, sufficient: PatternEvidenceSufficiency, config: ResolvedPatternEngineConfig): PatternEvidenceBalance {
  if (sufficient.overall === 'insufficient') return 'insufficient';
  if (patternType === 'reciprocity') {
    const difference = value.absoluteDirectionalRateDifference;
    if (difference === null) return 'insufficient';
    return difference <= config.aggregation.reciprocityDifferenceThreshold ? 'support_dominant' : 'counterevidence_dominant';
  }
  if (value.supportingCount > value.counterevidenceCount) return 'support_dominant';
  if (value.counterevidenceCount > value.supportingCount) return 'counterevidence_dominant';
  return 'mixed';
}

function alternativeHypotheses(
  patternType: BehaviorPatternType,
  value: PatternDistribution,
  temporal: PatternTemporalProfile,
  sufficient: PatternEvidenceSufficiency,
  scope: PatternEvidenceScopeSummary,
  config: ResolvedPatternEngineConfig,
  refs: string[],
): AlternativePatternHypothesis[] {
  const output: AlternativePatternHypothesis[] = [];
  const add = (type: AlternativePatternHypothesis['type'], rationale: string, evidenceRefs: string[] = refs) => {
    output.push({ id: deterministicId('alth', patternType, type, rationale, ...evidenceRefs), type, status: 'plausible', evidenceRefs: sortedUniq(evidenceRefs), rationale });
  };
  if (sufficient.overall === 'insufficient') {
    add(
      patternType === 'conflict_avoidance' ? 'low_conflict_exposure' : 'insufficient_opportunity_exposure',
      'The observed denominator is too sparse for a robust V0.5 tendency claim.',
    );
  }
  if (!scope.offlineInteractionsObserved || !scope.mediaIncluded || !scope.callsObserved || scope.knownMissingChannels.length > 0) {
    add('observability_limited', 'The pattern is limited to the observed digital scope; offline, call, media, or other-channel behavior is not fully observed.');
  }
  if (sufficient.lowerLayerAmbiguity !== 'low') add('lower_layer_ambiguity', 'A material share of lower-layer evidence remains ambiguous or unresolved.');
  const dyadRates = value.byDyad.filter((entry) => entry.eligibleCount >= config.sufficiency.minimumEligibleEvidence && entry.supportRate !== null).map((entry) => entry.supportRate as number);
  if (dyadRates.length >= 2 && Math.max(...dyadRates) - Math.min(...dyadRates) > config.temporal.changeDeltaThreshold) {
    add('dyad_specificity', 'Observed rates vary materially across sufficiently observed dyads.');
  }
  const contextRates = value.byEventFamily.filter((entry) => entry.eligibleCount >= config.sufficiency.minimumEligibleEvidence && entry.supportRate !== null).map((entry) => entry.supportRate as number);
  if (contextRates.length >= 2 && Math.max(...contextRates) - Math.min(...contextRates) > config.temporal.changeDeltaThreshold) {
    add('context_specificity', 'Observed rates vary materially across sufficiently observed event contexts.');
  }
  if (temporal.status === 'change_detected' || temporal.status === 'mixed_or_nonmonotonic') add('temporal_change', 'The observed pattern distribution is not temporally uniform under the configured V0.5 rules.');
  return output;
}

function uncertainty(
  patternType: BehaviorPatternType,
  value: PatternDistribution,
  sufficient: PatternEvidenceSufficiency,
  temporal: PatternTemporalProfile,
  scope: PatternEvidenceScopeSummary,
  requiredLowerLayerMissing: boolean,
): PatternUncertainty {
  const reasons: PatternUncertaintyReason[] = [];
  if (requiredLowerLayerMissing) reasons.push('required_lower_layer_missing', 'construct_not_observable');
  if (sufficient.overall === 'insufficient') reasons.push('insufficient_evidence');
  if (denominatorType(patternType) === 'behavior_opportunities' && value.presentOpportunityCount < 1) reasons.push('insufficient_opportunities');
  if (sufficient.dyadDiversity === 'limited') reasons.push('insufficient_dyad_diversity');
  if (temporal.status === 'insufficient_temporal_evidence') reasons.push('insufficient_temporal_coverage');
  if (sufficient.lowerLayerAmbiguity !== 'low') reasons.push('lower_layer_ambiguity');
  if (value.supportingCount > 0 && value.counterevidenceCount > 0) reasons.push('counterevidence_substantial');
  if (temporal.status === 'change_detected' || temporal.status === 'mixed_or_nonmonotonic') reasons.push('temporal_change');
  if (!scope.offlineInteractionsObserved) reasons.push('offline_unobserved');
  if (!scope.mediaIncluded) reasons.push('media_excluded');
  if (!scope.callsObserved) reasons.push('calls_unobserved');
  if (scope.knownMissingChannels.length > 0) reasons.push('known_missing_channels');
  const uniqueReasons = uniq(reasons);
  if (requiredLowerLayerMissing) return { status: 'not_observable', reasons: uniqueReasons };
  if (sufficient.overall === 'insufficient') return { status: 'insufficient', reasons: uniqueReasons };
  if (value.supportingCount > 0 && value.counterevidenceCount > 0) return { status: 'mixed', reasons: uniqueReasons };
  return { status: 'resolved', reasons: uniqueReasons };
}

function relationshipFor(
  focalSubjectId: string,
  counterpartSubjectId: string | null,
  relationships: RelationshipAggregationContext[],
): RelationshipAggregationContext | null {
  if (!counterpartSubjectId) return null;
  return relationships.find((value) => value.focalSubjectId === focalSubjectId && value.counterpartSubjectId === counterpartSubjectId) ?? null;
}

function buildDatasetContexts(input: PatternEngineInput): DatasetContext[] {
  return input.datasets.map((dataset) => ({
    dataset,
    eventMap: new Map(dataset.semanticBehavior.events.map((event) => [event.id, event])),
    observationMap: new Map(dataset.semanticBehavior.observations.map((observation) => [observation.id, observation])),
    modifierMap: new Map((dataset.pragmatic?.modifiers ?? []).map((modifier) => [modifier.id, modifier])),
  }));
}

function makeIdentityResolver(input: PatternEngineInput) {
  const map = new Map<string, { subjectId: string; status: 'resolved' | 'ambiguous'; role: string }>();
  for (const binding of input.identity.bindings) {
    const key = `${binding.conversationId}\0${binding.participantId}`;
    const previous = map.get(key);
    if (previous && (previous.subjectId !== binding.subjectId || previous.status !== binding.status)) {
      throw new Error(`Duplicate/conflicting identity binding for ${binding.conversationId}/${binding.participantId}`);
    }
    map.set(key, { subjectId: binding.subjectId, status: binding.status, role: binding.role });
  }
  return (conversationId: string, participantId: string): string | null => {
    const value = map.get(`${conversationId}\0${participantId}`);
    return value?.status === 'resolved' ? value.subjectId : null;
  };
}

function resolvedCounterpart(
  conversationId: string,
  actorSubjectId: string | null,
  targetIds: string[],
  resolveIdentity: (conversationId: string, participantId: string) => string | null,
): string | null {
  const targets = sortedUniq(targetIds.map((participantId) => resolveIdentity(conversationId, participantId)).filter((value): value is string => Boolean(value)));
  const others = targets.filter((subjectId) => subjectId !== actorSubjectId);
  return others.length === 1 ? others[0]! : null;
}

function internalSample(
  patternType: BehaviorPatternType,
  context: DatasetContext,
  source: UpstreamBehaviorOpportunity | UpstreamBehaviorObservation,
  sourceType: 'behavior_opportunity' | 'behavior_observation',
  role: PatternEvidenceRole,
  rationaleCode: string,
  actorSubjectId: string | null,
  counterpartSubjectId: string | null,
  focalSubjectId: string,
  relationships: RelationshipAggregationContext[],
  presentOpportunity: boolean,
): InternalSample {
  const event = context.eventMap.get(source.socialEventId);
  const relationshipCounterpart = actorSubjectId === focalSubjectId ? counterpartSubjectId : actorSubjectId;
  const relation = relationshipFor(focalSubjectId, relationshipCounterpart, relationships);
  return {
    patternType,
    sourceRef: source.id,
    sourceType,
    role,
    rationaleCode,
    conversationId: context.dataset.semanticBehavior.conversationId,
    actorSubjectId,
    counterpartSubjectId,
    time: eventTime(event),
    evidenceScopeId: source.evidenceScopeId,
    eventFamilies: selectedFamilies(event),
    relationshipId: relation?.relationshipId ?? null,
    relationshipType: relation?.relationshipType ?? null,
    directionKey: actorSubjectId && counterpartSubjectId ? `${actorSubjectId}->${counterpartSubjectId}` : null,
    presentOpportunity,
  };
}

function classifyOpportunity(
  patternType: BehaviorPatternType,
  opportunity: UpstreamBehaviorOpportunity,
  types: string[],
): { role: PatternEvidenceRole; rationale: string } {
  if (opportunityIsUncertain(opportunity)) return { role: AMBIGUOUS, rationale: 'opportunity_uncertain' };
  if (opportunityIsAbsent(opportunity)) return { role: EXCLUDED, rationale: 'opportunity_absent' };
  if (!opportunityIsPresent(opportunity)) return { role: EXCLUDED, rationale: 'opportunity_status_unsupported' };

  if (patternType === 'responsivity' || patternType === 'reciprocity') {
    if (outcomeObserved(opportunity.outcomeStatus)) return { role: SUPPORT, rationale: 'response_behavior_observed' };
    if (outcomeNoBehavior(opportunity.outcomeStatus)) return { role: COUNTER, rationale: 'bounded_response_not_observed' };
    return { role: AMBIGUOUS, rationale: 'response_outcome_unresolved' };
  }
  if (patternType === 'repair_initiation_tendency') {
    if (hasAny(types, REPAIR_INITIATION)) return { role: SUPPORT, rationale: 'repair_initiation_observed' };
    if (outcomeNoBehavior(opportunity.outcomeStatus)) return { role: COUNTER, rationale: 'repair_opportunity_without_initiation' };
    if (hasAny(types, REPAIR_RESPONSE_ONLY)) return { role: AMBIGUOUS, rationale: 'repair_response_role_not_initiation' };
    return { role: AMBIGUOUS, rationale: 'repair_outcome_unresolved_for_initiation' };
  }
  if (patternType === 'conflict_avoidance') {
    const support = hasAny(types, CONFLICT_DEFERRED);
    const counter = hasAny(types, CONFLICT_DIRECT);
    if (support && counter) return { role: AMBIGUOUS, rationale: 'mixed_avoidance_and_direct_confrontation' };
    if (support) return { role: SUPPORT, rationale: 'confrontation_deferred' };
    if (counter) return { role: COUNTER, rationale: 'direct_confrontation_observed' };
    if (hasAny(types, CONFLICT_SOFTENED)) return { role: AMBIGUOUS, rationale: 'softened_disagreement_not_equivalent_to_avoidance' };
    if (outcomeNoBehavior(opportunity.outcomeStatus)) return { role: SUPPORT, rationale: 'bounded_direct_confrontation_not_observed' };
    return { role: AMBIGUOUS, rationale: 'conflict_opportunity_outcome_unresolved' };
  }
  if (patternType === 'reassurance_seeking_tendency') {
    if (hasAny(types, REASSURANCE_REQUEST)) return { role: SUPPORT, rationale: 'reassurance_request_observed_in_reassurance_opportunity' };
    if (outcomeNoBehavior(opportunity.outcomeStatus)) return { role: COUNTER, rationale: 'reassurance_opportunity_without_request' };
    return { role: AMBIGUOUS, rationale: 'reassurance_outcome_unresolved' };
  }
  if (patternType === 'self_disclosure_tendency') {
    if (hasAny(types, DISCLOSURE)) return { role: SUPPORT, rationale: 'self_disclosure_observed' };
    if (outcomeNoBehavior(opportunity.outcomeStatus)) return { role: COUNTER, rationale: 'disclosure_opportunity_without_disclosure' };
    return { role: AMBIGUOUS, rationale: 'disclosure_outcome_unresolved' };
  }
  if (patternType === 'boundary_setting_tendency') {
    if (hasAny(types, BOUNDARY_SET)) return { role: SUPPORT, rationale: 'boundary_set_observed' };
    if (hasAny(types, BOUNDARY_CONTEXTUAL)) return { role: AMBIGUOUS, rationale: 'boundary_context_behavior_not_clear_setting' };
    if (outcomeNoBehavior(opportunity.outcomeStatus)) return { role: COUNTER, rationale: 'boundary_opportunity_without_boundary_setting' };
    return { role: AMBIGUOUS, rationale: 'boundary_outcome_unresolved' };
  }
  if (patternType === 'withdrawal_tendency') {
    if (hasAny(types, CONFLICT_DEFERRED)) return { role: SUPPORT, rationale: 'conflict_specific_deferral_observed' };
    if (hasAny(types, CONFLICT_DIRECT)) return { role: COUNTER, rationale: 'direct_engagement_observed' };
    if (outcomeNoBehavior(opportunity.outcomeStatus)) return { role: AMBIGUOUS, rationale: 'nonresponse_not_automatically_withdrawal' };
    return { role: AMBIGUOUS, rationale: 'withdrawal_not_directly_observable' };
  }
  return { role: EXCLUDED, rationale: 'pattern_not_opportunity_classified' };
}

function opportunityTypeFor(patternType: BehaviorPatternType): string | null {
  if (patternType === 'responsivity' || patternType === 'reciprocity') return 'response';
  if (patternType === 'repair_initiation_tendency') return 'repair';
  if (patternType === 'conflict_avoidance' || patternType === 'withdrawal_tendency') return 'direct_confrontation';
  if (patternType === 'reassurance_seeking_tendency') return 'reassurance';
  if (patternType === 'self_disclosure_tendency') return 'disclosure';
  if (patternType === 'boundary_setting_tendency') return 'boundary_setting';
  return null;
}

function collectOpportunitySamples(
  context: DatasetContext,
  patternType: BehaviorPatternType,
  focalSubjectId: string,
  resolveIdentity: (conversationId: string, participantId: string) => string | null,
  relationships: RelationshipAggregationContext[],
  allowBothDirections: boolean,
): InternalSample[] {
  const expectedType = opportunityTypeFor(patternType);
  if (!expectedType) return [];
  const conversationId = context.dataset.semanticBehavior.conversationId;
  const samples: InternalSample[] = [];
  for (const opportunity of context.dataset.semanticBehavior.opportunities) {
    if (opportunity.opportunityType !== expectedType) continue;
    const actorSubjectId = resolveIdentity(conversationId, opportunity.actorId);
    const counterpartSubjectId = resolvedCounterpart(conversationId, actorSubjectId, opportunity.targetIds, resolveIdentity);
    if (!actorSubjectId || !counterpartSubjectId) continue;
    const directionIncludesFocal = actorSubjectId === focalSubjectId || counterpartSubjectId === focalSubjectId;
    if (!directionIncludesFocal) continue;
    if (!allowBothDirections && actorSubjectId !== focalSubjectId) continue;
    const types = behaviorTypes(opportunity, context.observationMap);
    const classified = classifyOpportunity(patternType, opportunity, types);
    samples.push(
      internalSample(
        patternType,
        context,
        opportunity,
        'behavior_opportunity',
        classified.role,
        classified.rationale,
        actorSubjectId,
        counterpartSubjectId,
        focalSubjectId,
        relationships,
        opportunityIsPresent(opportunity),
      ),
    );
  }
  return samples;
}

function collectDirectnessSamples(
  context: DatasetContext,
  focalSubjectId: string,
  resolveIdentity: (conversationId: string, participantId: string) => string | null,
  relationships: RelationshipAggregationContext[],
): InternalSample[] {
  if (!context.dataset.pragmatic) return [];
  const seen = new Set<string>();
  const conversationId = context.dataset.semanticBehavior.conversationId;
  const samples: InternalSample[] = [];
  for (const observation of context.dataset.semanticBehavior.observations) {
    const actorSubjectId = resolveIdentity(conversationId, observation.actorId);
    if (actorSubjectId !== focalSubjectId) continue;
    const counterpartSubjectId = resolvedCounterpart(conversationId, actorSubjectId, observation.targetIds, resolveIdentity);
    if (!counterpartSubjectId) continue;
    for (const annotationId of observation.pragmaticAnnotationIds) {
      if (seen.has(annotationId)) continue;
      const modifier = context.modifierMap.get(annotationId);
      if (!modifier || modifier.modifier !== 'directness') continue;
      seen.add(annotationId);
      let role: PatternEvidenceRole = EXCLUDED;
      let rationaleCode = 'directness_not_applicable';
      if (modifier.value === 'direct') {
        role = SUPPORT;
        rationaleCode = 'direct_modifier';
      } else if (modifier.value === 'indirect') {
        role = COUNTER;
        rationaleCode = 'indirect_modifier';
      } else if (modifier.value === 'mixed') {
        role = AMBIGUOUS;
        rationaleCode = 'mixed_directness_modifier';
      } else if (modifier.value === 'unresolved') {
        role = EXCLUDED;
        rationaleCode = 'directness_modifier_unresolved';
      }
      const event = context.eventMap.get(observation.socialEventId);
      const relation = relationshipFor(focalSubjectId, counterpartSubjectId, relationships);
      samples.push({
        patternType: 'directness_tendency',
        sourceRef: modifier.id,
        sourceType: 'pragmatic_modifier',
        role,
        rationaleCode,
        conversationId,
        actorSubjectId,
        counterpartSubjectId,
        time: eventTime(event),
        evidenceScopeId: observation.evidenceScopeId,
        eventFamilies: selectedFamilies(event),
        relationshipId: relation?.relationshipId ?? null,
        relationshipType: relation?.relationshipType ?? null,
        directionKey: `${actorSubjectId}->${counterpartSubjectId}`,
        presentOpportunity: false,
      });
    }
  }
  return samples;
}

function collectInitiationSamples(
  context: DatasetContext,
  focalSubjectId: string,
  resolveIdentity: (conversationId: string, participantId: string) => string | null,
  relationships: RelationshipAggregationContext[],
): InternalSample[] {
  const interaction = context.dataset.interaction;
  if (!interaction) return [];
  const conversationId = context.dataset.semanticBehavior.conversationId;
  const turnMap = new Map(interaction.turns.map((turn) => [turn.id, turn]));
  const resolvedSubjects = sortedUniq(
    inputParticipantsForConversation(conversationId, context, resolveIdentity).filter((subjectId) => subjectId !== focalSubjectId),
  );
  const singleCounterpart = resolvedSubjects.length === 1 ? resolvedSubjects[0]! : null;
  const relation = relationshipFor(focalSubjectId, singleCounterpart, relationships);
  const output: InternalSample[] = [];
  for (const session of interaction.sessions) {
    const firstTurn = session.turnIds.length > 0 ? turnMap.get(session.turnIds[0]!) : undefined;
    const actorSubjectId = firstTurn ? resolveIdentity(conversationId, firstTurn.participantId) : null;
    let role: PatternEvidenceRole = EXCLUDED;
    let rationaleCode = 'session_initiator_unresolved';
    if (session.boundaryStatus === 'ambiguous' || session.uncertainty?.status === 'ambiguous') {
      role = AMBIGUOUS;
      rationaleCode = 'session_boundary_ambiguous';
    } else if (!singleCounterpart) {
      role = EXCLUDED;
      rationaleCode = 'non_dyadic_or_identity_unresolved_session';
    } else if (actorSubjectId === focalSubjectId) {
      role = SUPPORT;
      rationaleCode = 'focal_first_turn_in_session';
    } else if (actorSubjectId === singleCounterpart) {
      role = COUNTER;
      rationaleCode = 'counterpart_first_turn_in_session';
    }
    output.push({
      patternType: 'conversation_initiation_tendency',
      sourceRef: session.id,
      sourceType: 'temporal_session',
      role,
      rationaleCode,
      conversationId,
      actorSubjectId,
      counterpartSubjectId: singleCounterpart,
      time: session.timeRange.from ?? session.timeRange.to ?? null,
      evidenceScopeId: context.dataset.semanticBehavior.evidenceScope.id,
      eventFamilies: [],
      relationshipId: relation?.relationshipId ?? null,
      relationshipType: relation?.relationshipType ?? null,
      directionKey: actorSubjectId && singleCounterpart ? `${actorSubjectId}->${actorSubjectId === focalSubjectId ? singleCounterpart : focalSubjectId}` : null,
      presentOpportunity: false,
    });
  }
  return output;
}

function inputParticipantsForConversation(
  conversationId: string,
  context: DatasetContext,
  resolveIdentity: (conversationId: string, participantId: string) => string | null,
): string[] {
  const participantIds = new Set<string>();
  for (const observation of context.dataset.semanticBehavior.observations) {
    participantIds.add(observation.actorId);
    observation.targetIds.forEach((id) => participantIds.add(id));
  }
  for (const opportunity of context.dataset.semanticBehavior.opportunities) {
    participantIds.add(opportunity.actorId);
    opportunity.targetIds.forEach((id) => participantIds.add(id));
  }
  for (const turn of context.dataset.interaction?.turns ?? []) participantIds.add(turn.participantId);
  return sortedUniq([...participantIds].map((id) => resolveIdentity(conversationId, id)).filter((value): value is string => Boolean(value)));
}

function buildPattern(
  runId: string,
  inputFingerprint: string,
  patternType: BehaviorPatternType,
  scopeLevel: PatternScopeLevel,
  samples: InternalSample[],
  focalSubjectId: string,
  counterpartSubjectId: string | null,
  relationshipType: RelationshipType | null,
  scopeIds: string[],
  explicitConversationIds: string[],
  scopeMap: Map<string, UpstreamEvidenceScope>,
  configHash: string,
  config: ResolvedPatternEngineConfig,
  requiredLowerLayerMissing: boolean,
): BehaviorPattern {
  const value = distribution(patternType, samples, denominatorType(patternType), config);
  const temporal = temporalProfile(value.byTime, config);
  const sufficient = sufficiency(patternType, scopeLevel, value, temporal, config);
  const mergedScope = scopeSummary(scopeIds, scopeMap);
  const balance = evidenceBalance(patternType, value, sufficient, config);
  const evidenceItems = samples.map(sampleToEvidenceItem);
  const alternativeEvidenceRefs = sortedUniq([...evidenceItems.map((item) => item.id), ...mergedScope.evidenceScopeIds]);
  const alternatives = alternativeHypotheses(patternType, value, temporal, sufficient, mergedScope, config, alternativeEvidenceRefs);
  const patternUncertainty = uncertainty(patternType, value, sufficient, temporal, mergedScope, requiredLowerLayerMissing);
  const evidenceRefs = sortedUniq(evidenceItems.map((item) => item.sourceRef));
  const id = deterministicId(
    'pat',
    runId,
    patternType,
    scopeLevel,
    focalSubjectId,
    counterpartSubjectId ?? '',
    relationshipType ?? '',
    ...sortedUniq(explicitConversationIds),
    ...evidenceRefs,
  );
  const base: BehaviorPattern = {
    id,
    runId,
    patternType,
    scopeLevel,
    focalSubjectId,
    counterpartSubjectId,
    relationshipType,
    conversationIds: sortedUniq([...explicitConversationIds, ...samples.map((sample) => sample.conversationId)]),
    relationshipIds: sortedUniq(samples.map((sample) => sample.relationshipId).filter((value): value is string => Boolean(value))),
    supportingEvidenceIds: evidenceItems.filter((item) => item.role === SUPPORT).map((item) => item.id),
    counterevidenceIds: evidenceItems.filter((item) => item.role === COUNTER).map((item) => item.id),
    ambiguousEvidenceIds: evidenceItems.filter((item) => item.role === AMBIGUOUS).map((item) => item.id),
    excludedEvidenceIds: evidenceItems.filter((item) => item.role === EXCLUDED).map((item) => item.id),
    evidenceItems,
    distribution: value,
    evidenceBalance: balance,
    sufficiency: sufficient,
    temporalProfile: temporal,
    alternativeHypotheses: alternatives,
    uncertainty: patternUncertainty,
    evidenceScope: mergedScope,
    schemaVersion: PATTERN_SCHEMA_VERSION,
    producer: PATTERN_PRODUCER,
    configHash,
    inputFingerprint,
  };
  return base;
}

function validateInputs(input: PatternEngineInput): void {
  if (input.datasets.length === 0) throw new Error('V0.5 requires at least one V0.4 dataset.');
  for (const { semanticBehavior, interaction, pragmatic } of input.datasets) {
    if (interaction && interaction.conversationId !== semanticBehavior.conversationId) throw new Error('Conversation ID mismatch between V0.4 and V0.2 input.');
    if (pragmatic && pragmatic.conversationId !== semanticBehavior.conversationId) throw new Error('Conversation ID mismatch between V0.4 and V0.3 input.');
  }
  if (!input.identity.focalSubjectId) throw new Error('V0.5 requires an explicit focalSubjectId.');
  for (const relationship of input.relationships ?? []) {
    if (relationship.usedForLowerInference !== false) throw new Error('Relationship type metadata must be aggregation-only in V0.5.');
    if (relationship.focalSubjectId !== input.identity.focalSubjectId) throw new Error('Relationship context focalSubjectId mismatch.');
  }
}

function scopeIdsForConversation(conversationId: string, contexts: DatasetContext[]): string[] {
  return contexts.filter((context) => context.dataset.semanticBehavior.conversationId === conversationId).map((context) => context.dataset.semanticBehavior.evidenceScope.id);
}

function compareDyadsToGeneral(patterns: BehaviorPattern[], config: ResolvedPatternEngineConfig): void {
  for (const pattern of patterns) {
    if (pattern.scopeLevel !== 'dyad' || pattern.patternType === 'reciprocity') continue;
    const reference = patterns.find((candidate) => candidate.scopeLevel === 'focal_general' && candidate.patternType === pattern.patternType);
    if (!reference) continue;
    const dyadRate = pattern.distribution.supportRate;
    const generalRate = reference.distribution.supportRate;
    const comparable = pattern.sufficiency.overall !== 'insufficient' && reference.sufficiency.overall !== 'insufficient' && dyadRate !== null && generalRate !== null;
    if (!comparable) {
      pattern.comparison = { referencePatternId: reference.id, comparable: false, supportRateDelta: null, direction: 'indeterminate' };
      continue;
    }
    const delta = dyadRate - generalRate;
    const threshold = config.temporal.changeDeltaThreshold;
    pattern.comparison = {
      referencePatternId: reference.id,
      comparable: true,
      supportRateDelta: delta,
      direction: Math.abs(delta) <= threshold ? 'similar_under_engineering_threshold' : delta > 0 ? 'higher_in_dyad' : 'lower_in_dyad',
    };
  }
}

function buildEdges(runId: string, patterns: BehaviorPattern[]): PatternEvidenceEdge[] {
  const edges: PatternEvidenceEdge[] = [];
  const toType = (sourceType: PatternEvidenceItem['sourceType']): PatternEvidenceEdge['toType'] | null => {
    if (sourceType === 'behavior_observation') return 'behavior_observation';
    if (sourceType === 'behavior_opportunity') return 'behavior_opportunity';
    if (sourceType === 'temporal_session') return 'temporal_session';
    if (sourceType === 'pragmatic_modifier') return 'pragmatic_modifier';
    return null;
  };
  for (const pattern of patterns) {
    for (const item of pattern.evidenceItems) {
      const targetType = toType(item.sourceType);
      if (!targetType || item.role === EXCLUDED) continue;
      const relation: PatternEvidenceEdge['relation'] = item.role === SUPPORT ? 'supported_by' : item.role === COUNTER ? 'counterevidence_from' : 'ambiguous_evidence_from';
      edges.push({
        id: deterministicId('pedge', runId, pattern.id, relation, item.sourceRef, targetType),
        runId,
        fromPatternId: pattern.id,
        relation,
        toId: item.sourceRef,
        toType: targetType,
        producer: PATTERN_PRODUCER,
      });
    }
    for (const scopeId of pattern.evidenceScope.evidenceScopeIds) {
      edges.push({
        id: deterministicId('pedge', runId, pattern.id, 'contextualized_by', scopeId, 'evidence_scope'),
        runId,
        fromPatternId: pattern.id,
        relation: 'contextualized_by',
        toId: scopeId,
        toType: 'evidence_scope',
        producer: PATTERN_PRODUCER,
      });
    }
    if (pattern.comparison) {
      edges.push({
        id: deterministicId('pedge', runId, pattern.id, 'compared_with', pattern.comparison.referencePatternId),
        runId,
        fromPatternId: pattern.id,
        relation: 'compared_with',
        toId: pattern.comparison.referencePatternId,
        toType: 'behavior_pattern',
        producer: PATTERN_PRODUCER,
      });
    }
  }
  return [...new Map(edges.map((edge) => [edge.id, edge])).values()].sort((a, b) => a.id.localeCompare(b.id));
}

export function aggregateBehaviorPatterns(input: PatternEngineInput, options: PatternEngineOptions = {}): PatternEngineResult {
  validateInputs(input);
  const config = resolvePatternConfig(options);
  const configHash = sha256(stableJson(config));
  const contexts = buildDatasetContexts(input);
  const resolveIdentity = makeIdentityResolver(input);
  const relationships = input.relationships ?? [];
  const scopeMap = new Map<string, UpstreamEvidenceScope>(contexts.map((context) => [context.dataset.semanticBehavior.evidenceScope.id, context.dataset.semanticBehavior.evidenceScope]));
  const fingerprintPayload = {
    datasets: contexts.map((context) => ({
      conversationId: context.dataset.semanticBehavior.conversationId,
      semanticRunId: context.dataset.semanticBehavior.run.id,
      semanticConfigHash: context.dataset.semanticBehavior.configHash,
      observations: context.dataset.semanticBehavior.observations,
      opportunities: context.dataset.semanticBehavior.opportunities,
      events: context.dataset.semanticBehavior.events,
      evidenceScope: context.dataset.semanticBehavior.evidenceScope,
      interactionConfigHash: context.dataset.interaction?.configHash ?? null,
      pragmaticRunId: context.dataset.pragmatic?.run.id ?? null,
      pragmaticModifiers: context.dataset.pragmatic?.modifiers ?? [],
    })),
    identity: input.identity,
    relationships,
    configHash,
  };
  const inputFingerprint = sha256(stableJson(fingerprintPayload));
  const runId = deterministicId('prun', inputFingerprint, configHash);
  const issues: PatternIssue[] = [];
  const addIssue = (code: PatternIssue['code'], severity: PatternIssue['severity'], message: string, patternType?: BehaviorPatternType, conversationId?: string) => {
    const id = deterministicId('piss', runId, code, severity, message, patternType ?? '', conversationId ?? '');
    issues.push({ id, runId, code, severity, message, ...(patternType ? { patternType } : {}), ...(conversationId ? { conversationId } : {}) });
  };

  const samplesByPattern = new Map<BehaviorPatternType, InternalSample[]>();
  const missingLowerLayer = new Map<string, Set<BehaviorPatternType>>();
  for (const patternType of config.enabledPatterns) samplesByPattern.set(patternType, []);

  for (const context of contexts) {
    const conversationId = context.dataset.semanticBehavior.conversationId;
    const focalBindings = input.identity.bindings.filter(
      (binding) => binding.conversationId === conversationId && binding.subjectId === input.identity.focalSubjectId && binding.status === 'resolved',
    );
    if (focalBindings.length === 0) {
      addIssue('FOCAL_IDENTITY_UNRESOLVED', 'warning', 'No resolved focal participant binding exists for this conversation; focal pattern aggregation abstains.', undefined, conversationId);
      continue;
    }

    for (const patternType of config.enabledPatterns) {
      let samples: InternalSample[] = [];
      if (patternType === 'conversation_initiation_tendency') {
        if (!context.dataset.interaction) {
          const missing = missingLowerLayer.get(conversationId) ?? new Set<BehaviorPatternType>();
          missing.add(patternType);
          missingLowerLayer.set(conversationId, missing);
          addIssue('LOWER_LAYER_INPUT_MISSING', 'info', 'Conversation initiation requires V0.2 InteractionStructure input.', patternType, conversationId);
        } else {
          samples = collectInitiationSamples(context, input.identity.focalSubjectId, resolveIdentity, relationships);
        }
      } else if (patternType === 'directness_tendency') {
        if (!context.dataset.pragmatic) {
          const missing = missingLowerLayer.get(conversationId) ?? new Set<BehaviorPatternType>();
          missing.add(patternType);
          missingLowerLayer.set(conversationId, missing);
          addIssue('LOWER_LAYER_INPUT_MISSING', 'info', 'Directness tendency requires referenced V0.3 directness modifiers.', patternType, conversationId);
        } else {
          samples = collectDirectnessSamples(context, input.identity.focalSubjectId, resolveIdentity, relationships);
        }
      } else {
        samples = collectOpportunitySamples(
          context,
          patternType,
          input.identity.focalSubjectId,
          resolveIdentity,
          relationships,
          patternType === 'reciprocity',
        );
      }
      samplesByPattern.get(patternType)?.push(...samples);
    }
  }

  const patterns: BehaviorPattern[] = [];
  for (const patternType of config.enabledPatterns) {
    const allSamples = samplesByPattern.get(patternType) ?? [];
    if (patternType === 'reciprocity') {
      const dyadGroups = new Map<string, InternalSample[]>();
      for (const sample of allSamples) {
        const counterpart = sample.actorSubjectId === input.identity.focalSubjectId ? sample.counterpartSubjectId : sample.actorSubjectId;
        if (!counterpart) continue;
        const group = dyadGroups.get(counterpart) ?? [];
        group.push(sample);
        dyadGroups.set(counterpart, group);
      }
      if (config.aggregation.emitDyadPatterns) {
        for (const [counterpart, group] of [...dyadGroups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
          patterns.push(
            buildPattern(
              runId,
              inputFingerprint,
              patternType,
              'dyad',
              group,
              input.identity.focalSubjectId,
              counterpart,
              relationshipFor(input.identity.focalSubjectId, counterpart, relationships)?.relationshipType ?? null,
              sortedUniq(group.map((sample) => sample.evidenceScopeId).filter((value): value is string => Boolean(value))),
              sortedUniq(group.map((sample) => sample.conversationId)),
              scopeMap,
              configHash,
              config,
              false,
            ),
          );
        }
      }
      continue;
    }

    if (config.aggregation.emitConversationPatterns) {
      for (const context of contexts) {
        const conversationId = context.dataset.semanticBehavior.conversationId;
        const hasFocal = input.identity.bindings.some(
          (binding) => binding.conversationId === conversationId && binding.subjectId === input.identity.focalSubjectId && binding.status === 'resolved',
        );
        if (!hasFocal) continue;
        const group = allSamples.filter((sample) => sample.conversationId === conversationId);
        patterns.push(
          buildPattern(
            runId,
            inputFingerprint,
            patternType,
            'conversation',
            group,
            input.identity.focalSubjectId,
            null,
            null,
            scopeIdsForConversation(conversationId, contexts),
            [conversationId],
            scopeMap,
            configHash,
            config,
            missingLowerLayer.get(conversationId)?.has(patternType) ?? false,
          ),
        );
      }
    }

    const dyadGroups = new Map<string, InternalSample[]>();
    for (const sample of allSamples) {
      if (!sample.counterpartSubjectId) continue;
      const group = dyadGroups.get(sample.counterpartSubjectId) ?? [];
      group.push(sample);
      dyadGroups.set(sample.counterpartSubjectId, group);
    }
    if (config.aggregation.emitDyadPatterns) {
      for (const [counterpart, group] of [...dyadGroups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
        patterns.push(
          buildPattern(
            runId,
            inputFingerprint,
            patternType,
            'dyad',
            group,
            input.identity.focalSubjectId,
            counterpart,
            relationshipFor(input.identity.focalSubjectId, counterpart, relationships)?.relationshipType ?? null,
            sortedUniq(group.map((sample) => sample.evidenceScopeId).filter((value): value is string => Boolean(value))),
            sortedUniq(group.map((sample) => sample.conversationId)),
            scopeMap,
            configHash,
            config,
            false,
          ),
        );
      }
    }

    const dyadsWithEligible = [...dyadGroups.entries()].filter(([, group]) => group.some((sample) => sample.role === SUPPORT || sample.role === COUNTER));
    if (config.aggregation.emitFocalGeneralPatterns && dyadsWithEligible.length >= config.sufficiency.minimumDyadsForFocalGeneral) {
      const group = dyadsWithEligible.flatMap(([, samples]) => samples);
      patterns.push(
        buildPattern(
          runId,
          inputFingerprint,
          patternType,
          'focal_general',
          group,
          input.identity.focalSubjectId,
          null,
          null,
          sortedUniq(group.map((sample) => sample.evidenceScopeId).filter((value): value is string => Boolean(value))),
          sortedUniq(group.map((sample) => sample.conversationId)),
          scopeMap,
          configHash,
          config,
          false,
        ),
      );
    }

    if (config.aggregation.relationshipTypeAggregation) {
      const typeGroups = new Map<RelationshipType, InternalSample[]>();
      for (const sample of allSamples) {
        if (!sample.relationshipType || !sample.counterpartSubjectId) continue;
        const group = typeGroups.get(sample.relationshipType) ?? [];
        group.push(sample);
        typeGroups.set(sample.relationshipType, group);
      }
      for (const [relationshipType, group] of [...typeGroups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
        const dyadCount = new Set(group.map((sample) => sample.counterpartSubjectId).filter(Boolean)).size;
        if (dyadCount < config.sufficiency.minimumRelationshipsPerType) continue;
        patterns.push(
          buildPattern(
            runId,
            inputFingerprint,
            patternType,
            'relationship_type',
            group,
            input.identity.focalSubjectId,
            null,
            relationshipType,
            sortedUniq(group.map((sample) => sample.evidenceScopeId).filter((value): value is string => Boolean(value))),
            sortedUniq(group.map((sample) => sample.conversationId)),
            scopeMap,
            configHash,
            config,
            false,
          ),
        );
      }
    }
  }

  compareDyadsToGeneral(patterns, config);
  const evidenceEdges = buildEdges(runId, patterns);
  const evidenceItems = [...new Map(patterns.flatMap((pattern) => pattern.evidenceItems).map((item) => [item.id, item])).values()].sort((a, b) => a.id.localeCompare(b.id));
  patterns.sort((a, b) => `${a.patternType}|${a.scopeLevel}|${a.counterpartSubjectId ?? ''}|${a.relationshipType ?? ''}|${a.id}`.localeCompare(`${b.patternType}|${b.scopeLevel}|${b.counterpartSubjectId ?? ''}|${b.relationshipType ?? ''}|${b.id}`));

  const result: PatternEngineResult = {
    schemaVersion: PATTERN_SCHEMA_VERSION,
    producerVersion: PATTERN_PRODUCER.version,
    run: {
      id: runId,
      inputFingerprint,
      configHash,
      producer: PATTERN_PRODUCER,
      schemaVersion: PATTERN_SCHEMA_VERSION,
      deterministic: true,
      semanticBehaviorRunIds: sortedUniq(contexts.map((context) => context.dataset.semanticBehavior.run.id)),
      interactionConfigHashes: sortedUniq(contexts.map((context) => context.dataset.interaction?.configHash).filter((value): value is string => Boolean(value))),
      pragmaticRunIds: sortedUniq(contexts.map((context) => context.dataset.pragmatic?.run.id).filter((value): value is string => Boolean(value))),
      relationshipMetadataUsed: relationships.length > 0,
    },
    config,
    configHash,
    evidenceItems,
    patterns,
    evidenceEdges,
    issues: issues.sort((a, b) => a.id.localeCompare(b.id)),
    summary: {
      datasetCount: contexts.length,
      patternCount: patterns.length,
      conversationPatternCount: patterns.filter((pattern) => pattern.scopeLevel === 'conversation').length,
      dyadPatternCount: patterns.filter((pattern) => pattern.scopeLevel === 'dyad').length,
      focalGeneralPatternCount: patterns.filter((pattern) => pattern.scopeLevel === 'focal_general').length,
      relationshipTypePatternCount: patterns.filter((pattern) => pattern.scopeLevel === 'relationship_type').length,
      insufficientPatternCount: patterns.filter((pattern) => pattern.sufficiency.overall === 'insufficient').length,
      mixedPatternCount: patterns.filter((pattern) => pattern.uncertainty.status === 'mixed').length,
      issueCount: issues.length,
    },
  };

  const forbidden = ['extraversion', 'agreeableness', 'neuroticism', 'openness', 'conscientiousness', 'attachment_anxiety', 'attachment_avoidance', 'partner_effect', 'actor_effect', 'relationship_effect', 'diagnosis'];
  const serialized = stableJson(result);
  for (const token of forbidden) {
    if (serialized.includes(`\"${token}\"`)) throw new Error(`Out-of-scope psychological/causal output detected in V0.5: ${token}`);
  }
  return result;
}
