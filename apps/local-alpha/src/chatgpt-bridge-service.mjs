import { createHash, randomUUID } from "node:crypto";

const BUNDLE_SCHEMA = "pbm-chatgpt-bridge-bundle/0.1";
const RESULT_SCHEMA = "pbm-chatgpt-bridge-result/0.1";
const BRIDGE_VERSION = "1.0.0-alpha.4.2.6";

const ACTS = new Set(["inform","question","answer","request","suggest","offer","commit","accept","reject","agree","disagree","acknowledge","clarify","correct_or_reformulate","apologize","thank","greet","farewell","other","unknown"]);
const INTERPRETATIONS = new Set(["literal","sarcastic","ironic","playful_teasing","figurative_or_hyperbolic","other_nonliteral","unresolved"]);
const MODIFIERS = {
  seriousness: new Set(["serious","mixed","playful","not_applicable","unresolved"]),
  directness: new Set(["direct","mixed","indirect","not_applicable","unresolved"]),
  force_modification: new Set(["mitigated","neutral","intensified","mixed","not_applicable","unresolved"]),
  stance_strength: new Set(["tentative","neutral","certain","mixed","not_applicable","unresolved"]),
};
const ADDRESSEE_TYPES = new Set(["participant","participant_subset","group","broadcast_or_general","self","unknown"]);
const ADDRESSEE_BASES = new Set(["dyadic_default","response_link","explicit_name_or_vocative","pronoun_or_reference","local_context","model_inference","human","unknown"]);
const RESPONSE_FUNCTIONS = new Set(["answers","acknowledges","accepts","rejects","agrees_with","disagrees_with","clarifies","corrects","continues","reacts_to","unresolved"]);
const PRAGMATIC_REASONS = new Set(["multiple_plausible_acts","multiple_plausible_interpretations","insufficient_context","structural_input_ambiguous","response_target_ambiguous","addressee_ambiguous","nonliterality_ambiguous","span_boundary_ambiguous","model_disagreement","unsupported_language_or_register","content_insufficient","out_of_scope"]);
const EVENT_FAMILIES = new Set(["coordination_or_planning","support_episode","conflict_or_disagreement_episode","repair_or_reconciliation","self_disclosure_episode","boundary_or_negotiation","affiliation_or_play","request_response_sequence","other","unknown"]);
const BEHAVIORS = new Set(["initiated_coordination","proposed_plan","accepted_plan","rejected_plan","made_request","accepted_request","rejected_request","provided_emotional_support","provided_practical_support","requested_support","acknowledged_support","expressed_disagreement","softened_disagreement","intensified_disagreement","deferred_confrontation","initiated_repair","attempted_repair","accepted_repair","rejected_repair","self_disclosed_personal_content","set_boundary","accepted_boundary","challenged_boundary","playful_affiliation","clarified_misunderstanding","other","unknown"]);
const OPPORTUNITIES = new Set(["response","repair","boundary_setting","direct_confrontation","support","reassurance","disclosure","request_response","other"]);
const UNCERTAINTY_STATUSES = new Set(["resolved","ambiguous","unresolved"]);
const SELECTION_STATUSES = new Set(["selected","plausible_alternative","rejected"]);

function stable(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stable(value[key])}`).join(",")}}`;
}
function sha(...parts) { return createHash("sha256").update(parts.join("\0")).digest("hex"); }
function makeId(prefix, ...parts) { return `${prefix}_${sha(...parts).slice(0, 32)}`; }
function subjectId(...parts) { return `subject_${sha(...parts).slice(0, 24)}`; }
function relType(value) { return ({ friend: "friendship", romantic: "romantic", family: "family", professional: "professional", other: "other" })[value] ?? "unknown"; }
function ensure(value, message) { if (!value) throw new Error(message); return value; }
function unique(values) { return [...new Set(values)]; }
function uncertainty(value, fallbackReason = "content_insufficient") {
  ensure(value && UNCERTAINTY_STATUSES.has(value.status), "Every bridge annotation/event needs uncertainty.status = resolved|ambiguous|unresolved");
  const reasons = Array.isArray(value.reasons) ? value.reasons.filter((reason) => typeof reason === "string") : [];
  return { status: value.status, reasons: reasons.length ? reasons : (value.status === "resolved" ? [] : [fallbackReason]) };
}
function pragmaticUncertainty(value) {
  const out = uncertainty(value);
  for (const reason of out.reasons) ensure(PRAGMATIC_REASONS.has(reason), `Unknown V0.3 uncertainty reason: ${reason}`);
  return out;
}
function selection(value, allowed, label) {
  ensure(value && allowed.has(value.value), `Unknown ${label}: ${value?.value}`);
  const selectionStatus = value.selectionStatus ?? "selected";
  ensure(SELECTION_STATUSES.has(selectionStatus), `Invalid selectionStatus for ${label}`);
  return { value: value.value, selectionStatus };
}
function modelRef(result) {
  return {
    adapterId: "chatgpt-manual-bridge",
    adapterVersion: BRIDGE_VERSION,
    modelId: result.model?.id || "gpt-5.6-sol",
    ...(result.model?.version ? { modelVersion: result.model.version } : {}),
    execution: "cloud",
  };
}
function producer(name, version) { return { name, version }; }

