export interface ProducerRef { name: string; version: string }

export interface UpstreamEvidenceScope {
  id: string;
  channels: string[];
  observedPeriod: { from: string | null; to: string | null };
  mediaIncluded: boolean;
  callsObserved: boolean;
  offlineInteractionsObserved: boolean;
  knownMissingChannels: string[];
}

export interface UpstreamSemanticEvent {
  id: string;
  timeRange: { from: string | null; to: string | null };
  familyCandidates: Array<{ family: string; selectionStatus: string }>;
}

export interface UpstreamBehaviorObservation {
  id: string;
  behaviorType: string;
  actorId: string;
  targetIds: string[];
  socialEventId: string;
  pragmaticAnnotationIds: string[];
  evidenceScopeId: string;
  occurrence?: string;
  status?: string;
  uncertainty?: { status: string; reasons: string[] };
}

export interface UpstreamBehaviorOpportunity {
  id: string;
  opportunityType: string;
  actorId: string;
  targetIds: string[];
  socialEventId: string;
  status: string;
  outcomeStatus: string;
  observedBehaviorIds: string[];
  evidenceScopeId: string;
  uncertainty?: { status: string; reasons: string[] };
}

export interface SemanticBehaviorResult {
  conversationId: string;
  run: { id: string };
  configHash: string;
  evidenceScope: UpstreamEvidenceScope;
  events: UpstreamSemanticEvent[];
  observations: UpstreamBehaviorObservation[];
  opportunities: UpstreamBehaviorOpportunity[];
}

export interface UpstreamTurn {
  id: string;
  participantId: string;
}

export interface UpstreamTemporalSession {
  id: string;
  turnIds: string[];
  boundaryStatus?: string;
  uncertainty?: { status: string; reasons: string[] };
  timeRange: { from: string | null; to: string | null };
}

export interface InteractionStructureResult {
  conversationId: string;
  configHash: string;
  turns: UpstreamTurn[];
  sessions: UpstreamTemporalSession[];
}

export interface UpstreamPragmaticModifier {
  id: string;
  modifier: string;
  value: string;
}

export interface PragmaticAnnotationResult {
  conversationId: string;
  run: { id: string };
  modifiers: UpstreamPragmaticModifier[];
}

export type BehaviorPatternType =
  | 'responsivity'
  | 'reciprocity'
  | 'conversation_initiation_tendency'
  | 'repair_initiation_tendency'
  | 'conflict_avoidance'
  | 'reassurance_seeking_tendency'
  | 'self_disclosure_tendency'
  | 'directness_tendency'
  | 'boundary_setting_tendency'
  | 'withdrawal_tendency';

export type PatternScopeLevel = 'conversation' | 'dyad' | 'focal_general' | 'relationship_type';
export type PatternEvidenceRole = 'supporting' | 'counterevidence' | 'ambiguous' | 'excluded';
export type PatternDenominatorType =
  | 'behavior_opportunities'
  | 'temporal_sessions'
  | 'classified_pragmatic_modifiers'
  | 'directional_behavior_opportunities'
  | 'none';

export interface PatternDatasetInput {
  semanticBehavior: SemanticBehaviorResult;
  interaction?: InteractionStructureResult;
  pragmatic?: PragmaticAnnotationResult;
}

export interface ParticipantIdentityBinding {
  conversationId: string;
  participantId: string;
  subjectId: string;
  role: 'focal' | 'counterpart' | 'other';
  status: 'resolved' | 'ambiguous';
  source: 'explicit_user' | 'import_metadata' | 'system_confirmed';
}

export interface PatternIdentityContext {
  focalSubjectId: string;
  bindings: ParticipantIdentityBinding[];
}

export type RelationshipType = 'friendship' | 'romantic' | 'family' | 'professional' | 'other' | 'unknown';

export interface RelationshipAggregationContext {
  relationshipId: string;
  focalSubjectId: string;
  counterpartSubjectId: string;
  relationshipType: RelationshipType;
  source: 'explicit_user' | 'system_confirmed';
  usedForLowerInference: false;
}

export interface PatternEngineInput {
  datasets: PatternDatasetInput[];
  identity: PatternIdentityContext;
  relationships?: RelationshipAggregationContext[];
}

export interface PatternSufficiencyConfig {
  minimumEligibleEvidence: number;
  adequateEligibleEvidence: number;
  minimumDyadsForFocalGeneral: number;
  adequateDyadsForFocalGeneral: number;
  minimumRelationshipsPerType: number;
  minimumTemporalBins: number;
  minimumEligiblePerTemporalBin: number;
}

export interface PatternTemporalConfig {
  binning: 'calendar_month' | 'calendar_quarter' | 'calendar_year';
  stabilityRangeThreshold: number;
  changeDeltaThreshold: number;
}

