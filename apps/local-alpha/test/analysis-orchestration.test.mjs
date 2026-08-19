import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { AnalysisOrchestrator } from "../src/analysis-service.mjs";
import { LocalAlphaStore } from "../src/storage.mjs";

function fakeParserResult() {
  return {
    status: "success",
    parserVersion: "0.1.0",
    sourceFile: { id: "source_1", sha256: "a".repeat(64), byteLength: 32 },
    conversation: { id: "conversation_1", sourceFileId: "source_1", schemaVersion: "0.1.0", producer: { name: "whatsapp-parser", version: "0.1.0" } },
    participants: [
      { id: "p_a", conversationId: "conversation_1", displayName: "Alice", participantKey: "alice", firstSeenSequenceIndex: 0, schemaVersion: "0.1.0", producer: { name: "whatsapp-parser", version: "0.1.0" } },
      { id: "p_b", conversationId: "conversation_1", displayName: "Bob", participantKey: "bob", firstSeenSequenceIndex: 1, schemaVersion: "0.1.0", producer: { name: "whatsapp-parser", version: "0.1.0" } },
    ],
    records: [
      { id: "m1", conversationId: "conversation_1", rawRecordId: "r1", sourceSpanId: "s1", sequenceIndex: 0, participantId: "p_a", senderRaw: "Alice", text: "private text one", type: "message", timestamp: { status: "resolved", raw: "18.08.26, 10:00", localDateTime: "2026-08-18T10:00", dateOrder: "DMY" }, schemaVersion: "0.1.0", producer: { name: "whatsapp-parser", version: "0.1.0" } },
      { id: "m2", conversationId: "conversation_1", rawRecordId: "r2", sourceSpanId: "s2", sequenceIndex: 1, participantId: "p_b", senderRaw: "Bob", text: "private text two", type: "message", timestamp: { status: "resolved", raw: "18.08.26, 10:01", localDateTime: "2026-08-18T10:01", dateOrder: "DMY" }, schemaVersion: "0.1.0", producer: { name: "whatsapp-parser", version: "0.1.0" } },
    ],
    rawRecords: [], sourceSpans: [], issues: [], detectedFormat: {},
    summary: { messageCount: 2, systemEventCount: 0, participantCount: 2, firstResolvedLocalDateTime: "2026-08-18T10:00", lastResolvedLocalDateTime: "2026-08-18T10:01" },
  };
}

