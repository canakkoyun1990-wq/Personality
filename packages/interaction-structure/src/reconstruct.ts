import type { CanonicalRecord, Message, ProducerRef } from "@pbm/core-schema";
import { canonicalJson, sha256Hex, stableId } from "./hash.js";
import {
  INTERACTION_SCHEMA_VERSION,
  InteractionStructureInputSchema,
  InteractionStructureResultSchema,
  ResolvedInteractionStructureConfigSchema,
  type InteractionEpisode,
  type InteractionEvidenceEdge,
  type InteractionStructureInput,
  type InteractionStructureOptions,
  type InteractionStructureResult,
  type ResolvedInteractionStructureConfig,
  type ResponseLink,
  type StructuralUncertainty,
  type StructuralUncertaintyReason,
  type TemporalSession,
  type TimeRange,
  type Turn,
} from "./types.js";

export const INTERACTION_STRUCTURE_VERSION = "0.2.0" as const;

const PRODUCER: ProducerRef = {
  name: "interaction-structure",
  version: INTERACTION_STRUCTURE_VERSION,
};

const DEFAULT_CONFIG: ResolvedInteractionStructureConfig = {
  turn: { sameSpeakerGapMinutes: 5 },
  session: { gapThresholdMinutes: 120 },
  responseLinks: {
    directResponseWindowMinutes: 30,
    earlierCandidateWindowMinutes: 120,
    maxLookbackTurns: 12,
    maxSecondaryCandidates: 2,
    allowCrossSessionCandidates: false,
  },
  episodes: { gapThresholdMinutes: 30 },
};

interface TurnDraft {
  participantId: string;
  messages: Message[];
  boundaryStatus: Turn["boundaryStatus"];
  boundaryReason: Turn["boundaryReason"];
  uncertaintyReasons: StructuralUncertaintyReason[];
}

interface SessionDraft {
  turns: Turn[];
  boundaryStatus: TemporalSession["boundaryStatus"];
  boundaryReason: TemporalSession["boundaryReason"];
  uncertaintyReasons: StructuralUncertaintyReason[];
}

interface EpisodeDraft {
  sessionId: string;
  turns: Turn[];
  boundaryStatus: InteractionEpisode["boundaryStatus"];
  boundaryReason: InteractionEpisode["boundaryReason"];
  uncertaintyReasons: StructuralUncertaintyReason[];
}

function resolveConfig(options?: InteractionStructureOptions): ResolvedInteractionStructureConfig {
  const merged: ResolvedInteractionStructureConfig = {
    turn: { ...DEFAULT_CONFIG.turn, ...options?.turn },
    session: { ...DEFAULT_CONFIG.session, ...options?.session },
    responseLinks: { ...DEFAULT_CONFIG.responseLinks, ...options?.responseLinks },
    episodes: { ...DEFAULT_CONFIG.episodes, ...options?.episodes },
  };

  const config = ResolvedInteractionStructureConfigSchema.parse(merged);
  if (config.episodes.gapThresholdMinutes > config.session.gapThresholdMinutes) {
    throw new Error("episodes.gapThresholdMinutes must be <= session.gapThresholdMinutes");
  }
  return config;
}

function uncertainty(reasons: StructuralUncertaintyReason[]): StructuralUncertainty {
  const unique = [...new Set(reasons)];
  return {
    status: unique.some((reason) => reason !== "boundary_threshold_dependent")
      ? "ambiguous"
      : "resolved",
    reasons: unique,
  };
}

function parseLocalDateTime(value: string | null): number | null {
  if (!value) return null;
  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/u,
  );
  if (!match) return null;
  const [, y, mo, d, h, mi, s] = match;
  if (!y || !mo || !d || !h || !mi) return null;
  return Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s ?? 0));
}

function messageTimeMs(message: Message): number | null {
  if (message.timestamp.status !== "resolved") return null;
  return parseLocalDateTime(message.timestamp.localDateTime);
}

function turnStartMs(turn: Turn): number | null {
  return parseLocalDateTime(turn.timeRange.from);
}

function turnEndMs(turn: Turn): number | null {
  return parseLocalDateTime(turn.timeRange.to);
}

