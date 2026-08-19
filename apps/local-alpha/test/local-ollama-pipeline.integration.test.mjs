import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { reconstructInteractionStructure } from "@pbm/interaction-structure";
import { annotatePragmaticCommunication } from "@pbm/pragmatic-engine";
import { annotateSemanticBehavior } from "@pbm/semantic-behavior-engine";
import { aggregateBehaviorPatterns } from "@pbm/pattern-engine";
import { OllamaLocalClient, OllamaPragmaticAdapter, OllamaSemanticBehaviorAdapter } from "@pbm/ollama-local-adapter";
import { AnalysisOrchestrator } from "../src/analysis-service.mjs";
import { ImportPreviewService } from "../src/import-service.mjs";
import { LocalModelService } from "../src/model-service.mjs";
import { LocalAlphaStore } from "../src/storage.mjs";

const fixturePath = new URL("../../../tests/synthetic-fixtures/android_dmy_24h_basic.txt", import.meta.url);

function sendJson(res, status, value) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(value));
}

function payloadFromPrompt(prompt) {
  const newline = prompt.indexOf("\n");
  return JSON.parse(newline >= 0 ? prompt.slice(newline + 1) : prompt);
}

function createFakeOllama() {
  return createServer(async (req, res) => {
    if (req.method === "GET" && req.url === "/api/version") return sendJson(res, 200, { version: "fake-alpha3" });
    if (req.method === "GET" && req.url === "/api/tags") {
      return sendJson(res, 200, { models: [{ name: "fake-local:latest", model: "fake-local:latest", digest: "fake-digest", size: 1000, modified_at: "2026-08-18T18:00:00Z" }] });
    }
    if (req.method === "POST" && req.url === "/api/generate") {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      assert.equal(body.stream, false);
      assert.equal(body.think, false);
      assert.equal(typeof body.format, "object");
      const prompt = String(body.prompt ?? "");

      if (prompt.startsWith("Annotate these target turns.")) {
        const payload = payloadFromPrompt(prompt);
        return sendJson(res, 200, { response: JSON.stringify({ items: payload.map((input) => {
          const target = input.turns.find((turn) => turn.id === input.targetTurnId) ?? input.turns.at(-1);
          const other = (input.allowedParticipantIds ?? []).find((id) => id !== target?.participantId) ?? target?.participantId;
          return {
            targetTurnId: input.targetTurnId,
            communicativeActs: { candidates: [{ act: "inform", selectionStatus: "selected" }], uncertainty: { status: "resolved", reasons: [] } },
            interpretation: { candidates: [{ interpretation: "literal", selectionStatus: "selected" }], uncertainty: { status: "resolved", reasons: [] } },
            modifiers: [{ modifier: "directness", value: "direct", uncertainty: { status: "resolved", reasons: [] } }],
            addressee: { targetType: "participant", participantIds: other ? [other] : [], basis: ["dyadic_default"], uncertainty: { status: other ? "resolved" : "unresolved", reasons: other ? [] : ["insufficient_context"] } },
            responseFunctions: [],
          };
        }) }) });
      }

      if (prompt.startsWith("Analyze each input independently.")) {
        const payload = payloadFromPrompt(prompt);
        return sendJson(res, 200, { response: JSON.stringify({ outputs: payload.map((input) => {
          assert.ok(input.pragmaticAnnotations?.length > 0, "V0.4.1 must pass actual V0.3 annotation context to the semantic adapter");
          assert.ok(input.pragmaticAnnotations.some((annotation) => annotation.content && Object.keys(annotation.content).length > 0));
          const actor = input.participantIds[0];
          const target = input.participantIds[1];
          return {
            inputIndex: input.inputIndex,
            events: [{ key: "event", familyCandidates: [{ family: "affiliation_or_play", selectionStatus: "selected" }], interactionEpisodeIds: input.episodeIds, turnIds: input.turnIds, pragmaticAnnotationIds: input.pragmaticAnnotationIds, participantIds: input.participantIds, uncertainty: { status: "resolved", reasons: [] } }],
            observations: actor ? [{ key: "behavior", eventKey: "event", behaviorType: "playful_affiliation", actorId: actor, targetIds: target ? [target] : [], targetStatus: target ? "resolved" : "unresolved", pragmaticAnnotationIds: input.pragmaticAnnotationIds, occurrence: "observed", uncertainty: { status: "resolved", reasons: [] } }] : [],
            opportunities: [],
          };
        }) }) });
      }
      return sendJson(res, 500, { error: "Unexpected fake-model prompt" });
    }
    return sendJson(res, 404, { error: "Not found" });
  });
}

async function waitForRun(store, runId) {
  for (let i = 0; i < 200; i += 1) {
    const run = store.getAnalysisRun(runId);
    if (run && !["queued", "running"].includes(run.status)) return run;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("analysis run did not settle");
}

test("alpha.3 real V0.1–V0.5 domain path works against a structured loopback Ollama protocol", async () => {
  const fakeOllama = createFakeOllama();
  await new Promise((resolve, reject) => fakeOllama.listen(0, "127.0.0.1", (error) => error ? reject(error) : resolve()));
  const address = fakeOllama.address();
  assert.ok(address && typeof address !== "string");
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const dataDir = mkdtempSync(join(tmpdir(), "pbm-alpha3-local-model-"));
  const store = new LocalAlphaStore(dataDir);
  try {
    const previews = new ImportPreviewService();
    const preview = previews.preview({ bytes: new Uint8Array(readFileSync(fixturePath)), fileName: "chat.txt", dateOrder: "auto" });
    const cached = previews.consume(preview.previewId);
    assert.ok(cached);
    const saved = store.saveParsedImport({ projectTitle: "Alpha3 integration", focalParticipantId: preview.participants[0].id, relationshipType: "friend", bytes: cached.bytes, fileName: cached.fileName, result: cached.result });

    const modelService = new LocalModelService({ store, OllamaLocalClient, OllamaPragmaticAdapter, OllamaSemanticBehaviorAdapter });
    const modelStatus = await modelService.saveConfig({ baseUrl, model: "fake-local:latest" });
    assert.equal(modelStatus.ready, true);

    const orchestrator = new AnalysisOrchestrator({ store, reconstructInteractionStructure, annotatePragmaticCommunication, annotateSemanticBehavior, aggregateBehaviorPatterns, modelService });
    const run = await waitForRun(store, orchestrator.startProject(saved.projectId).id);

    assert.equal(run.status, "completed");
    for (const stage of ["v0_1_import", "v0_2_interaction", "v0_3_pragmatic", "v0_4_semantic_behavior", "v0_5_patterns"]) {
      assert.equal(run.stages.find((item) => item.stage === stage)?.status, "completed", stage);
    }
    assert.equal(run.stages.find((item) => item.stage === "v0_4_semantic_behavior")?.summary?.eventCount, 1);
    assert.ok((run.stages.find((item) => item.stage === "v0_5_patterns")?.summary?.patternCount ?? 0) > 0);
    assert.equal(JSON.stringify(run).includes("Hallo Bob"), false, "public run state must not contain source message text");
  } finally {
    store.close();
    await new Promise((resolve) => fakeOllama.close(resolve));
    rmSync(dataDir, { recursive: true, force: true });
  }
});