export interface PatternAggregationConfig {
  includeAmbiguousEvidenceInDenominator: false;
  relationshipTypeAggregation: boolean;
  emitConversationPatterns: boolean;
  emitDyadPatterns: boolean;
  emitFocalGeneralPatterns: boolean;
  reciprocityDifferenceThreshold: number;
}

export interface ResolvedPatternEngineConfig {
  enabledPatterns: BehaviorPatternType[];
  sufficiency: PatternSufficiencyConfig;
  temporal: PatternTemporalConfig;
  aggregation: PatternAggregationConfig;
}

export interface PatternEngineOptions {
  enabledPatterns?: BehaviorPatternType[];
  sufficiency?: Partial<PatternSufficiencyConfig>;
  temporal?: Partial<PatternTemporalConfig>;
  aggregation?: Partial<PatternAggregationConfig>;
}

export interface PatternEvidenceItem {
  id: string;
  patternType: BehaviorPatternType;
  sourceRef: string;
  sourceType:
    | 'behavior_observation'
    | 'behavior_opportunity'
    | 'temporal_session'
    | 'pragmatic_modifier'
    | 'derived_aggregate';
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
}

export interface PatternStratum {
  key: string;
  eligibleCount: number;
  supportingCount: number;
  counterevidenceCount: number;
  ambiguousCount: number;
  supportRate: number | null;
}

export interface PatternTemporalBin {
  key: string;
  from: string | null;
  to: string | null;
  eligibleCount: number;
  supportingCount: number;
  counterevidenceCount: number;
  ambiguousCount: number;
  supportRate: number | null;
}

export interface DirectionalPatternSummary {
  directionKey: string;
  eligibleCount: number;
  supportingCount: number;
  counterevidenceCount: number;
  ambiguousCount: number;
  supportRate: number | null;
}

export interface PatternDistribution {
  denominatorType: PatternDenominatorType;
  presentOpportunityCount: number;
  eligibleCount: number;
  supportingCount: number;
  counterevidenceCount: number;
  ambiguousCount: number;
  excludedCount: number;
  supportRate: number | null;
  counterevidenceRate: number | null;
  categoricalCounts: Record<string, number>;
  byConversation: PatternStratum[];
  byDyad: PatternStratum[];
  byRelationshipType: PatternStratum[];
  byEventFamily: PatternStratum[];
  byTime: PatternTemporalBin[];
  directional: DirectionalPatternSummary[];
  absoluteDirectionalRateDifference: number | null;
}

export interface PatternTemporalProfile {
  bins: PatternTemporalBin[];
  sufficientBinCount: number;
  status:
    | 'insufficient_temporal_evidence'
    | 'stable_under_engineering_threshold'
    | 'change_detected'
    | 'mixed_or_nonmonotonic';
  firstLastDelta: number | null;
  observedRange: number | null;
  direction: 'increasing' | 'decreasing' | 'mixed' | 'stable' | 'indeterminate';
}

export interface PatternEvidenceSufficiency {
  overall: 'insufficient' | 'provisional' | 'adequate';
  quantity: 'none' | 'low' | 'moderate' | 'adequate';
  denominator: 'not_applicable' | 'insufficient' | 'adequate';
  dyadDiversity: 'not_applicable' | 'single_dyad' | 'limited' | 'adequate';
  temporalCoverage: 'insufficient' | 'limited' | 'adequate';
  lowerLayerAmbiguity: 'low' | 'moderate' | 'high';
}

export type PatternUncertaintyReason =
  | 'insufficient_evidence'
  | 'insufficient_opportunities'
  | 'insufficient_dyad_diversity'
  | 'insufficient_temporal_coverage'
  | 'identity_unresolved'
  | 'relationship_type_missing'
  | 'lower_layer_ambiguity'
  | 'counterevidence_substantial'
  | 'context_concentrated'
  | 'dyad_concentrated'
  | 'temporal_change'
  | 'offline_unobserved'
  | 'media_excluded'
  | 'calls_unobserved'
  | 'known_missing_channels'
  | 'required_lower_layer_missing'
  | 'construct_not_observable';

export interface PatternUncertainty {
  status: 'resolved' | 'mixed' | 'insufficient' | 'not_observable';
  reasons: PatternUncertaintyReason[];
}

export type PatternEvidenceBalance = 'support_dominant' | 'counterevidence_dominant' | 'mixed' | 'insufficient';

export interface AlternativePatternHypothesis {
  id: string;
  type:
    | 'insufficient_opportunity_exposure'
    | 'dyad_specificity'
    | 'context_specificity'
    | 'temporal_change'
    | 'observability_limited'
    | 'lower_layer_ambiguity'
    | 'low_conflict_exposure'
    | 'other';
  status: 'plausible' | 'not_supported' | 'unresolved';
  evidenceRefs: string[];
  rationale: string;
}

