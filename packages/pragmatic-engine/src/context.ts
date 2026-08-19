import type { PragmaticAnnotationInput, PragmaticModelInput, ResolvedPragmaticAnnotationConfig, EngineIndexes, ModelTurnContext } from './types.js';
import type { Turn } from '@pbm/interaction-structure';

export function buildIndexes(input: PragmaticAnnotationInput): EngineIndexes {
  const messages = new Map(input.records.filter((r) => r.type === 'message').map((m) => [m.id, m]));
  return {
    messages,
    turns: new Map(input.interaction.turns.map((t) => [t.id, t])),
    responseLinks: new Map(input.interaction.responseLinks.map((r) => [r.id, r])),
    episodes: new Map(input.interaction.episodes.map((e) => [e.id, e])),
    participants: new Map(input.participants.map((p) => [p.id, p])),
  };
}

function containingEpisode(turnId: string, input: PragmaticAnnotationInput) {
  return input.interaction.episodes.find((e) => e.turnIds.includes(turnId));
}

function containingSession(turnId: string, input: PragmaticAnnotationInput) {
  return input.interaction.sessions.find((s) => s.turnIds.includes(turnId));
}

function toModelTurn(turn: Turn, kind: ModelTurnContext['relativePosition'], indexes: EngineIndexes): ModelTurnContext {
  return {
    turnId: turn.id,
    participantId: turn.participantId,
    relativePosition: kind,
    messages: turn.messageIds.map((id) => {
      const m = indexes.messages.get(id);
      if (!m) throw new Error(`Missing message ${id} for turn ${turn.id}`);
      return { messageId: m.id, text: m.text };
    }),
  };
}

export function buildModelInput(
  targetTurn: Turn,
  input: PragmaticAnnotationInput,
  config: ResolvedPragmaticAnnotationConfig,
  indexes: EngineIndexes,
): PragmaticModelInput {
  const ordered = input.interaction.turns;
  const targetIndex = ordered.findIndex((t) => t.id === targetTurn.id);
  if (targetIndex < 0) throw new Error(`Target turn ${targetTurn.id} missing from interaction input.`);

  const episode = containingEpisode(targetTurn.id, input);
  const session = containingSession(targetTurn.id, input);
  const episodeIds = new Set(episode?.turnIds ?? [targetTurn.id]);
  const sessionIds = new Set(session?.turnIds ?? [targetTurn.id]);

  const previous: Turn[] = [];
  for (let i = targetIndex - 1; i >= 0 && previous.length < config.context.maxPreviousTurns; i -= 1) {
    const t = ordered[i];
    if (!t) continue;
    if (!episodeIds.has(t.id)) continue;
    if (config.context.stayWithinSession && !sessionIds.has(t.id)) continue;
    previous.unshift(t);
  }

  const following: Turn[] = [];
  if (config.mode === 'retrospective') {
    for (let i = targetIndex + 1; i < ordered.length && following.length < config.context.maxFollowingTurns; i += 1) {
      const t = ordered[i];
      if (!t) continue;
      if (!episodeIds.has(t.id)) continue;
      if (config.context.stayWithinSession && !sessionIds.has(t.id)) continue;
      following.push(t);
    }
  }

  const linkedTurns: Turn[] = [];
  const responseLinks = config.context.includeResponseLinkTargets
    ? input.interaction.responseLinks.filter((r) => r.fromTurnId === targetTurn.id)
    : [];
  for (const link of responseLinks) {
    if (linkedTurns.length >= config.context.maxLinkedTurns) break;
    const linked = indexes.turns.get(link.toTurnId);
    if (!linked) continue;
    if (config.context.stayWithinSession && !sessionIds.has(linked.id)) continue;
    if (config.mode === 'prospective' && ordered.findIndex((t) => t.id === linked.id) > targetIndex) continue;
    if (![...previous, targetTurn, ...following].some((t) => t.id === linked.id)) linkedTurns.push(linked);
  }

  const turns: ModelTurnContext[] = [
    ...previous.map((t) => toModelTurn(t, 'previous', indexes)),
    ...linkedTurns.map((t) => toModelTurn(t, 'linked', indexes)),
    toModelTurn(targetTurn, 'target', indexes),
    ...following.map((t) => toModelTurn(t, 'following', indexes)),
  ];

  return {
    conversationId: input.conversation.id,
    targetTurnId: targetTurn.id,
    mode: config.mode,
    turns,
    responseLinkCandidates: responseLinks.map((r) => ({
      responseLinkId: r.id,
      fromTurnId: r.fromTurnId,
      toTurnId: r.toTurnId,
      basis: r.basis,
      relation: r.relation,
    })),
    tasks: config.tasks,
  };
}