function gapMinutes(previousEndMs: number | null, nextStartMs: number | null): number | null {
  if (previousEndMs === null || nextStartMs === null) return null;
  return (nextStartMs - previousEndMs) / 60_000;
}

function rangeFromMessages(messages: readonly Message[]): TimeRange {
  const resolved = messages
    .map((message) =>
      message.timestamp.status === "resolved" ? message.timestamp.localDateTime : null,
    )
    .filter((value): value is string => value !== null);
  return {
    from: resolved[0] ?? null,
    to: resolved.at(-1) ?? null,
  };
}

function rangeFromTurns(turns: readonly Turn[]): TimeRange {
  const starts = turns.map((turn) => turn.timeRange.from).filter((value): value is string => value !== null);
  const ends = turns.map((turn) => turn.timeRange.to).filter((value): value is string => value !== null);
  return {
    from: starts[0] ?? null,
    to: ends.at(-1) ?? null,
  };
}

function validateSourceOrder(records: readonly CanonicalRecord[]): void {
  let previous = -1;
  const seen = new Set<number>();
  for (const record of records) {
    if (seen.has(record.sequenceIndex)) {
      throw new Error(`Duplicate sequenceIndex ${record.sequenceIndex}`);
    }
    if (record.sequenceIndex <= previous) {
      throw new Error("records must be supplied in strict source-order sequenceIndex order");
    }
    seen.add(record.sequenceIndex);
    previous = record.sequenceIndex;
  }
}

function buildTurns(
  records: readonly CanonicalRecord[],
  conversationId: string,
  config: ResolvedInteractionStructureConfig,
  configHash: string,
): Turn[] {
  const drafts: TurnDraft[] = [];
  let current: TurnDraft | null = null;
  let systemBarrierSinceLastMessage = false;

  function flush(): void {
    if (!current) return;
    drafts.push(current);
    current = null;
  }

  for (const record of records) {
    if (record.type === "system_event") {
      systemBarrierSinceLastMessage = true;
      continue;
    }

    const message = record;
    if (!current) {
      const previousDraft = drafts.at(-1);
      current = {
        participantId: message.participantId,
        messages: [message],
        boundaryStatus: previousDraft ? "resolved" : "resolved",
        boundaryReason: previousDraft ? "system_event_barrier" : "conversation_start",
        uncertaintyReasons: ["boundary_threshold_dependent"],
      };
      systemBarrierSinceLastMessage = false;
      continue;
    }

    const lastMessage = current.messages.at(-1)!;
    if (systemBarrierSinceLastMessage) {
      flush();
      current = {
        participantId: message.participantId,
        messages: [message],
        boundaryStatus: "resolved",
        boundaryReason: "system_event_barrier",
        uncertaintyReasons: ["boundary_threshold_dependent"],
      };
      systemBarrierSinceLastMessage = false;
      continue;
    }

    if (message.participantId !== current.participantId) {
      flush();
      current = {
        participantId: message.participantId,
        messages: [message],
        boundaryStatus: "resolved",
        boundaryReason: "speaker_change",
        uncertaintyReasons: [],
      };
      continue;
    }

    const previousMs = messageTimeMs(lastMessage);
    const nextMs = messageTimeMs(message);
    const gap = gapMinutes(previousMs, nextMs);

    if (gap === null) {
      flush();
      current = {
        participantId: message.participantId,
        messages: [message],
        boundaryStatus: "ambiguous",
        boundaryReason: "timestamp_unresolved",
        uncertaintyReasons: ["timestamp_unresolved"],
      };
      continue;
    }

    if (gap < 0) {
      flush();
      current = {
        participantId: message.participantId,
        messages: [message],
        boundaryStatus: "ambiguous",
        boundaryReason: "timestamp_non_monotonic",
        uncertaintyReasons: ["timestamp_non_monotonic"],
      };
      continue;
    }

    if (gap > config.turn.sameSpeakerGapMinutes) {
      flush();
      current = {
        participantId: message.participantId,
        messages: [message],
        boundaryStatus: "resolved",
        boundaryReason: "gap_exceeded",
        uncertaintyReasons: ["boundary_threshold_dependent"],
      };
      continue;
    }

    current.messages.push(message);
  }
  flush();

  return drafts.map((draft) => {
    const messageIds = draft.messages.map((message) => message.id);
    return {
      id: stableId("turn_", "turn:v1", [conversationId, ...messageIds, configHash]),
      conversationId,
      participantId: draft.participantId,
      messageIds,
      sequenceRange: {
        from: draft.messages[0]!.sequenceIndex,
        to: draft.messages.at(-1)!.sequenceIndex,
      },
      timeRange: rangeFromMessages(draft.messages),
      boundaryStatus: draft.boundaryStatus,
      boundaryReason: draft.boundaryReason,
      schemaVersion: INTERACTION_SCHEMA_VERSION,
      producer: PRODUCER,
      configHash,
      uncertainty: uncertainty(draft.uncertaintyReasons),
    } satisfies Turn;
  });
}

