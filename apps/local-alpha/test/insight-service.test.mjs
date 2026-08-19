import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { InsightService } from "../src/insight-service.mjs";
import { LocalAlphaStore } from "../src/storage.mjs";

function parserResult() {
  return {
    status: "success",
    parserVersion: "0.1.0",
    sourceFile: { id: "source", sha256: "c".repeat(64), byteLength: 64 },
    conversation: { id: "conversation", sourceFileId: "source" },
    participants: [
      { id: "me", conversationId: "conversation", displayName: "Alice", participantKey: "alice", firstSeenSequenceIndex: 0 },
      { id: "other", conversationId: "conversation", displayName: "Bob", participantKey: "bob", firstSeenSequenceIndex: 1 },
    ],
    records: [
      { id: "m1", type: "message", conversationId: "conversation", rawRecordId: "r1", sourceSpanId: "s1", sequenceIndex: 0, participantId: "me", senderRaw: "Alice", text: "That was obviously ironic 🙃", timestamp: { raw: "18.08.26, 10:00", status: "resolved", localDateTime: "2026-08-18T10:00" } },
      { id: "m2", type: "message", conversationId: "conversation", rawRecordId: "r2", sourceSpanId: "s2", sequenceIndex: 1, participantId: "other", senderRaw: "Bob", text: "Okay", timestamp: { raw: "18.08.26, 10:01", status: "resolved", localDateTime: "2026-08-18T10:01" } },
    ],
    summary: { messageCount: 2, systemEventCount: 0, participantCount: 2, firstResolvedLocalDateTime: "2026-08-18T10:00", lastResolvedLocalDateTime: "2026-08-18T10:01" },
    rawRecords: [], sourceSpans: [], issues: [], detectedFormat: {},
  };
}

function patternRecord() {
  return {
    id: "pattern_directness",
    runId: "pattern_run",
    patternType: "directness_tendency",
    scopeLevel: "focal_general",
    focalSubjectId: "subject_focal",
    counterpartSubjectId: null,
    relationshipType: null,
    conversationIds: ["conversation"],
    relationshipIds: ["relationship_x"],
    supportingEvidenceIds: ["evidence_direct"],
    counterevidenceIds: [], ambiguousEvidenceIds: [], excludedEvidenceIds: [],
    evidenceItems: [{ id: "evidence_direct", patternType: "directness_tendency", sourceRef: "pm1", sourceType: "pragmatic_modifier", role: "supporting", rationaleCode: "direct_modifier", conversationId: "conversation", actorSubjectId: "subject_focal", counterpartSubjectId: null, time: "2026-08-18T10:00", evidenceScopeId: "scope", eventFamilies: ["affiliation_or_play"], relationshipId: "relationship_x", relationshipType: "friendship", directionKey: null }],
    distribution: { denominatorType: "classified_pragmatic_modifiers", presentOpportunityCount: 0, eligibleCount: 1, supportingCount: 1, counterevidenceCount: 0, ambiguousCount: 0, excludedCount: 0, supportRate: 1, counterevidenceRate: 0, categoricalCounts: {}, byConversation: [{ key: "conversation", eligibleCount: 1, supportingCount: 1, counterevidenceCount: 0, ambiguousCount: 0, supportRate: 1 }], byDyad: [], byRelationshipType: [], byEventFamily: [{ key: "affiliation_or_play", eligibleCount: 1, supportingCount: 1, counterevidenceCount: 0, ambiguousCount: 0, supportRate: 1 }], byTime: [{ key: "2026-Q3", from: "2026-07-01", to: "2026-09-30", eligibleCount: 1, supportingCount: 1, counterevidenceCount: 0, ambiguousCount: 0, supportRate: 1 }], directional: [], absoluteDirectionalRateDifference: null },
    evidenceBalance: "support_dominant",
    sufficiency: { overall: "insufficient", quantity: "low", denominator: "adequate", dyadDiversity: "single_dyad", temporalCoverage: "insufficient", lowerLayerAmbiguity: "low" },
    temporalProfile: { bins: [], sufficientBinCount: 0, status: "insufficient_temporal_evidence", firstLastDelta: null, observedRange: null, direction: "indeterminate" },
    alternativeHypotheses: [],
    uncertainty: { status: "insufficient", reasons: ["insufficient_evidence"] },
    evidenceScope: { evidenceScopeIds: ["scope"], channels: ["whatsapp"], observedPeriod: { from: "2026-08-18T10:00", to: "2026-08-18T10:01" }, mediaIncluded: false, callsObserved: false, offlineInteractionsObserved: false, knownMissingChannels: [] },
    schemaVersion: "0.5.0", producer: { name: "pattern-engine", version: "0.5.0" }, configHash: "p".repeat(64), inputFingerprint: "input",
  };
}