export class ChatGptBridgeService {
  constructor({ store, reconstructInteractionStructure, aggregateBehaviorPatterns }) {
    if (!store) throw new Error("ChatGptBridgeService requires a store");
    if (typeof reconstructInteractionStructure !== "function") throw new Error("ChatGptBridgeService requires reconstructInteractionStructure");
    if (typeof aggregateBehaviorPatterns !== "function") throw new Error("ChatGptBridgeService requires aggregateBehaviorPatterns");
    this.store = store;
    this.reconstructInteractionStructure = reconstructInteractionStructure;
    this.aggregateBehaviorPatterns = aggregateBehaviorPatterns;
  }

  exportProject(projectId) {
    const project = ensure(this.store.getProject(projectId), "Project not found");
    const imports = this.store.listImportsForAnalysis(projectId);
    ensure(imports.length, "Project has no imported chats");
    const analysisImports = imports.map((item) => {
      ensure(item.participantCount === 2 && item.counterpartParticipantIds.length === 1, "ChatGPT bridge currently supports resolved 1:1 imports only");
      const parserResult = this.store.loadParserArtifact(item.id).parserResult;
      ensure(parserResult?.conversation, `Import ${item.id} has no canonical conversation`);
      const interaction = this.reconstructInteractionStructure({
        conversation: parserResult.conversation,
        participants: parserResult.participants,
        records: parserResult.records,
      });
      return {
        importId: item.id,
        fileName: item.fileName,
        focalParticipantId: item.focalParticipantId,
        counterpartParticipantIds: item.counterpartParticipantIds,
        conversation: parserResult.conversation,
        participants: parserResult.participants,
        records: parserResult.records,
        interaction,
      };
    });
    const unsigned = {
      schemaVersion: BUNDLE_SCHEMA,
      bridgeVersion: BRIDGE_VERSION,
      project: { id: project.id, title: project.title },
      privacy: {
        containsRawMessageText: true,
        relationshipTypeExcludedFromSemanticInference: true,
        note: "This file intentionally contains message text so ChatGPT can perform V0.3/V0.4. Upload it only to a service you explicitly choose.",
      },
      methodBoundary: {
        v0_1: "already reconstructed locally",
        v0_2: "already reconstructed locally",
        v0_3: "perform blind pragmatic/communicative annotation from the supplied communication + V0.2 structure",
        v0_4: "derive semantic social events, behavior observations and opportunities without pattern/trait inference",
        v0_5: "do not perform here; the local app will aggregate imported evidence deterministically",
        forbiddenInputs: ["self_report", "questionnaire_results", "big_five_results", "relationship_type_as_inference_hint"],
      },
      outputContract: {
        schemaVersion: RESULT_SCHEMA,
        instructions: [
          "Return exactly one result object for this source bundle.",
          "Do not infer Big Five, attachment, diagnoses, compatibility, relationship quality, or causal partner effects.",
          "Use uncertainty/abstention rather than forcing labels.",
          "Do not treat absence of behavior as counterevidence unless an explicit V0.4 opportunity is present.",
          "Use only IDs that exist in this bundle for turn/participant references.",
        ],
        pragmatic: {
          acts: [...ACTS], interpretations: [...INTERPRETATIONS], modifierValues: Object.fromEntries(Object.entries(MODIFIERS).map(([k,v]) => [k,[...v]])),
          addresseeTypes: [...ADDRESSEE_TYPES], addresseeBases: [...ADDRESSEE_BASES], responseFunctions: [...RESPONSE_FUNCTIONS], uncertaintyReasons: [...PRAGMATIC_REASONS],
        },
        semanticBehavior: { eventFamilies: [...EVENT_FAMILIES], behaviorTypes: [...BEHAVIORS], opportunityTypes: [...OPPORTUNITIES] },
      },
      imports: analysisImports,
    };
    return { ...unsigned, bundleId: `bridge_${sha(stable(unsigned)).slice(0, 32)}` };
  }