function buildSessions(
  turns: readonly Turn[],
  conversationId: string,
  config: ResolvedInteractionStructureConfig,
  configHash: string,
): TemporalSession[] {
  if (turns.length === 0) return [];
  const drafts: SessionDraft[] = [];
  let current: SessionDraft = {
    turns: [turns[0]!],
    boundaryStatus: "resolved",
    boundaryReason: "conversation_start",
    uncertaintyReasons: ["boundary_threshold_dependent"],
  };

  for (let i = 1; i < turns.length; i += 1) {
    const previous = turns[i - 1]!;
    const next = turns[i]!;
    const gap = gapMinutes(turnEndMs(previous), turnStartMs(next));

    if (gap === null) {
      drafts.push(current);
      current = {
        turns: [next],
        boundaryStatus: "ambiguous",
        boundaryReason: "timestamp_unresolved",
        uncertaintyReasons: ["timestamp_unresolved"],
      };
      continue;
    }

    if (gap < 0) {
      drafts.push(current);
      current = {
        turns: [next],
        boundaryStatus: "ambiguous",
        boundaryReason: "timestamp_non_monotonic",
        uncertaintyReasons: ["timestamp_non_monotonic"],
      };
      continue;
    }

    if (gap > config.session.gapThresholdMinutes) {
      drafts.push(current);
      current = {
        turns: [next],
        boundaryStatus: "resolved",
        boundaryReason: "gap_exceeded",
        uncertaintyReasons: ["boundary_threshold_dependent"],
      };
      continue;
    }

    current.turns.push(next);
  }
  drafts.push(current);

  return drafts.map((draft) => {
    const turnIds = draft.turns.map((turn) => turn.id);
    return {
      id: stableId("ses_", "session:v1", [conversationId, ...turnIds, configHash]),
      conversationId,
      turnIds,
      gapThresholdMinutes: config.session.gapThresholdMinutes,
      timeRange: rangeFromTurns(draft.turns),
      boundaryStatus: draft.boundaryStatus,
      boundaryReason: draft.boundaryReason,
      schemaVersion: INTERACTION_SCHEMA_VERSION,
      producer: PRODUCER,
      configHash,
      uncertainty: uncertainty(draft.uncertaintyReasons),
    } satisfies TemporalSession;
  });
}

function buildTurnSessionMap(sessions: readonly TemporalSession[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const session of sessions) {
    for (const turnId of session.turnIds) map.set(turnId, session.id);
  }
  return map;
}

function makeResponseLink(
  conversationId: string,
  from: Turn,
  to: Turn,
  basis: ResponseLink["basis"],
  relation: ResponseLink["relation"],
  rank: number,
  configHash: string,
  reasons: StructuralUncertaintyReason[],
): ResponseLink {
  return {
    id: stableId("rsp_", "response-link:v1", [from.id, to.id, basis, String(rank), configHash]),
    conversationId,
    fromTurnId: from.id,
    toTurnId: to.id,
    relation,
    status: "inferred",
    basis,
    rank,
    calibrationStatus: "not_applicable",
    schemaVersion: INTERACTION_SCHEMA_VERSION,
    producer: PRODUCER,
    configHash,
    evidenceRefs: [from.id, to.id],
    uncertainty: uncertainty(reasons),
  };
}

