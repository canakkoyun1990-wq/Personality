import { createHash } from "node:crypto";

export const CANONICAL_PATTERNS = [
  "responsivity",
  "reciprocity",
  "conversation_initiation_tendency",
  "repair_initiation_tendency",
  "conflict_avoidance",
  "reassurance_seeking_tendency",
  "self_disclosure_tendency",
  "directness_tendency",
  "boundary_setting_tendency",
  "withdrawal_tendency",
];

function subjectId(...parts) {
  return `subject_${createHash("sha256").update(parts.join("\0")).digest("hex").slice(0, 24)}`;
}

function compactDistribution(value, context) {
  return {
    denominatorType: value.denominatorType,
    presentOpportunityCount: value.presentOpportunityCount,
    eligibleCount: value.eligibleCount,
    supportingCount: value.supportingCount,
    counterevidenceCount: value.counterevidenceCount,
    ambiguousCount: value.ambiguousCount,
    excludedCount: value.excludedCount,
    supportRate: value.supportRate,
    counterevidenceRate: value.counterevidenceRate,
    byConversation: value.byConversation.map((row) => ({ ...row, label: context.conversationLabels.get(row.key) ?? "Imported chat" })),
    byDyad: value.byDyad.map((row) => ({ ...row, label: context.subjectLabels.get(row.key) ?? "Relationship" })),
    byRelationshipType: value.byRelationshipType.map((row) => ({ ...row, label: row.key.replaceAll("_", " ") })),
    byEventFamily: value.byEventFamily,
    byTime: value.byTime,
    directional: value.directional,
    absoluteDirectionalRateDifference: value.absoluteDirectionalRateDifference,
  };
}

function scopeLabel(pattern, context) {
  if (pattern.scopeLevel === "focal_general") return "Across relationships";
  if (pattern.scopeLevel === "relationship_type") return pattern.relationshipType ? pattern.relationshipType.replaceAll("_", " ") : "Relationship type";
  if (pattern.scopeLevel === "dyad") return context.subjectLabels.get(pattern.counterpartSubjectId) ?? "One relationship";
  const conversation = pattern.conversationIds[0];
  return context.conversationLabels.get(conversation) ?? "One chat";
}

function compactPattern(pattern, context) {
  return {
    id: pattern.id,
    patternType: pattern.patternType,
    scopeLevel: pattern.scopeLevel,
    scopeLabel: scopeLabel(pattern, context),
    relationshipType: pattern.relationshipType,
    conversationCount: pattern.conversationIds.length,
    relationshipCount: pattern.relationshipIds.length,
    distribution: compactDistribution(pattern.distribution, context),
    evidenceBalance: pattern.evidenceBalance,
    sufficiency: pattern.sufficiency,
    temporalProfile: pattern.temporalProfile,
    uncertainty: pattern.uncertainty,
    evidenceScope: pattern.evidenceScope,
    alternativeHypotheses: pattern.alternativeHypotheses,
    comparison: pattern.comparison ?? null,
    producer: pattern.producer,
  };
}

function chooseDefaultPattern(patterns) {
  if (!patterns.length) return null;
  const scopeRank = new Map([["focal_general", 0], ["dyad", 1], ["relationship_type", 2], ["conversation", 3]]);
  return [...patterns].sort((a, b) => {
    const rank = (scopeRank.get(a.scopeLevel) ?? 99) - (scopeRank.get(b.scopeLevel) ?? 99);
    if (rank) return rank;
    const sufficient = { adequate: 0, provisional: 1, insufficient: 2 };
    const s = (sufficient[a.sufficiency.overall] ?? 9) - (sufficient[b.sufficiency.overall] ?? 9);
    if (s) return s;
    return (b.distribution.eligibleCount ?? 0) - (a.distribution.eligibleCount ?? 0);
  })[0];
}

function selectedEventFamilies(event) {
  if (!event) return [];
  return event.familyCandidates.filter((candidate) => candidate.selectionStatus === "selected").map((candidate) => candidate.family);
}

