import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { GroqRemoteClient } from "../src/groq-remote-adapter.mjs";
import { LocalModelService } from "../src/model-service.mjs";

function fakeStore() {
  let config = null;
  return { getLocalModelConfig: () => config, saveLocalModelConfig: (v) => { config = v; } };
}

class FakeOllamaClient {
  constructor() {}
  async version() { return "fake"; }
  async listModels() { return []; }
}
class FakeLocalAdapter { constructor(o) { this.options = o; } }
class FakeRemoteAdapter { constructor(o) { this.options = o; this.execution = "cloud"; } }

test("Groq remote client sends strict JSON schema request and parses structured response", async () => {
  let captured = null;
  const server = createServer(async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    captured = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: '{\"ok\":true}' } }] }));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    const client = new GroqRemoteClient({ apiKey: "secret-test", baseUrl: `http://127.0.0.1:${port}`, reasoningEffort: "medium", minRequestIntervalMs: 0 });
    const result = await client.generateStructured({ model: "openai/gpt-oss-120b", schema: { type: "object", additionalProperties: false, required: ["ok"], properties: { ok: { type: "boolean" } } }, system: "sys", prompt: "prompt" });
    assert.deepEqual(result, { ok: true });
    assert.equal(captured.model, "openai/gpt-oss-120b");
    assert.equal(captured.reasoning_effort, "medium");
    assert.equal(captured.include_reasoning, false);
    assert.equal(captured.response_format.type, "json_schema");
    assert.equal(captured.response_format.json_schema.strict, true);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test("remote runtime requires explicit consent and never exposes the API key", async () => {
  const service = new LocalModelService({
    store: fakeStore(),
    OllamaLocalClient: FakeOllamaClient,
    OllamaPragmaticAdapter: FakeLocalAdapter,
    OllamaSemanticBehaviorAdapter: FakeLocalAdapter,
    GroqPragmaticAdapter: FakeRemoteAdapter,
    GroqSemanticBehaviorAdapter: FakeRemoteAdapter,
  });
  service.saveRemoteConfig({ apiKey: "gsk_private", model: "openai/gpt-oss-120b", reasoningEffort: "medium", consent: false });
  let resolved = await service.resolveForAnalysis();
  assert.equal(resolved.ready, false);
  assert.equal(JSON.stringify(service.remoteStatus()).includes("gsk_private"), false);
  service.saveRemoteConfig({ model: "openai/gpt-oss-120b", reasoningEffort: "medium", consent: true });
  resolved = await service.resolveForAnalysis();
  assert.equal(resolved.ready, true);
  assert.equal(resolved.status.execution, "cloud");
  assert.equal(resolved.pragmaticAdapter.options.apiKey, "gsk_private");
});
