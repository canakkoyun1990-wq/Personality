import * as z from "zod";
import {
  CanonicalRecordSchema,
  ConversationSchema,
  ParticipantSchema,
  ProducerRefSchema,
} from "@pbm/core-schema";

export const INTERACTION_SCHEMA_VERSION = "0.2.0" as const;

export const StructuralUncertaintyReasonSchema = z.enum([
  "timestamp_unresolved",
  "timestamp_non_monotonic",
  "boundary_threshold_dependent",
  "multiple_response_candidates",
  "cross_session_candidate",
  "insufficient_prior_context",
]);
export type StructuralUncertaintyReason = z.infer<typeof StructuralUncertaintyReasonSchema>;

export const StructuralUncertaintySchema = z.object({
  status: z.enum(["resolved", "ambiguous"]),
  reasons: z.array(StructuralUncertaintyReasonSchema),
});
export type StructuralUncertainty = z.infer<typeof StructuralUncertaintySchema>;

export const TimeRangeSchema = z.object({
  from: z.string().nullable(),
  to: z.string().nullable(),
});
export type TimeRange = z.infer<typeof TimeRangeSchema>;

export const TurnGroupingConfigSchema = z.object({
  sameSpeakerGapMinutes: z.number().finite().nonnegative(),
});
export type TurnGroupingConfig = z.infer<typeof TurnGroupingConfigSchema>;

export const SessionizationConfigSchema = z.object({
  gapThresholdMinutes: z.number().finite().nonnegative(),
});
export type SessionizationConfig = z.infer<typeof SessionizationConfigSchema>;

export const ResponseLinkConfigSchema = z.object({
  directResponseWindowMinutes: z.number().finite().nonnegative(),
  earlierCandidateWindowMinutes: z.number().finite().nonnegative(),
  maxLookbackTurns: z.number().int().nonnegative(),
  maxSecondaryCandidates: z.number().int().nonnegative(),
  allowCrossSessionCandidates: z.boolean(),
});
export type ResponseLinkConfig = z.infer<typeof ResponseLinkConfigSchema>;

export const EpisodeConfigSchema = z.object({
  gapThresholdMinutes: z.number().finite().nonnegative(),
});
export type EpisodeConfig = z.infer<typeof EpisodeConfigSchema>;

export const ResolvedInteractionStructureConfigSchema = z.object({
  turn: TurnGroupingConfigSchema,
  session: SessionizationConfigSchema,
  responseLinks: ResponseLinkConfigSchema,
  episodes: EpisodeConfigSchema,
});
export type ResolvedInteractionStructureConfig = z.infer<
  typeof ResolvedInteractionStructureConfigSchema
>;

export interface InteractionStructureOptions {
  turn?: Partial<TurnGroupingConfig>;
  session?: Partial<SessionizationConfig>;
  responseLinks?: Partial<ResponseLinkConfig>;
  episodes?: Partial<EpisodeConfig>;
}

export const InteractionStructureInputSchema = z.object({
  conversation: ConversationSchema,
  participants: z.array(ParticipantSchema),
  records: z.array(CanonicalRecordSchema),
});
export type InteractionStructureInput = z.infer<typeof InteractionStructureInputSchema>;

export const TurnSchema = z.object({
  id: z.string().min(1),
  conversationId: z.string().min(1),
  participantId: z.string().min(1),
  messageIds: z.array(z.string().min(1)).min(1),
  sequenceRange: z.object({
    from: z.number().int().nonnegative(),
    to: z.number().int().nonnegative(),
  }),
  timeRange: TimeRangeSchema,
  boundaryStatus: z.enum(["resolved", "ambiguous"]),
  boundaryReason: z.enum([
    "conversation_start",
    "speaker_change",
    "gap_exceeded",
    "system_event_barrier",
    "timestamp_unresolved",
    "timestamp_non_monotonic",
  ]),
  schemaVersion: z.string().min(1),
  producer: ProducerRefSchema,
  configHash: z.string().regex(/^[a-f0-9]{64}$/),
  uncertainty: StructuralUncertaintySchema,
});
export type Turn = z.infer<typeof TurnSchema>;