function candidateEventFamilies(event) {
  if (!event) return [];
  return event.familyCandidates.map((candidate) => ({ family: candidate.family, selectionStatus: candidate.selectionStatus }));
}

function annotationTargetTurnIds(annotation) {
  if (!annotation?.target) return [];
  if (annotation.target.kind === "turn") return [annotation.target.turnId];
  if (annotation.target.kind === "span") return [annotation.target.turnId];
  return [];
}

function compactPragmaticAnnotation(annotation, participantLabels) {
  const base = {
    id: annotation.id,
    type: annotation.type,
    uncertainty: annotation.uncertainty,
  };
  if (annotation.type === "communicative_act") {
    return { ...base, values: annotation.candidates.filter((candidate) => candidate.selectionStatus !== "rejected").map((candidate) => ({ value: candidate.act, status: candidate.selectionStatus })) };
  }
  if (annotation.type === "pragmatic_interpretation") {
    return { ...base, values: annotation.candidates.filter((candidate) => candidate.selectionStatus !== "rejected").map((candidate) => ({ value: candidate.interpretation, status: candidate.selectionStatus })) };
  }
  if (annotation.type === "pragmatic_modifier") return { ...base, modifier: annotation.modifier, value: annotation.value };
  if (annotation.type === "addressee") return { ...base, targetType: annotation.targetType, participants: annotation.participantIds.map((id) => participantLabels.get(id) ?? "Participant"), basis: annotation.basis };
  if (annotation.type === "response_function") {
    return { ...base, values: annotation.candidates.filter((candidate) => candidate.selectionStatus !== "rejected").map((candidate) => ({ value: candidate.responseFunction, status: candidate.selectionStatus })) };
  }
  return base;
}

function findAnnotation(pragmatic, id) {
  if (!pragmatic) return null;
  for (const list of [pragmatic.communicativeActs, pragmatic.interpretations, pragmatic.modifiers, pragmatic.addressees, pragmatic.responseFunctions]) {
    const found = list?.find((item) => item.id === id);
    if (found) return found;
  }
  return null;
}

export class InsightService {
  constructor({ store }) {
    if (!store) throw new Error("InsightService requires a store");
    this.store = store;
  }

  dashboard(projectId) {
    const context = this.#loadContext(projectId);
    if (!context) return { status: "not_ready", projectId, runId: null, patterns: [], catalog: CANONICAL_PATTERNS };
    const grouped = CANONICAL_PATTERNS.map((patternType) => {
      const all = context.patternResult.patterns.filter((pattern) => pattern.patternType === patternType);
      const selected = chooseDefaultPattern(all);
      return {
        patternType,
        selectedPatternId: selected?.id ?? null,
        scopes: all.map((pattern) => compactPattern(pattern, context)),
      };
    });
    return {
      status: "ready",
      projectId,
      runId: context.runId,
      generatedFromRunStatus: context.run.status,
      producerVersion: context.patternResult.producerVersion,
      summary: context.patternResult.summary,
      catalog: CANONICAL_PATTERNS,
      patterns: grouped,
    };
  }

  patternDetail(projectId, patternId) {
    const context = this.#requireContext(projectId);
    const pattern = context.patternResult.patterns.find((item) => item.id === patternId);
    if (!pattern) throw new Error("Pattern not found in latest completed pattern run");
    const feedback = this.store.listEvidenceReviewFeedback({ projectId, runId: context.runId, patternId });
    const feedbackCounts = new Map();
    for (const item of feedback) feedbackCounts.set(item.evidenceItemId, (feedbackCounts.get(item.evidenceItemId) ?? 0) + 1);
    return {
      runId: context.runId,
      pattern: compactPattern(pattern, context),
      evidence: pattern.evidenceItems.map((item) => ({
        id: item.id,
        role: item.role,
        rationaleCode: item.rationaleCode,
        sourceType: item.sourceType,
        time: item.time,
        eventFamilies: item.eventFamilies,
        relationshipType: item.relationshipType,
        relationshipLabel: item.counterpartSubjectId ? context.subjectLabels.get(item.counterpartSubjectId) ?? null : null,
        actorLabel: item.actorSubjectId ? context.subjectLabels.get(item.actorSubjectId) ?? null : null,
        feedbackCount: feedbackCounts.get(item.id) ?? 0,
      })),
      feedbackCount: feedback.length,
    };
  }