  importResult(projectId, result) {
    ensure(result?.schemaVersion === RESULT_SCHEMA, `Expected ${RESULT_SCHEMA}`);
    ensure(result.projectId === projectId, "Bridge result projectId does not match the selected local project");
    const expected = this.exportProject(projectId);
    ensure(result.sourceBundleId === expected.bundleId, "Bridge result was created for a different V0.2 bundle. Export a fresh bundle and analyze that exact file.");
    ensure(Array.isArray(result.imports), "Bridge result imports[] is required");
    const project = ensure(this.store.getProject(projectId), "Project not found");
    if (project.latestAnalysis && ["queued", "running"].includes(project.latestAnalysis.status)) throw new Error("A local analysis run is still active. Stop/restart the Local Alpha before importing a ChatGPT bridge result.");

    const runId = `analysis_${randomUUID()}`;
    this.store.createAnalysisRun({ runId, projectId, pipelineVersion: "1.0.0-alpha.4-chatgpt-bridge" });
    const datasets = [];
    const bindings = [];
    const relationships = [];
    const focalSubjectId = subjectId(projectId, "focal");
    const bridgeModel = modelRef(result);

    try {
      for (const bundleImport of expected.imports) {
        const item = this.store.listImportsForAnalysis(projectId).find((candidate) => candidate.id === bundleImport.importId);
        const supplied = ensure(result.imports.find((candidate) => candidate.importId === bundleImport.importId), `Bridge result missing import ${bundleImport.importId}`);
        ensure(supplied.conversationId === bundleImport.conversation.id, `Conversation mismatch for ${bundleImport.importId}`);
        const parserResult = this.store.loadParserArtifact(bundleImport.importId).parserResult;
        const interaction = this.reconstructInteractionStructure({ conversation: parserResult.conversation, participants: parserResult.participants, records: parserResult.records });

        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_1_import", status: "completed", summary: { parserStatus: item.parserStatus, parserVersion: item.parserVersion, messageCount: item.messageCount } });
        const interactionArtifact = this.store.writeAnalysisArtifact({ projectId, runId, importId: item.id, fileName: "interaction-structure.json", value: { schemaVersion: "1.0.0-alpha.4", runId, importId: item.id, sourceImportArtifact: item.artifactRelPath, interaction } });
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_2_interaction", status: "completed", artifactRelPath: interactionArtifact, summary: interaction.summary });

        const pragmatic = this.#canonicalPragmatic({ result, supplied, parserResult, interaction, runId });
        const pragmaticArtifact = this.store.writeAnalysisArtifact({ projectId, runId, importId: item.id, fileName: "pragmatic-annotations.json", value: { schemaVersion: "1.0.0-alpha.4", runId, importId: item.id, model: bridgeModel, bridgeSourceBundleId: result.sourceBundleId, pragmatic } });
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_3_pragmatic", status: "completed", artifactRelPath: pragmaticArtifact, summary: { ...pragmatic.summary, model: bridgeModel, bridge: true } });

        const semanticBehavior = this.#canonicalSemantic({ result, supplied, parserResult, interaction, pragmatic, runId });
        const semanticArtifact = this.store.writeAnalysisArtifact({ projectId, runId, importId: item.id, fileName: "semantic-behavior.json", value: { schemaVersion: "1.0.0-alpha.4", runId, importId: item.id, model: bridgeModel, bridgeSourceBundleId: result.sourceBundleId, semanticBehavior } });
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_4_semantic_behavior", status: "completed", artifactRelPath: semanticArtifact, summary: { ...semanticBehavior.summary, model: bridgeModel, bridge: true } });

        const participantSubjectIds = new Map();
        for (const participant of parserResult.participants) {
          const isFocal = participant.id === item.focalParticipantId;
          const mappedSubjectId = isFocal ? focalSubjectId : subjectId(projectId, item.id, participant.id);
          participantSubjectIds.set(participant.id, mappedSubjectId);
          bindings.push({ conversationId: parserResult.conversation.id, participantId: participant.id, subjectId: mappedSubjectId, role: isFocal ? "focal" : "counterpart", status: "resolved", source: isFocal ? "explicit_user" : "import_metadata" });
        }
        const counterpartId = item.counterpartParticipantIds[0];
        relationships.push({ relationshipId: `relationship_${item.id}`, focalSubjectId, counterpartSubjectId: participantSubjectIds.get(counterpartId), relationshipType: relType(item.relationshipType), source: "explicit_user", usedForLowerInference: false });
        datasets.push({ item, interaction, pragmatic, semanticBehavior });
      }

      this.store.markAnalysisRunRunning(runId, "v0_5_patterns");
      for (const { item } of datasets) this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_5_patterns", status: "running" });
      const patterns = this.aggregateBehaviorPatterns({ datasets: datasets.map(({ semanticBehavior, interaction, pragmatic }) => ({ semanticBehavior, interaction, pragmatic })), identity: { focalSubjectId, bindings }, relationships });
      const patternArtifact = this.store.writeProjectAnalysisArtifact({ projectId, runId, fileName: "behavior-patterns.json", value: { schemaVersion: "1.0.0-alpha.4", runId, projectId, focalSubjectId, sourceImportIds: datasets.map(({ item }) => item.id), model: bridgeModel.modelId, modelDigest: null, bridgeSourceBundleId: result.sourceBundleId, patterns } });
      for (const { item } of datasets) this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_5_patterns", status: "completed", artifactRelPath: patternArtifact, summary: { ...patterns.summary, focalSubjectId, projectArtifact: true, bridge: true } });
      this.store.finishAnalysisRun(runId, "completed");
      return this.store.getAnalysisRun(runId);
    } catch (error) {
      this.store.failAnalysisRun(runId, error);
      throw error;
    }
  }