function buildResponseLinks(
  turns: readonly Turn[],
  sessions: readonly TemporalSession[],
  conversationId: string,
  config: ResolvedInteractionStructureConfig,
  configHash: string,
): ResponseLink[] {
  const sessionByTurn = buildTurnSessionMap(sessions);
  const sessionIndexById = new Map(sessions.map((session, index) => [session.id, index] as const));
  const links: ResponseLink[] = [];

  for (let i = 0; i < turns.length; i += 1) {
    const from = turns[i]!;
    const fromSession = sessionByTurn.get(from.id);
    const candidates: ResponseLink[] = [];
    const previous = i > 0 ? turns[i - 1]! : null;

    if (previous && previous.participantId !== from.participantId) {
      const sameSession = sessionByTurn.get(previous.id) === fromSession;
      const gap = gapMinutes(turnEndMs(previous), turnStartMs(from));
      if (
        sameSession &&
        gap !== null &&
        gap >= 0 &&
        gap <= config.responseLinks.directResponseWindowMinutes
      ) {
        candidates.push(
          makeResponseLink(
            conversationId,
            from,
            previous,
            "adjacency",
            "responds_to",
            1,
            configHash,
            [],
          ),
        );
      } else if (
        !sameSession &&
        config.responseLinks.allowCrossSessionCandidates &&
        gap !== null &&
        gap >= 0 &&
        gap <= config.responseLinks.earlierCandidateWindowMinutes
      ) {
        candidates.push(
          makeResponseLink(
            conversationId,
            from,
            previous,
            "cross_session_recency",
            "unknown",
            2,
            configHash,
            ["cross_session_candidate"],
          ),
        );
      }
    }

    let secondaryCount = 0;
    const lowerBound = Math.max(0, i - config.responseLinks.maxLookbackTurns);
    for (let j = i - 2; j >= lowerBound; j -= 1) {
      if (secondaryCount >= config.responseLinks.maxSecondaryCandidates) break;
      const to = turns[j]!;
      if (to.participantId === from.participantId) continue;
      if (candidates.some((candidate) => candidate.toTurnId === to.id)) continue;

      const toSession = sessionByTurn.get(to.id);
      const sameSession = toSession === fromSession;
      if (!sameSession) {
        if (!config.responseLinks.allowCrossSessionCandidates) continue;
        const fromSessionIndex = fromSession ? sessionIndexById.get(fromSession) : undefined;
        const toSessionIndex = toSession ? sessionIndexById.get(toSession) : undefined;
        if (
          fromSessionIndex === undefined ||
          toSessionIndex === undefined ||
          toSessionIndex !== fromSessionIndex - 1
        ) {
          continue;
        }
      }

      const gap = gapMinutes(turnEndMs(to), turnStartMs(from));
      if (gap === null || gap < 0 || gap > config.responseLinks.earlierCandidateWindowMinutes) continue;

      const basis: ResponseLink["basis"] = sameSession
        ? "recency_candidate"
        : "cross_session_recency";
      const reasons: StructuralUncertaintyReason[] = sameSession ? [] : ["cross_session_candidate"];
      candidates.push(
        makeResponseLink(
          conversationId,
          from,
          to,
          basis,
          "unknown",
          2 + secondaryCount,
          configHash,
          reasons,
        ),
      );
      secondaryCount += 1;
    }

    if (candidates.length > 1) {
      for (const candidate of candidates) {
        candidate.uncertainty = uncertainty([
          ...candidate.uncertainty.reasons,
          "multiple_response_candidates",
        ]);
      }
    }

    links.push(...candidates);
  }

  return links;
}