test("alpha.4 dashboard and evidence explorer resolve pattern evidence back to local original messages", () => {
  const dataDir = mkdtempSync(join(tmpdir(), "pbm-alpha4-insights-"));
  const store = new LocalAlphaStore(dataDir);
  try {
    const parsed = parserResult();
    const saved = store.saveParsedImport({ projectTitle: "Evidence Test", focalParticipantId: "me", relationshipType: "friend", bytes: new TextEncoder().encode("synthetic source"), fileName: "chat.txt", result: parsed });
    const runId = "analysis_alpha4";
    store.createAnalysisRun({ runId, projectId: saved.projectId, pipelineVersion: "1.0.0-alpha.4" });
    const interaction = { conversationId: "conversation", turns: [{ id: "t1", participantId: "me", messageIds: ["m1"], sequenceRange: { from: 0, to: 0 }, timeRange: { from: "2026-08-18T10:00", to: "2026-08-18T10:00" }, uncertainty: { status: "resolved", reasons: [] } }], sessions: [], responseLinks: [], episodes: [], summary: {} };
    const pragmatic = { conversationId: "conversation", run: { id: "prun", model: { adapterId: "local", adapterVersion: "1", modelId: "test-model", modelVersion: "digest", execution: "local" } }, communicativeActs: [], interpretations: [{ id: "pi1", type: "pragmatic_interpretation", target: { kind: "turn", turnId: "t1" }, candidates: [{ interpretation: "literal", selectionStatus: "selected" }], uncertainty: { status: "resolved", reasons: [] } }], modifiers: [{ id: "pm1", type: "pragmatic_modifier", target: { kind: "turn", turnId: "t1" }, modifier: "directness", value: "direct", uncertainty: { status: "resolved", reasons: [] } }], addressees: [], responseFunctions: [] };
    const semanticBehavior = { conversationId: "conversation", run: { id: "srun", model: { adapterId: "local", adapterVersion: "1", modelId: "test-model", modelVersion: "digest", execution: "local" } }, events: [{ id: "event1", familyCandidates: [{ family: "affiliation_or_play", selectionStatus: "selected" }], turnIds: ["t1"], pragmaticAnnotationIds: ["pm1", "pi1"], timeRange: { from: "2026-08-18T10:00", to: "2026-08-18T10:00" }, uncertainty: { status: "resolved", reasons: [] } }], observations: [], opportunities: [] };

    const interactionRef = store.writeAnalysisArtifact({ projectId: saved.projectId, runId, importId: saved.importId, fileName: "interaction-structure.json", value: { interaction } });
    const pragmaticRef = store.writeAnalysisArtifact({ projectId: saved.projectId, runId, importId: saved.importId, fileName: "pragmatic-annotations.json", value: { pragmatic } });
    const semanticRef = store.writeAnalysisArtifact({ projectId: saved.projectId, runId, importId: saved.importId, fileName: "semantic-behavior.json", value: { semanticBehavior } });
    const pattern = patternRecord();
    const patternRef = store.writeProjectAnalysisArtifact({ projectId: saved.projectId, runId, fileName: "behavior-patterns.json", value: { schemaVersion: "1.0.0-alpha.4", projectId: saved.projectId, runId, focalSubjectId: "subject_focal", patterns: { producerVersion: "0.5.0", patterns: [pattern], summary: { patternCount: 1, insufficientPatternCount: 1 } } } });
    for (const [stage, ref] of [["v0_2_interaction", interactionRef], ["v0_3_pragmatic", pragmaticRef], ["v0_4_semantic_behavior", semanticRef], ["v0_5_patterns", patternRef]]) store.upsertAnalysisStage({ runId, importId: saved.importId, stage, status: "completed", artifactRelPath: ref, summary: {} });
    store.finishAnalysisRun(runId, "completed");

    const service = new InsightService({ store });
    const dashboard = service.dashboard(saved.projectId);
    assert.equal(dashboard.status, "ready");
    assert.equal(dashboard.patterns.find((item) => item.patternType === "directness_tendency").selectedPatternId, "pattern_directness");
    assert.equal(JSON.stringify(dashboard).includes("That was obviously ironic"), false, "dashboard must not expose raw message text");

    const detail = service.patternDetail(saved.projectId, "pattern_directness");
    assert.equal(detail.evidence[0].rationaleCode, "direct_modifier");
    assert.equal(JSON.stringify(detail).includes("That was obviously ironic"), false, "evidence index must not expose raw message text");

    const evidence = service.evidenceDetail(saved.projectId, "pattern_directness", "evidence_direct");
    assert.equal(evidence.chat.turns[0].messages[0].text, "That was obviously ironic 🙃");
    assert.equal(evidence.source.modifier, "directness");
    assert.ok(evidence.pragmatics.some((item) => item.type === "pragmatic_interpretation"));

    const feedback = service.saveEvidenceFeedback(saved.projectId, "pattern_directness", "evidence_direct", { feedbackKind: "sarcasm_or_irony", note: "This was irony." });
    assert.equal(feedback.affectsAnalysis, false);
    const reviewed = service.evidenceDetail(saved.projectId, "pattern_directness", "evidence_direct");
    assert.equal(reviewed.feedback.length, 1);
    assert.equal(reviewed.feedback[0].note, "This was irony.");
    assert.equal(reviewed.pattern.distribution.supportRate, 1, "review feedback must not mutate the pattern");
  } finally {
    store.close();
    rmSync(dataDir, { recursive: true, force: true });
  }
});