  #canonicalPragmatic({ result, supplied, parserResult, interaction, runId }) {
    const bridge = ensure(supplied.pragmatic, "Bridge result pragmatic block is required");
    ensure(Array.isArray(bridge.turns), "pragmatic.turns[] is required");
    const turnMap = new Map(interaction.turns.map((turn) => [turn.id, turn]));
    const participantIds = new Set(parserResult.participants.map((participant) => participant.id));
    const responseLinks = interaction.responseLinks ?? [];
    const model = modelRef(result);
    const producerRef = producer("chatgpt-bridge-pragmatic", BRIDGE_VERSION);
    const config = { mode: "prospective", context: { maxPreviousTurns: 8, maxFollowingTurns: 0, includeResponseLinkTargets: true, maxLinkedTurns: 4, stayWithinSession: true }, tasks: { communicativeActs: true, interpretationCandidates: true, pragmaticModifiers: true, addressee: true, responseFunctions: true }, execution: { batchSize: 1, temperature: 0, allowCloudAdapter: true } };
    const configHash = sha(stable(config));
    const pragmaticRunId = makeId("prun", runId, supplied.importId, result.sourceBundleId, model.modelId);
    const lists = { communicativeActs: [], interpretations: [], modifiers: [], addressees: [], responseFunctions: [] };
    const evidenceEdges = [];
    let ordinal = 0;
    const allAnnotationIdsByTurn = new Map();

    const addBase = (type, turnId, u) => {
      const turn = ensure(turnMap.get(turnId), `Unknown V0.3 turnId: ${turnId}`);
      const id = makeId("pa", pragmaticRunId, type, turnId, String(++ordinal));
      const evidenceRefs = unique([turnId, ...turn.messageIds]);
      if (!allAnnotationIdsByTurn.has(turnId)) allAnnotationIdsByTurn.set(turnId, []);
      allAnnotationIdsByTurn.get(turnId).push(id);
      return { id, runId: pragmaticRunId, conversationId: parserResult.conversation.id, target: { kind: "turn", turnId }, analysisMode: "prospective", schemaVersion: "0.3.0", producer: producerRef, configHash, model, evidenceRefs, uncertainty: u };
    };
    const addEdges = (annotation, type, turnId) => {
      evidenceEdges.push({ id: makeId("pedge", annotation.id, turnId), fromId: annotation.id, fromType: type, relation: "derived_from", toId: turnId, toType: "turn", producer: producerRef, runId: pragmaticRunId });
    };