function buildEpisodes(
  sessions: readonly TemporalSession[],
  turns: readonly Turn[],
  responseLinks: readonly ResponseLink[],
  conversationId: string,
  config: ResolvedInteractionStructureConfig,
  configHash: string,
): InteractionEpisode[] {
  const turnById = new Map(turns.map((turn) => [turn.id, turn] as const));
  const episodes: InteractionEpisode[] = [];

  for (const session of sessions) {
    const sessionTurns = session.turnIds.map((id) => turnById.get(id)!).filter(Boolean);
    if (sessionTurns.length === 0) continue;

    const drafts: EpisodeDraft[] = [];
    let current: EpisodeDraft = {
      sessionId: session.id,
      turns: [sessionTurns[0]!],
      boundaryStatus: "resolved",
      boundaryReason: "session_start",
      uncertaintyReasons: ["boundary_threshold_dependent"],
    };

    for (let i = 1; i < sessionTurns.length; i += 1) {
      const previous = sessionTurns[i - 1]!;
      const next = sessionTurns[i]!;
      const gap = gapMinutes(turnEndMs(previous), turnStartMs(next));

      if (gap === null) {
        drafts.push(current);
        current = {
          sessionId: session.id,
          turns: [next],
          boundaryStatus: "ambiguous",
          boundaryReason: "timestamp_unresolved",
          uncertaintyReasons: ["timestamp_unresolved"],
        };
        continue;
      }

      if (gap < 0) {
        drafts.push(current);
        current = {
          sessionId: session.id,
          turns: [next],
          boundaryStatus: "ambiguous",
          boundaryReason: "timestamp_non_monotonic",
          uncertaintyReasons: ["timestamp_non_monotonic"],
        };
        continue;
      }

      if (gap > config.episodes.gapThresholdMinutes) {
        drafts.push(current);
        current = {
          sessionId: session.id,
          turns: [next],
          boundaryStatus: "resolved",
          boundaryReason: "gap_exceeded",
          uncertaintyReasons: ["boundary_threshold_dependent"],
        };
        continue;
      }

      current.turns.push(next);
    }
    drafts.push(current);

    for (const draft of drafts) {
      const turnIds = draft.turns.map((turn) => turn.id);
      const turnSet = new Set(turnIds);
      const internalLinks = responseLinks.filter(
        (link) => turnSet.has(link.fromTurnId) && turnSet.has(link.toTurnId),
      );
      const id = stableId("ep_", "interaction-episode:v1", [
        draft.sessionId,
        ...turnIds,
        configHash,
      ]);
      episodes.push({
        id,
        conversationId,
        sessionId: draft.sessionId,
        turnIds,
        responseLinkIds: internalLinks.map((link) => link.id),
        timeRange: rangeFromTurns(draft.turns),
        boundaryStatus: draft.boundaryStatus,
        boundaryReason: draft.boundaryReason,
        schemaVersion: INTERACTION_SCHEMA_VERSION,
        producer: PRODUCER,
        configHash,
        evidenceRefs: [...turnIds, ...internalLinks.map((link) => link.id)],
        uncertainty: uncertainty(draft.uncertaintyReasons),
      });
    }
  }

  return episodes;
}

function edgeId(
  fromId: string,
  relation: InteractionEvidenceEdge["relation"],
  toId: string,
  configHash: string,
): string {
  return stableId("edge_", "interaction-edge:v1", [fromId, relation, toId, configHash]);
}

function buildEvidenceEdges(
  turns: readonly Turn[],
  sessions: readonly TemporalSession[],
  responseLinks: readonly ResponseLink[],
  episodes: readonly InteractionEpisode[],
  configHash: string,
): InteractionEvidenceEdge[] {
  const edges: InteractionEvidenceEdge[] = [];

  for (const turn of turns) {
    for (const messageId of turn.messageIds) {
      edges.push({
        id: edgeId(turn.id, "derived_from", messageId, configHash),
        fromId: turn.id,
        fromType: "turn",
        relation: "derived_from",
        toId: messageId,
        toType: "message",
        producer: PRODUCER,
        configHash,
      });
    }
  }

  for (const session of sessions) {
    for (const turnId of session.turnIds) {
      edges.push({
        id: edgeId(turnId, "member_of", session.id, configHash),
        fromId: turnId,
        fromType: "turn",
        relation: "member_of",
        toId: session.id,
        toType: "temporal_session",
        producer: PRODUCER,
        configHash,
      });
    }
  }

  for (const episode of episodes) {
    for (const turnId of episode.turnIds) {
      edges.push({
        id: edgeId(turnId, "member_of", episode.id, configHash),
        fromId: turnId,
        fromType: "turn",
        relation: "member_of",
        toId: episode.id,
        toType: "interaction_episode",
        producer: PRODUCER,
        configHash,
      });
    }
  }

  for (const link of responseLinks) {
    const relation: InteractionEvidenceEdge["relation"] =
      link.basis === "adjacency" ? "responds_to" : "candidate_response_to";
    edges.push({
      id: edgeId(link.id, relation, link.toTurnId, configHash),
      fromId: link.id,
      fromType: "response_link",
      relation,
      toId: link.toTurnId,
      toType: "turn",
      producer: PRODUCER,
      configHash,
    });
  }

  return edges;
}