export interface PatternEvidenceScopeSummary {
  evidenceScopeIds: string[];
  channels: string[];
  observedPeriod: { from: string | null; to: string | null };
  mediaIncluded: boolean;
  callsObserved: boolean;
  offlineInteractionsObserved: boolean;
  knownMissingChannels: string[];
}

export interface PatternComparison {
  referencePatternId: string;
  comparable: boolean;
  supportRateDelta: number | null;
  direction: 'higher_in_dyad' | 'lower_in_dyad' | 'similar_under_engineering_threshold' | 'indeterminate';
}

export interface BehaviorPattern {
  id: string;
  runId: string;
  patternType: BehaviorPatternType;
  scopeLevel: PatternScopeLevel;
  focalSubjectId: string;
  counterpartSubjectId: string | null;
  relationshipType: RelationshipType | null;
  conversationIds: string[];
  relationshipIds: string[];
  supportingEvidenceIds: string[];
  counterevidenceIds: string[];
  ambiguousEvidenceIds: string[];
  excludedEvidenceIds: string[];
  evidenceItems: PatternEvidenceItem[];
  distribution: PatternDistribution;
  evidenceBalance: PatternEvidenceBalance;
  sufficiency: PatternEvidenceSufficiency;
  temporalProfile: PatternTemporalProfile;
  alternativeHypotheses: AlternativePatternHypothesis[];
  uncertainty: PatternUncertainty;
  evidenceScope: PatternEvidenceScopeSummary;
  comparison?: PatternComparison;
  schemaVersion: string;
  producer: ProducerRef;
  configHash: string;
  inputFingerprint: string;
}

export interface PatternRun {
  id: string;
  inputFingerprint: string;
  configHash: string;
  producer: ProducerRef;
  schemaVersion: string;
  deterministic: true;
  semanticBehaviorRunIds: string[];
  interactionConfigHashes: string[];
  pragmaticRunIds: string[];
  relationshipMetadataUsed: boolean;
}

export interface PatternEvidenceEdge {
  id: string;
  runId: string;
  fromPatternId: string;
  relation:
    | 'supported_by'
    | 'counterevidence_from'
    | 'ambiguous_evidence_from'
    | 'contextualized_by'
    | 'compared_with'
    | 'aggregates';
  toId: string;
  toType:
    | 'behavior_observation'
    | 'behavior_opportunity'
    | 'temporal_session'
    | 'pragmatic_modifier'
    | 'evidence_scope'
    | 'behavior_pattern';
  producer: ProducerRef;
}

export type PatternIssueCode =
  | 'CONVERSATION_ID_MISMATCH'
  | 'UNKNOWN_PARTICIPANT_BINDING'
  | 'AMBIGUOUS_IDENTITY_BINDING'
  | 'DUPLICATE_IDENTITY_BINDING'
  | 'FOCAL_IDENTITY_UNRESOLVED'
  | 'UNKNOWN_RELATIONSHIP_CONTEXT'
  | 'LOWER_LAYER_INPUT_MISSING'
  | 'INVALID_OPPORTUNITY_REFERENCE'
  | 'INVALID_OBSERVATION_REFERENCE'
  | 'INVALID_EVENT_REFERENCE'
  | 'INSUFFICIENT_EVIDENCE'
  | 'INSUFFICIENT_OPPORTUNITIES'
  | 'INSUFFICIENT_DYAD_DIVERSITY'
  | 'INSUFFICIENT_TEMPORAL_COVERAGE'
  | 'PATTERN_NOT_OBSERVABLE'
  | 'OUT_OF_SCOPE_PSYCHOLOGICAL_OUTPUT';

export interface PatternIssue {
  id: string;
  runId: string;
  code: PatternIssueCode;
  severity: 'info' | 'warning' | 'error';
  patternType?: BehaviorPatternType;
  conversationId?: string;
  message: string;
}

export interface PatternEngineSummary {
  datasetCount: number;
  patternCount: number;
  conversationPatternCount: number;
  dyadPatternCount: number;
  focalGeneralPatternCount: number;
  relationshipTypePatternCount: number;
  insufficientPatternCount: number;
  mixedPatternCount: number;
  issueCount: number;
}

export interface PatternEngineResult {
  schemaVersion: string;
  producerVersion: string;
  run: PatternRun;
  config: ResolvedPatternEngineConfig;
  configHash: string;
  evidenceItems: PatternEvidenceItem[];
  patterns: BehaviorPattern[];
  evidenceEdges: PatternEvidenceEdge[];
  issues: PatternIssue[];
  summary: PatternEngineSummary;
}