  evidenceDetail(projectId, patternId, evidenceItemId) {
    const context = this.#requireContext(projectId);
    const pattern = context.patternResult.patterns.find((item) => item.id === patternId);
    if (!pattern) throw new Error("Pattern not found in latest completed pattern run");
    const evidence = pattern.evidenceItems.find((item) => item.id === evidenceItemId);
    if (!evidence) throw new Error("Evidence item is not part of this pattern");
    const dataset = context.datasets.get(evidence.conversationId);
    if (!dataset) throw new Error("Lower-layer dataset for evidence item is unavailable");

    let source = null;
    let event = null;
    let turnIds = [];
    let directMessageIds = [];
    if (evidence.sourceType === "behavior_observation") {
      source = dataset.semanticBehavior?.observations.find((item) => item.id === evidence.sourceRef) ?? null;
      event = source ? dataset.semanticBehavior?.events.find((item) => item.id === source.socialEventId) ?? null : null;
      turnIds = event?.turnIds ?? [];
    } else if (evidence.sourceType === "behavior_opportunity") {
      source = dataset.semanticBehavior?.opportunities.find((item) => item.id === evidence.sourceRef) ?? null;
      event = source ? dataset.semanticBehavior?.events.find((item) => item.id === source.socialEventId) ?? null : null;
      turnIds = event?.turnIds ?? [];
    } else if (evidence.sourceType === "temporal_session") {
      source = dataset.interaction?.sessions.find((item) => item.id === evidence.sourceRef) ?? null;
      turnIds = source?.turnIds ?? [];
    } else if (evidence.sourceType === "pragmatic_modifier") {
      source = dataset.pragmatic?.modifiers.find((item) => item.id === evidence.sourceRef) ?? null;
      turnIds = source ? annotationTargetTurnIds(source) : [];
      if (source?.target?.kind === "message") directMessageIds = [source.target.messageId];
      event = dataset.semanticBehavior?.events.find((item) => item.pragmaticAnnotationIds.includes(evidence.sourceRef)) ?? null;
      if (!turnIds.length && event) turnIds = event.turnIds;
    }

    const turnMap = new Map((dataset.interaction?.turns ?? []).map((turn) => [turn.id, turn]));
    const messageMap = new Map(dataset.parserResult.records.filter((record) => record.type === "message").map((message) => [message.id, message]));
    const orderedTurns = [...new Set(turnIds)].map((id) => turnMap.get(id)).filter(Boolean).sort((a, b) => a.sequenceRange.from - b.sequenceRange.from);
    const messages = [];
    for (const turn of orderedTurns) {
      for (const messageId of turn.messageIds) {
        const message = messageMap.get(messageId);
        if (message) messages.push(message);
      }
    }
    for (const messageId of directMessageIds) {
      const message = messageMap.get(messageId);
      if (message && !messages.some((item) => item.id === message.id)) messages.push(message);
    }
    messages.sort((a, b) => a.sequenceIndex - b.sequenceIndex);

    const relevantPragmatics = [];
    if (dataset.pragmatic) {
      const all = [
        ...dataset.pragmatic.communicativeActs,
        ...dataset.pragmatic.interpretations,
        ...dataset.pragmatic.modifiers,
        ...dataset.pragmatic.addressees,
        ...dataset.pragmatic.responseFunctions,
      ];
      const turnSet = new Set(turnIds);
      const eventAnnotationSet = new Set(event?.pragmaticAnnotationIds ?? []);
      for (const annotation of all) {
        const targetTurnMatch = annotationTargetTurnIds(annotation).some((id) => turnSet.has(id));
        const directMatch = eventAnnotationSet.has(annotation.id) || annotation.id === evidence.sourceRef;
        if (targetTurnMatch || directMatch) relevantPragmatics.push(compactPragmaticAnnotation(annotation, dataset.participantLabels));
      }
    }

    const sourceSummary = this.#sourceSummary(source, evidence.sourceType, dataset);
    const feedback = this.store.listEvidenceReviewFeedback({ projectId, runId: context.runId, patternId, evidenceItemId });
    return {
      runId: context.runId,
      pattern: compactPattern(pattern, context),
      evidence: {
        id: evidence.id,
        role: evidence.role,
        rationaleCode: evidence.rationaleCode,
        sourceType: evidence.sourceType,
        time: evidence.time,
        eventFamilies: evidence.eventFamilies,
        relationshipType: evidence.relationshipType,
        relationshipLabel: evidence.counterpartSubjectId ? context.subjectLabels.get(evidence.counterpartSubjectId) ?? null : null,
        actorLabel: evidence.actorSubjectId ? context.subjectLabels.get(evidence.actorSubjectId) ?? null : null,
      },
      source: sourceSummary,
      event: event ? {
        id: event.id,
        selectedFamilies: selectedEventFamilies(event),
        familyCandidates: candidateEventFamilies(event),
        timeRange: event.timeRange,
        uncertainty: event.uncertainty,
      } : null,
      pragmatics: relevantPragmatics.slice(0, 40),
      chat: {
        fileName: dataset.importItem.fileName,
        relationshipType: dataset.importItem.relationshipType,
        turns: orderedTurns.map((turn) => ({
          id: turn.id,
          participantLabel: dataset.participantLabels.get(turn.participantId) ?? "Participant",
          isFocal: turn.participantId === dataset.importItem.focalParticipantId,
          timeRange: turn.timeRange,
          uncertainty: turn.uncertainty,
          messages: turn.messageIds.map((id) => messageMap.get(id)).filter(Boolean).map((message) => this.#messageDto(message, dataset)),
        })),
        ungroupedMessages: messages.filter((message) => !orderedTurns.some((turn) => turn.messageIds.includes(message.id))).map((message) => this.#messageDto(message, dataset)),
      },
      provenance: {
        patternProducer: pattern.producer,
        semanticModel: dataset.semanticBehavior?.run?.model ?? null,
        pragmaticModel: dataset.pragmatic?.run?.model ?? null,
        evidenceScopeId: evidence.evidenceScopeId,
        sourceRef: evidence.sourceRef,
      },
      feedback,
    };
  }

  saveEvidenceFeedback(projectId, patternId, evidenceItemId, payload) {
    const context = this.#requireContext(projectId);
    const pattern = context.patternResult.patterns.find((item) => item.id === patternId);
    if (!pattern) throw new Error("Pattern not found in latest completed pattern run");
    if (!pattern.evidenceItems.some((item) => item.id === evidenceItemId)) throw new Error("Evidence item is not part of this pattern");
    return this.store.saveEvidenceReviewFeedback({
      projectId,
      runId: context.runId,
      patternId,
      evidenceItemId,
      feedbackKind: payload.feedbackKind,
      note: payload.note ?? "",
    });
  }

  #messageDto(message, dataset) {
    return {
      id: message.id,
      sequenceIndex: message.sequenceIndex,
      participantLabel: dataset.participantLabels.get(message.participantId) ?? message.senderRaw ?? "Participant",
      isFocal: message.participantId === dataset.importItem.focalParticipantId,
      text: message.text,
      timestamp: {
        raw: message.timestamp.raw,
        status: message.timestamp.status,
        localDateTime: message.timestamp.localDateTime,
      },
    };
  }

  #sourceSummary(source, sourceType, dataset) {
    if (!source) return null;
    if (sourceType === "behavior_observation") {
      return {
        type: sourceType,
        behaviorType: source.behaviorType,
        occurrence: source.occurrence,
        actorLabel: dataset.participantLabels.get(source.actorId) ?? "Participant",
        targetLabels: source.targetIds.map((id) => dataset.participantLabels.get(id) ?? "Participant"),
        targetStatus: source.targetStatus,
        uncertainty: source.uncertainty,
      };
    }
    if (sourceType === "behavior_opportunity") {
      const observations = source.observedBehaviorIds.map((id) => dataset.semanticBehavior?.observations.find((item) => item.id === id)).filter(Boolean);
      return {
        type: sourceType,
        opportunityType: source.opportunityType,
        status: source.status,
        outcomeStatus: source.outcomeStatus,
        observedBehaviors: observations.map((item) => item.behaviorType),
        actorLabel: dataset.participantLabels.get(source.actorId) ?? "Participant",
        targetLabels: source.targetIds.map((id) => dataset.participantLabels.get(id) ?? "Participant"),
        uncertainty: source.uncertainty,
      };
    }
    if (sourceType === "temporal_session") {
      return { type: sourceType, timeRange: source.timeRange, boundaryStatus: source.boundaryStatus, boundaryReason: source.boundaryReason, uncertainty: source.uncertainty };
    }
    if (sourceType === "pragmatic_modifier") {
      return { type: sourceType, modifier: source.modifier, value: source.value, uncertainty: source.uncertainty };
    }
    return { type: sourceType };
  }