function validateOutputInvariants(result: InteractionStructureResult, input: InteractionStructureInput): void {
  const messageIds = input.records
    .filter((record): record is Message => record.type === "message")
    .map((message) => message.id);
  const turnMessageIds = result.turns.flatMap((turn) => turn.messageIds);
  const turnMessageSet = new Set(turnMessageIds);
  if (turnMessageIds.length !== messageIds.length || turnMessageSet.size !== messageIds.length) {
    throw new Error("Every message must belong to exactly one turn");
  }
  for (const messageId of messageIds) {
    if (!turnMessageSet.has(messageId)) throw new Error(`Message ${messageId} missing from turns`);
  }

  const turnIds = new Set(result.turns.map((turn) => turn.id));
  const sessionMembership = new Map<string, number>();
  for (const session of result.sessions) {
    for (const turnId of session.turnIds) {
      sessionMembership.set(turnId, (sessionMembership.get(turnId) ?? 0) + 1);
    }
  }
  const episodeMembership = new Map<string, number>();
  for (const episode of result.episodes) {
    for (const turnId of episode.turnIds) {
      episodeMembership.set(turnId, (episodeMembership.get(turnId) ?? 0) + 1);
    }
  }
  for (const turnId of turnIds) {
    if (sessionMembership.get(turnId) !== 1) throw new Error(`Turn ${turnId} must belong to one session`);
    if (episodeMembership.get(turnId) !== 1) throw new Error(`Turn ${turnId} must belong to one episode`);
  }

  for (const link of result.responseLinks) {
    if (!turnIds.has(link.fromTurnId) || !turnIds.has(link.toTurnId)) {
      throw new Error("ResponseLink references unknown turn");
    }
    if (link.fromTurnId === link.toTurnId) throw new Error("ResponseLink cannot self-reference");
  }
}

export function reconstructInteractionStructure(
  inputValue: InteractionStructureInput,
  options?: InteractionStructureOptions,
): InteractionStructureResult {
  const input = InteractionStructureInputSchema.parse(inputValue);
  validateSourceOrder(input.records);
  const config = resolveConfig(options);
  const configHash = sha256Hex(canonicalJson(config));

  const turns = buildTurns(input.records, input.conversation.id, config, configHash);
  const sessions = buildSessions(turns, input.conversation.id, config, configHash);
  const responseLinks = buildResponseLinks(
    turns,
    sessions,
    input.conversation.id,
    config,
    configHash,
  );
  const episodes = buildEpisodes(
    sessions,
    turns,
    responseLinks,
    input.conversation.id,
    config,
    configHash,
  );
  const evidenceEdges = buildEvidenceEdges(turns, sessions, responseLinks, episodes, configHash);

  const result: InteractionStructureResult = {
    schemaVersion: INTERACTION_SCHEMA_VERSION,
    producerVersion: INTERACTION_STRUCTURE_VERSION,
    conversationId: input.conversation.id,
    config,
    configHash,
    turns,
    sessions,
    responseLinks,
    episodes,
    evidenceEdges,
    summary: {
      messageCount: input.records.filter((record) => record.type === "message").length,
      systemEventCount: input.records.filter((record) => record.type === "system_event").length,
      turnCount: turns.length,
      sessionCount: sessions.length,
      responseLinkCount: responseLinks.length,
      primaryResponseLinkCount: responseLinks.filter((link) => link.basis === "adjacency").length,
      secondaryResponseLinkCount: responseLinks.filter((link) => link.basis !== "adjacency").length,
      episodeCount: episodes.length,
      ambiguousTurnCount: turns.filter((turn) => turn.boundaryStatus === "ambiguous").length,
      ambiguousSessionCount: sessions.filter((session) => session.boundaryStatus === "ambiguous").length,
      ambiguousEpisodeCount: episodes.filter((episode) => episode.boundaryStatus === "ambiguous").length,
    },
  };

  validateOutputInvariants(result, input);
  return InteractionStructureResultSchema.parse(result);
}