async function waitForRun(store, runId) {
  for (let i = 0; i < 100; i += 1) {
    const run = store.getAnalysisRun(runId);
    if (run && !["queued", "running"].includes(run.status)) return run;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error("analysis run did not settle");
}

test("alpha.3 still runs V0.2 and blocks honestly when no production model path is wired", async () => {
  const dataDir = mkdtempSync(join(tmpdir(), "pbm-alpha3-blocked-"));
  const store = new LocalAlphaStore(dataDir);
  try {
    const parserResult = fakeParserResult();
    const saved = store.saveParsedImport({
      projectTitle: "Self Pilot",
      focalParticipantId: "p_a",
      relationshipType: "friend",
      bytes: new TextEncoder().encode("synthetic private source"),
      fileName: "chat.txt",
      result: parserResult,
    });

    let receivedInput = null;
    const orchestrator = new AnalysisOrchestrator({
      store,
      reconstructInteractionStructure(input) {
        receivedInput = input;
        return {
          schemaVersion: "0.2.0",
          producerVersion: "0.2.0",
          conversationId: input.conversation.id,
          config: {},
          configHash: "b".repeat(64),
          turns: [], sessions: [], responseLinks: [], episodes: [], evidenceEdges: [],
          summary: {
            messageCount: 2, systemEventCount: 0, turnCount: 2, sessionCount: 1,
            responseLinkCount: 1, primaryResponseLinkCount: 1, secondaryResponseLinkCount: 0,
            episodeCount: 1, ambiguousTurnCount: 0, ambiguousSessionCount: 0, ambiguousEpisodeCount: 0,
          },
        };
      },
    });

    const queued = orchestrator.startProject(saved.projectId);
    assert.equal(queued.status, "queued");
    const run = await waitForRun(store, queued.id);

    assert.equal(run.status, "blocked");
    assert.equal(run.currentStage, "v0_3_pragmatic");
    assert.equal(run.blockerCode, "PRODUCTION_MODEL_PATH_NOT_WIRED");
    assert.equal(receivedInput.records[0].text, "private text one", "V0.2 receives canonical evidence inside the local process");

    const v02 = run.stages.find((stage) => stage.stage === "v0_2_interaction");
    assert.equal(v02.status, "completed");
    assert.equal(v02.summary.turnCount, 2);
    const v03 = run.stages.find((stage) => stage.stage === "v0_3_pragmatic");
    assert.equal(v03.status, "blocked");
    const v05 = run.stages.find((stage) => stage.stage === "v0_5_patterns");
    assert.equal(v05.status, "waiting_upstream");

    const publicRun = JSON.stringify(run);
    assert.equal(publicRun.includes("private text one"), false, "analysis status API must not expose message text");
    assert.ok(existsSync(join(dataDir, "projects", saved.projectId, "analysis", queued.id, saved.importId, "interaction-structure.json")));
  } finally {
    store.close();
    rmSync(dataDir, { recursive: true, force: true });
  }
});


test("alpha.3 can orchestrate a production-capable local path through V0.5", async () => {
  const dataDir = mkdtempSync(join(tmpdir(), "pbm-alpha3-full-"));
  const store = new LocalAlphaStore(dataDir);
  try {
    const parserResult = fakeParserResult();
    const saved = store.saveParsedImport({
      projectTitle: "Self Pilot", focalParticipantId: "p_a", relationshipType: "friend",
      bytes: new TextEncoder().encode("synthetic private source"), fileName: "chat.txt", result: parserResult,
    });
    const interaction = {
      schemaVersion: "0.2.0", producerVersion: "0.2.0", conversationId: "conversation_1", config: {}, configHash: "b".repeat(64),
      turns: [{ id: "t1", participantId: "p_a", messageIds: ["m1"] }, { id: "t2", participantId: "p_b", messageIds: ["m2"] }],
      sessions: [{ id: "s1", turnIds: ["t1","t2"], timeRange: { from: "2026-08-18T10:00", to: "2026-08-18T10:01" } }],
      responseLinks: [], episodes: [{ id: "ep1", sessionId: "s1", turnIds: ["t1","t2"] }], evidenceEdges: [],
      summary: { messageCount: 2, systemEventCount: 0, turnCount: 2, sessionCount: 1, responseLinkCount: 0, primaryResponseLinkCount: 0, secondaryResponseLinkCount: 0, episodeCount: 1, ambiguousTurnCount: 0, ambiguousSessionCount: 0, ambiguousEpisodeCount: 0 },
    };
    let pragmaticSawPrivateText = false;
    const model = { adapterId: "local-real", adapterVersion: "0.1", modelId: "model-x", modelVersion: "digest-x", execution: "local" };
    const pragmatic = {
      conversationId: "conversation_1", run: { id: "prun1", model }, configHash: "p".repeat(64),
      communicativeActs: [], interpretations: [], modifiers: [], addressees: [], responseFunctions: [], evidenceEdges: [], issues: [],
      summary: { targetTurnCount: 2, communicativeActAnnotationCount: 0, interpretationAnnotationCount: 0, modifierAnnotationCount: 0, addresseeAnnotationCount: 0, responseFunctionAnnotationCount: 0, resolvedAnnotationCount: 0, ambiguousAnnotationCount: 0, unresolvedAnnotationCount: 0, spanAddressedAnnotationCount: 0, turnLevelAnnotationCount: 0, issueCount: 0 },
    };
    const semanticBehavior = {
      conversationId: "conversation_1", run: { id: "srun1", model }, configHash: "s".repeat(64),
      evidenceScope: { id: "scope1", channels: ["whatsapp"], observedPeriod: { from: "2026-08-18T10:00", to: "2026-08-18T10:01" }, mediaIncluded: false, callsObserved: false, offlineInteractionsObserved: false, knownMissingChannels: [] },
      events: [], observations: [], opportunities: [], evidenceEdges: [], issues: [], summary: { eventCount: 0, observationCount: 0, opportunityCount: 0 },
    };
    const orchestrator = new AnalysisOrchestrator({
      store,
      reconstructInteractionStructure: () => structuredClone(interaction),
      modelService: { async resolveForAnalysis() { return { ready: true, pragmaticAdapter: {}, semanticBehaviorAdapter: {}, status: { selectedModel: "model-x", selectedDigest: "digest-x" } }; } },
      async annotatePragmaticCommunication(input) { pragmaticSawPrivateText = input.records.some((record) => record.text === "private text one"); return structuredClone(pragmatic); },
      async annotateSemanticBehavior(input) { assert.equal(input.pragmatic.run.id, "prun1"); return structuredClone(semanticBehavior); },
      aggregateBehaviorPatterns(input) {
        assert.equal(input.datasets.length, 1);
        assert.equal(input.identity.bindings.find((binding) => binding.role === "focal").source, "explicit_user");
        assert.equal(input.relationships[0].relationshipType, "friendship");
        assert.equal(input.relationships[0].usedForLowerInference, false);
        return { schemaVersion: "0.5.0", producerVersion: "0.5.0", run: { id: "pattern-run" }, config: {}, configHash: "x".repeat(64), evidenceItems: [], patterns: [], evidenceEdges: [], issues: [], summary: { datasetCount: 1, patternCount: 0, conversationPatternCount: 0, dyadPatternCount: 0, focalGeneralPatternCount: 0, relationshipTypePatternCount: 0, insufficientPatternCount: 0, mixedPatternCount: 0, issueCount: 0 } };
      },
    });
    const queued = orchestrator.startProject(saved.projectId);
    const run = await waitForRun(store, queued.id);
    assert.equal(run.status, "completed");
    assert.equal(pragmaticSawPrivateText, true, "V0.3 receives raw message evidence only inside the local process");
    assert.equal(run.stages.find((stage) => stage.stage === "v0_3_pragmatic").status, "completed");
    assert.equal(run.stages.find((stage) => stage.stage === "v0_4_semantic_behavior").status, "completed");
    assert.equal(run.stages.find((stage) => stage.stage === "v0_5_patterns").status, "completed");
    assert.equal(JSON.stringify(run).includes("private text one"), false, "public run state must not expose private message text");
    assert.ok(existsSync(join(dataDir, "projects", saved.projectId, "analysis", queued.id, saved.importId, "pragmatic-annotations.json")));
    assert.ok(existsSync(join(dataDir, "projects", saved.projectId, "analysis", queued.id, saved.importId, "semantic-behavior.json")));
    assert.ok(existsSync(join(dataDir, "projects", saved.projectId, "analysis", queued.id, "project", "behavior-patterns.json")));
  } finally {
    store.close();
    rmSync(dataDir, { recursive: true, force: true });
  }
});


test("orphaned running analysis is recovered after a Local Alpha process restart", async () => {
  const dataDir = mkdtempSync(join(tmpdir(), "pbm-alpha4-orphan-recovery-"));
  const store = new LocalAlphaStore(dataDir);
  try {
    const parserResult = fakeParserResult();
    const saved = store.saveParsedImport({
      projectTitle: "Self Pilot", focalParticipantId: "p_a", relationshipType: "friend",
      bytes: new TextEncoder().encode("synthetic private source"), fileName: "chat.txt", result: parserResult,
    });
    store.createAnalysisRun({ runId: "stale-run", projectId: saved.projectId, pipelineVersion: "1.0.0-alpha.4" });
    store.markAnalysisRunRunning("stale-run", "v0_4_semantic_behavior");

    const orchestrator = new AnalysisOrchestrator({
      store,
      reconstructInteractionStructure() { return { conversationId: "conversation_1", turns: [], sessions: [], responseLinks: [], episodes: [], summary: {} }; },
    });
    const queued = orchestrator.startProject(saved.projectId);
    assert.notEqual(queued.id, "stale-run");
    assert.equal(queued.status, "queued");
    const stale = store.getAnalysisRun("stale-run");
    assert.equal(stale.status, "failed");
    assert.match(stale.errorText, /orphaned analysis run/i);
    await waitForRun(store, queued.id);
  } finally {
    store.close();
    rmSync(dataDir, { recursive: true, force: true });
  }
});