  #requireContext(projectId) {
    const context = this.#loadContext(projectId);
    if (!context) throw new Error("No completed V0.5 pattern run exists for this project");
    return context;
  }

  #loadContext(projectId) {
    const project = this.store.getProject(projectId);
    if (!project) throw new Error("Project not found");
    const patternRef = this.store.getLatestPatternArtifactRef(projectId);
    if (!patternRef) return null;
    const wrapper = this.store.readArtifactRelative(patternRef.artifactRelPath);
    const patternResult = wrapper.patterns;
    if (!patternResult?.patterns) throw new Error("Pattern artifact is malformed");
    const run = this.store.getAnalysisRun(patternRef.runId);
    if (!run) throw new Error("Analysis run for pattern artifact not found");

    const imports = this.store.listImportsForAnalysis(projectId);
    const datasets = new Map();
    const subjectLabels = new Map([[wrapper.focalSubjectId, "You"]]);
    const conversationLabels = new Map();
    for (const importItem of imports) {
      const parserArtifact = this.store.loadParserArtifact(importItem.id);
      const parserResult = parserArtifact.parserResult;
      if (!parserResult?.conversation) continue;
      conversationLabels.set(parserResult.conversation.id, importItem.fileName || "Imported chat");
      const participantLabels = new Map(parserResult.participants.map((participant) => [participant.id, participant.displayName]));
      const focal = parserResult.participants.find((participant) => participant.id === importItem.focalParticipantId);
      if (focal) participantLabels.set(focal.id, `${focal.displayName} · you`);
      for (const participant of parserResult.participants) {
        if (participant.id === importItem.focalParticipantId) continue;
        subjectLabels.set(subjectId(projectId, importItem.id, participant.id), participant.displayName);
      }
      const interactionRef = this.store.getStageArtifactRef({ runId: patternRef.runId, importId: importItem.id, stage: "v0_2_interaction" });
      const pragmaticRef = this.store.getStageArtifactRef({ runId: patternRef.runId, importId: importItem.id, stage: "v0_3_pragmatic" });
      const semanticRef = this.store.getStageArtifactRef({ runId: patternRef.runId, importId: importItem.id, stage: "v0_4_semantic_behavior" });
      const interaction = interactionRef ? this.store.readArtifactRelative(interactionRef).interaction : null;
      const pragmatic = pragmaticRef ? this.store.readArtifactRelative(pragmaticRef).pragmatic : null;
      const semanticBehavior = semanticRef ? this.store.readArtifactRelative(semanticRef).semanticBehavior : null;
      datasets.set(parserResult.conversation.id, { importItem, parserResult, participantLabels, interaction, pragmatic, semanticBehavior });
    }
    return { project, runId: patternRef.runId, run, wrapper, patternResult, datasets, subjectLabels, conversationLabels };
  }
}