export const TemporalSessionSchema = z.object({
  id: z.string().min(1),
  conversationId: z.string().min(1),
  turnIds: z.array(z.string().min(1)).min(1),
  gapThresholdMinutes: z.number().finite().nonnegative(),
  timeRange: TimeRangeSchema,
  boundaryStatus: z.enum(["resolved", "ambiguous"]),
  boundaryReason: z.enum([
    "conversation_start",
    "gap_exceeded",
    "timestamp_unresolved",
    "timestamp_non_monotonic",
  ]),
  schemaVersion: z.string().min(1),
  producer: ProducerRefSchema,
  configHash: z.string().regex(/^[a-f0-9]{64}$/),
  uncertainty: StructuralUncertaintySchema,
});
export type TemporalSession = z.infer<typeof TemporalSessionSchema>;

export const ResponseLinkSchema = z.object({
  id: z.string().min(1),
  conversationId: z.string().min(1),
  fromTurnId: z.string().min(1),
  toTurnId: z.string().min(1),
  relation: z.enum(["responds_to", "unknown"]),
  status: z.enum(["inferred", "human_confirmed", "human_rejected"]),
  basis: z.enum(["adjacency", "recency_candidate", "cross_session_recency", "human"]),
  rank: z.number().int().positive(),
  calibrationStatus: z.enum(["not_applicable", "uncalibrated", "calibrated"]),
  schemaVersion: z.string().min(1),
  producer: ProducerRefSchema,
  configHash: z.string().regex(/^[a-f0-9]{64}$/),
  evidenceRefs: z.array(z.string().min(1)),
  uncertainty: StructuralUncertaintySchema,
});
export type ResponseLink = z.infer<typeof ResponseLinkSchema>;

export const InteractionEpisodeSchema = z.object({
  id: z.string().min(1),
  conversationId: z.string().min(1),
  sessionId: z.string().min(1),
  turnIds: z.array(z.string().min(1)).min(1),
  responseLinkIds: z.array(z.string().min(1)),
  timeRange: TimeRangeSchema,
  boundaryStatus: z.enum(["resolved", "ambiguous"]),
  boundaryReason: z.enum([
    "session_start",
    "gap_exceeded",
    "timestamp_unresolved",
    "timestamp_non_monotonic",
  ]),
  schemaVersion: z.string().min(1),
  producer: ProducerRefSchema,
  configHash: z.string().regex(/^[a-f0-9]{64}$/),
  evidenceRefs: z.array(z.string().min(1)),
  uncertainty: StructuralUncertaintySchema,
});
export type InteractionEpisode = z.infer<typeof InteractionEpisodeSchema>;

export const InteractionEvidenceEdgeSchema = z.object({
  id: z.string().min(1),
  fromId: z.string().min(1),
  fromType: z.enum(["turn", "temporal_session", "response_link", "interaction_episode"]),
  relation: z.enum(["derived_from", "member_of", "responds_to", "candidate_response_to"]),
  toId: z.string().min(1),
  toType: z.enum(["message", "turn", "temporal_session", "interaction_episode"]),
  producer: ProducerRefSchema,
  configHash: z.string().regex(/^[a-f0-9]{64}$/),
});
export type InteractionEvidenceEdge = z.infer<typeof InteractionEvidenceEdgeSchema>;

export const InteractionStructureSummarySchema = z.object({
  messageCount: z.number().int().nonnegative(),
  systemEventCount: z.number().int().nonnegative(),
  turnCount: z.number().int().nonnegative(),
  sessionCount: z.number().int().nonnegative(),
  responseLinkCount: z.number().int().nonnegative(),
  primaryResponseLinkCount: z.number().int().nonnegative(),
  secondaryResponseLinkCount: z.number().int().nonnegative(),
  episodeCount: z.number().int().nonnegative(),
  ambiguousTurnCount: z.number().int().nonnegative(),
  ambiguousSessionCount: z.number().int().nonnegative(),
  ambiguousEpisodeCount: z.number().int().nonnegative(),
});
export type InteractionStructureSummary = z.infer<typeof InteractionStructureSummarySchema>;

export const InteractionStructureResultSchema = z.object({
  schemaVersion: z.string().min(1),
  producerVersion: z.string().min(1),
  conversationId: z.string().min(1),
  config: ResolvedInteractionStructureConfigSchema,
  configHash: z.string().regex(/^[a-f0-9]{64}$/),
  turns: z.array(TurnSchema),
  sessions: z.array(TemporalSessionSchema),
  responseLinks: z.array(ResponseLinkSchema),
  episodes: z.array(InteractionEpisodeSchema),
  evidenceEdges: z.array(InteractionEvidenceEdgeSchema),
  summary: InteractionStructureSummarySchema,
});
export type InteractionStructureResult = z.infer<typeof InteractionStructureResultSchema>;