    for (const row of bridge.turns) {
      const turnId = row.turnId;
      ensure(turnMap.has(turnId), `Unknown pragmatic turnId: ${turnId}`);
      const u = pragmaticUncertainty(row.uncertainty ?? { status: "unresolved", reasons: ["content_insufficient"] });
      if (Array.isArray(row.communicativeActs) && row.communicativeActs.length) {
        const candidates = row.communicativeActs.map((value) => { const item = selection(value, ACTS, "communicative act"); return { act: item.value, selectionStatus: item.selectionStatus }; });
        const annotation = { ...addBase("communicative_act", turnId, u), type: "communicative_act", candidates };
        lists.communicativeActs.push(annotation); addEdges(annotation, "communicative_act_annotation", turnId);
      }
      if (Array.isArray(row.interpretations) && row.interpretations.length) {
        const candidates = row.interpretations.map((value) => { const item = selection(value, INTERPRETATIONS, "pragmatic interpretation"); return { interpretation: item.value, selectionStatus: item.selectionStatus }; });
        const annotation = { ...addBase("pragmatic_interpretation", turnId, u), type: "pragmatic_interpretation", candidates };
        lists.interpretations.push(annotation); addEdges(annotation, "pragmatic_interpretation_annotation", turnId);
      }
      for (const mod of Array.isArray(row.modifiers) ? row.modifiers : []) {
        ensure(MODIFIERS[mod.name]?.has(mod.value), `Invalid pragmatic modifier ${mod.name}=${mod.value}`);
        const annotation = { ...addBase(`modifier:${mod.name}`, turnId, u), type: "pragmatic_modifier", modifier: mod.name, value: mod.value };
        lists.modifiers.push(annotation); addEdges(annotation, "pragmatic_modifier_annotation", turnId);
      }
      if (row.addressee) {
        ensure(ADDRESSEE_TYPES.has(row.addressee.targetType), `Invalid addressee targetType: ${row.addressee.targetType}`);
        const ids = Array.isArray(row.addressee.participantIds) ? row.addressee.participantIds : [];
        ids.forEach((id) => ensure(participantIds.has(id), `Unknown addressee participantId: ${id}`));
        const basis = Array.isArray(row.addressee.basis) && row.addressee.basis.length ? row.addressee.basis : ["model_inference"];
        basis.forEach((value) => ensure(ADDRESSEE_BASES.has(value), `Invalid addressee basis: ${value}`));
        const annotation = { ...addBase("addressee", turnId, u), type: "addressee", targetType: row.addressee.targetType, participantIds: ids, basis };
        lists.addressees.push(annotation); addEdges(annotation, "addressee_annotation", turnId);
      }
      for (const rf of Array.isArray(row.responseFunctions) ? row.responseFunctions : []) {
        ensure(turnMap.has(rf.toTurnId), `Unknown response toTurnId: ${rf.toTurnId}`);
        ensure(RESPONSE_FUNCTIONS.has(rf.responseFunction), `Invalid response function: ${rf.responseFunction}`);
        const responseLink = rf.responseLinkId ? responseLinks.find((link) => link.id === rf.responseLinkId) : responseLinks.find((link) => link.fromTurnId === turnId && link.toTurnId === rf.toTurnId);
        const base = addBase("response_function", turnId, u);
        const annotation = { ...base, type: "response_function", fromTurnId: turnId, toTurnId: rf.toTurnId, ...(responseLink ? { responseLinkId: responseLink.id } : {}), candidates: [{ responseFunction: rf.responseFunction, selectionStatus: rf.selectionStatus ?? "selected" }] };
        lists.responseFunctions.push(annotation); addEdges(annotation, "response_function_annotation", turnId);
      }
    }
    const all = [...lists.communicativeActs, ...lists.interpretations, ...lists.modifiers, ...lists.addressees, ...lists.responseFunctions];
    const summary = {
      targetTurnCount: new Set(all.flatMap((annotation) => annotation.target?.kind === "turn" ? [annotation.target.turnId] : [])).size,
      communicativeActAnnotationCount: lists.communicativeActs.length,
      interpretationAnnotationCount: lists.interpretations.length,
      modifierAnnotationCount: lists.modifiers.length,
      addresseeAnnotationCount: lists.addressees.length,
      responseFunctionAnnotationCount: lists.responseFunctions.length,
      resolvedAnnotationCount: all.filter((annotation) => annotation.uncertainty.status === "resolved").length,
      ambiguousAnnotationCount: all.filter((annotation) => annotation.uncertainty.status === "ambiguous").length,
      unresolvedAnnotationCount: all.filter((annotation) => annotation.uncertainty.status === "unresolved").length,
      spanAddressedAnnotationCount: 0,
      turnLevelAnnotationCount: all.length,
      issueCount: 0,
    };
    return { schemaVersion: "0.3.0", producerVersion: BRIDGE_VERSION, conversationId: parserResult.conversation.id, run: { id: pragmaticRunId, conversationId: parserResult.conversation.id, inputFingerprint: sha(result.sourceBundleId, supplied.importId, "v0.3"), configHash, mode: "prospective", producer: producerRef, model, nondeterminism: "nondeterministic", allowedContextSources: ["canonical_message","turn","response_link","interaction_episode"] }, config, configHash, ...lists, evidenceEdges, issues: [], summary, _bridgeAnnotationIdsByTurn: Object.fromEntries(allAnnotationIdsByTurn) };
  }

  #canonicalSemantic({ result, supplied, parserResult, interaction, pragmatic, runId }) {
    const bridge = ensure(supplied.semanticBehavior, "Bridge result semanticBehavior block is required");
    ensure(Array.isArray(bridge.events), "semanticBehavior.events[] is required");
    ensure(Array.isArray(bridge.observations), "semanticBehavior.observations[] is required");
    ensure(Array.isArray(bridge.opportunities), "semanticBehavior.opportunities[] is required");
    const turnMap = new Map(interaction.turns.map((turn) => [turn.id, turn]));
    const episodeMap = new Map(interaction.episodes.map((episode) => [episode.id, episode]));
    const participantIds = new Set(parserResult.participants.map((participant) => participant.id));
    const model = modelRef(result);
    const producerRef = producer("chatgpt-bridge-semantic-behavior", BRIDGE_VERSION);
    const config = { context: { maxAdjacentEpisodes: 2, maxTurnsPerModelInput: 40, allowCrossSessionEventMerge: false }, tasks: { semanticEvents: true, behaviorObservations: true, behaviorOpportunities: true }, execution: { batchSize: 1, temperature: 0, allowCloudAdapter: true } };
    const configHash = sha(stable(config));
    const semanticRunId = makeId("srun", runId, supplied.importId, result.sourceBundleId, model.modelId);
    const allPragmatics = [...pragmatic.communicativeActs, ...pragmatic.interpretations, ...pragmatic.modifiers, ...pragmatic.addressees, ...pragmatic.responseFunctions];
    const pragmaticsByTurn = new Map();
    for (const annotation of allPragmatics) {
      const turnId = annotation.target?.kind === "turn" || annotation.target?.kind === "span" ? annotation.target.turnId : null;
      if (turnId) { if (!pragmaticsByTurn.has(turnId)) pragmaticsByTurn.set(turnId, []); pragmaticsByTurn.get(turnId).push(annotation.id); }
    }
    const messages = parserResult.records.filter((record) => record.type === "message");
    const times = messages.map((message) => message.timestamp?.localDateTime).filter(Boolean);
    const evidenceScope = { id: makeId("scope", parserResult.conversation.id, parserResult.conversation.sourceFileId, ...parserResult.participants.map((participant) => participant.id)), conversationId: parserResult.conversation.id, channels: ["whatsapp"], sourceFileIds: [parserResult.conversation.sourceFileId], participantIds: parserResult.participants.map((participant) => participant.id), observedPeriod: { from: times[0] ?? null, to: times.at(-1) ?? null }, mediaIncluded: false, callsObserved: false, offlineInteractionsObserved: false, knownMissingChannels: [] };
    const eventIdByKey = new Map();
    const observationIdByKey = new Map();
    const events = [];
    let ordinal = 0;

    const episodesForTurns = (turnIds) => {
      const set = new Set(turnIds);
      const episodes = interaction.episodes.filter((episode) => episode.turnIds.some((turnId) => set.has(turnId)));
      const sessionIds = new Set(episodes.map((episode) => episode.sessionId));
      ensure(sessionIds.size <= 1, "A bridge semantic event may not span multiple V0.2 sessions");
      return episodes.map((episode) => episode.id);
    };
    const pragIdsForTurns = (turnIds) => unique(turnIds.flatMap((turnId) => pragmaticsByTurn.get(turnId) ?? []));
    const timeRange = (turnIds) => {
      const turns = turnIds.map((id) => turnMap.get(id)).filter(Boolean).sort((a,b) => a.sequenceRange.from - b.sequenceRange.from);
      return { from: turns[0]?.timeRange?.from ?? null, to: turns.at(-1)?.timeRange?.to ?? null };
    };

    for (const row of bridge.events) {
      ensure(typeof row.key === "string" && row.key.length, "Every semantic event needs a local key");
      ensure(!eventIdByKey.has(row.key), `Duplicate semantic event key: ${row.key}`);
      const turnIds = unique(Array.isArray(row.turnIds) ? row.turnIds : []);
      ensure(turnIds.length, `Semantic event ${row.key} needs turnIds`);
      turnIds.forEach((id) => ensure(turnMap.has(id), `Unknown event turnId: ${id}`));
      const familyCandidates = (row.families ?? []).map((value) => { const item = selection(value, EVENT_FAMILIES, "semantic event family"); return { family: item.value, selectionStatus: item.selectionStatus }; });
      ensure(familyCandidates.length, `Semantic event ${row.key} needs at least one family candidate`);
      const interactionEpisodeIds = episodesForTurns(turnIds);
      ensure(interactionEpisodeIds.length, `Semantic event ${row.key} does not resolve to an interaction episode`);
      const participants = unique(turnIds.map((id) => turnMap.get(id).participantId));
      const pragmaticAnnotationIds = pragIdsForTurns(row.pragmaticTurnIds?.length ? row.pragmaticTurnIds : turnIds);
      const id = makeId("sev", semanticRunId, row.key, String(++ordinal));
      eventIdByKey.set(row.key, id);
      events.push({ id, runId: semanticRunId, conversationId: parserResult.conversation.id, familyCandidates, interactionEpisodeIds, turnIds, pragmaticAnnotationIds, timeRange: timeRange(turnIds), participantIds: participants, schemaVersion: "0.4.1", producer: producerRef, configHash, model, evidenceRefs: unique([...interactionEpisodeIds, ...turnIds, ...pragmaticAnnotationIds]), uncertainty: uncertainty(row.uncertainty), evidenceScopeId: evidenceScope.id });
    }

    ordinal = 0;
    const observations = [];
    for (const row of bridge.observations) {
      ensure(typeof row.key === "string" && row.key.length, "Every behavior observation needs a local key");
      ensure(!observationIdByKey.has(row.key), `Duplicate observation key: ${row.key}`);
      ensure(BEHAVIORS.has(row.behaviorType), `Unknown behaviorType: ${row.behaviorType}`);
      ensure(participantIds.has(row.actorId), `Unknown observation actorId: ${row.actorId}`);
      const targetIds = Array.isArray(row.targetIds) ? row.targetIds : [];
      targetIds.forEach((id) => ensure(participantIds.has(id), `Unknown observation targetId: ${id}`));
      ensure(["resolved","ambiguous","unresolved"].includes(row.targetStatus), `Invalid targetStatus for ${row.key}`);
      ensure(["observed","ambiguous"].includes(row.occurrence), `Invalid occurrence for ${row.key}`);
      const eventId = ensure(eventIdByKey.get(row.eventKey), `Unknown observation eventKey: ${row.eventKey}`);
      const event = events.find((candidate) => candidate.id === eventId);
      const pragTurnIds = row.pragmaticTurnIds?.length ? row.pragmaticTurnIds : event.turnIds;
      const pragmaticAnnotationIds = pragIdsForTurns(pragTurnIds);
      const id = makeId("bob", semanticRunId, row.key, String(++ordinal));
      observationIdByKey.set(row.key, id);
      observations.push({ id, runId: semanticRunId, conversationId: parserResult.conversation.id, behaviorType: row.behaviorType, actorId: row.actorId, targetIds, targetStatus: row.targetStatus, relationshipId: null, socialEventId: eventId, pragmaticAnnotationIds, evidenceRefs: unique([eventId, ...event.turnIds, ...pragmaticAnnotationIds]), evidenceScopeId: evidenceScope.id, occurrence: row.occurrence, schemaVersion: "0.4.1", producer: producerRef, configHash, model, uncertainty: uncertainty(row.uncertainty) });
    }

    ordinal = 0;
    const opportunities = [];
    for (const row of bridge.opportunities) {
      ensure(typeof row.key === "string" && row.key.length, "Every behavior opportunity needs a local key");
      ensure(OPPORTUNITIES.has(row.opportunityType), `Unknown opportunityType: ${row.opportunityType}`);
      ensure(participantIds.has(row.actorId), `Unknown opportunity actorId: ${row.actorId}`);
      const targetIds = Array.isArray(row.targetIds) ? row.targetIds : [];
      targetIds.forEach((id) => ensure(participantIds.has(id), `Unknown opportunity targetId: ${id}`));
      ensure(["present","uncertain"].includes(row.status), `Invalid opportunity status for ${row.key}`);
      ensure(["behavior_observed","no_observed_behavior","unresolved"].includes(row.outcomeStatus), `Invalid opportunity outcomeStatus for ${row.key}`);
      const eventId = ensure(eventIdByKey.get(row.eventKey), `Unknown opportunity eventKey: ${row.eventKey}`);
      const observedBehaviorIds = (row.observedBehaviorKeys ?? []).map((key) => ensure(observationIdByKey.get(key), `Unknown observedBehaviorKey: ${key}`));
      if (row.outcomeStatus === "behavior_observed") ensure(observedBehaviorIds.length, `behavior_observed opportunity ${row.key} needs observedBehaviorKeys`);
      if (row.outcomeStatus === "no_observed_behavior") { ensure(row.status === "present", `no_observed_behavior opportunity ${row.key} must be present`); ensure(!observedBehaviorIds.length, `no_observed_behavior opportunity ${row.key} cannot reference observations`); }
      opportunities.push({ id: makeId("opp", semanticRunId, row.key, String(++ordinal)), runId: semanticRunId, conversationId: parserResult.conversation.id, socialEventId: eventId, opportunityType: row.opportunityType, actorId: row.actorId, targetIds, status: row.status, outcomeStatus: row.outcomeStatus, observedBehaviorIds, evidenceRefs: unique([eventId, ...observedBehaviorIds]), evidenceScopeId: evidenceScope.id, schemaVersion: "0.4.1", producer: producerRef, configHash, model, uncertainty: uncertainty(row.uncertainty) });
    }

    const evidenceEdges = [];
    const addEdge = (fromId, fromType, relation, toId, toType) => evidenceEdges.push({ id: makeId("sedge", semanticRunId, fromId, relation, toId, toType), fromId, fromType, relation, toId, toType, producer: producerRef, runId: semanticRunId });
    for (const event of events) {
      addEdge(event.id,"semantic_social_event","contextualized_by",evidenceScope.id,"evidence_scope");
      event.interactionEpisodeIds.forEach((id) => addEdge(event.id,"semantic_social_event","derived_from",id,"interaction_episode"));
      event.turnIds.forEach((id) => addEdge(event.id,"semantic_social_event","derived_from",id,"turn"));
      event.pragmaticAnnotationIds.forEach((id) => addEdge(event.id,"semantic_social_event","supported_by",id,"pragmatic_annotation"));
    }
    for (const observation of observations) {
      addEdge(observation.id,"behavior_observation","observed_in",observation.socialEventId,"semantic_social_event");
      addEdge(observation.id,"behavior_observation","performed_by",observation.actorId,"participant");
      addEdge(observation.id,"behavior_observation","contextualized_by",evidenceScope.id,"evidence_scope");
      observation.targetIds.forEach((id) => addEdge(observation.id,"behavior_observation","targets",id,"participant"));
      observation.pragmaticAnnotationIds.forEach((id) => addEdge(observation.id,"behavior_observation","supported_by",id,"pragmatic_annotation"));
    }
    for (const opportunity of opportunities) {
      addEdge(opportunity.id,"behavior_opportunity","opportunity_in",opportunity.socialEventId,"semantic_social_event");
      addEdge(opportunity.id,"behavior_opportunity","performed_by",opportunity.actorId,"participant");
      addEdge(opportunity.id,"behavior_opportunity","contextualized_by",evidenceScope.id,"evidence_scope");
      opportunity.targetIds.forEach((id) => addEdge(opportunity.id,"behavior_opportunity","targets",id,"participant"));
    }
    const summary = { eventCount: events.length, observationCount: observations.length, opportunityCount: opportunities.length, resolvedEventCount: events.filter((event) => event.uncertainty.status === "resolved").length, ambiguousEventCount: events.filter((event) => event.uncertainty.status === "ambiguous").length, unresolvedEventCount: events.filter((event) => event.uncertainty.status === "unresolved").length, presentOpportunityCount: opportunities.filter((opportunity) => opportunity.status === "present").length, uncertainOpportunityCount: opportunities.filter((opportunity) => opportunity.status === "uncertain").length, noObservedBehaviorOpportunityCount: opportunities.filter((opportunity) => opportunity.outcomeStatus === "no_observed_behavior").length, issueCount: 0 };
    return { schemaVersion: "0.4.1", producerVersion: BRIDGE_VERSION, conversationId: parserResult.conversation.id, run: { id: semanticRunId, conversationId: parserResult.conversation.id, inputFingerprint: sha(result.sourceBundleId, supplied.importId, "v0.4"), configHash, pragmaticRunId: pragmatic.run.id, producer: producerRef, model, nondeterminism: "nondeterministic", allowedContextSources: ["message","turn","response_link","interaction_episode","pragmatic_annotation"] }, config, configHash, evidenceScope, events, observations, opportunities, evidenceEdges: unique(evidenceEdges.map((edge) => stable(edge))).map((text) => JSON.parse(text)), issues: [], summary };
  }
}

export const chatGptBridgeSchemas = { bundle: BUNDLE_SCHEMA, result: RESULT_SCHEMA, version: BRIDGE_VERSION };
