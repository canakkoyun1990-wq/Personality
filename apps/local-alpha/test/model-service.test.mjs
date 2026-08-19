import assert from "node:assert/strict";
import test from "node:test";
import { LocalModelService } from "../src/model-service.mjs";

class MemoryStore {
  config = null;
  getLocalModelConfig() { return this.config; }
  saveLocalModelConfig(value) { this.config = structuredClone(value); }
}

function buildHarness({ models = [{ name: "model-a:latest", model: "model-a:latest", digest: "digest-a", size: 123, modifiedAt: null }], fail = null } = {}) {
  class FakeClient {
    constructor(options = {}) {
      const url = new URL(options.baseUrl ?? "http://127.0.0.1:11434");
      if (!["127.0.0.1", "localhost", "::1", "[::1]"].includes(url.hostname)) throw new Error(`Local Ollama adapter refuses non-loopback host: ${url.hostname}`);
    }
    async version() { if (fail) throw new Error(fail); return "0.11-test"; }
    async listModels() { if (fail) throw new Error(fail); return structuredClone(models); }
  }
  class FakePragmaticAdapter { constructor(options) { this.options = options; } }
  class FakeSemanticAdapter { constructor(options) { this.options = options; } }
  const store = new MemoryStore();
  const service = new LocalModelService({ store, OllamaLocalClient: FakeClient, OllamaPragmaticAdapter: FakePragmaticAdapter, OllamaSemanticBehaviorAdapter: FakeSemanticAdapter });
  return { service, store, FakePragmaticAdapter, FakeSemanticAdapter };
}

test("local model service reports Ollama availability without selecting a model implicitly", async () => {
  const { service } = buildHarness();
  const status = await service.status();
  assert.equal(status.available, true);
  assert.equal(status.ready, false);
  assert.equal(status.selectedModel, null);
  assert.equal(status.models.length, 1);
  assert.deepEqual(status.privacy, { loopbackOnly: true, rawTextCloudProcessing: false, networkScope: "localhost" });

  const resolved = await service.resolveForAnalysis();
  assert.equal(resolved.ready, false);
  assert.equal(resolved.blocker.code, "LOCAL_MODEL_NOT_SELECTED");
});

test("local model service persists an explicit installed-model selection and resolves production adapters", async () => {
  const { service, store, FakePragmaticAdapter, FakeSemanticAdapter } = buildHarness();
  const saved = await service.saveConfig({ baseUrl: "http://127.0.0.1:11434", model: "model-a:latest" });
  assert.equal(saved.ready, true);
  assert.equal(store.config.model, "model-a:latest");
  assert.equal(store.config.modelDigest, "digest-a");

  const resolved = await service.resolveForAnalysis();
  assert.equal(resolved.ready, true);
  assert.ok(resolved.pragmaticAdapter instanceof FakePragmaticAdapter);
  assert.ok(resolved.semanticBehaviorAdapter instanceof FakeSemanticAdapter);
  assert.equal(resolved.pragmaticAdapter.options.temperature, 0);
  assert.equal(resolved.pragmaticAdapter.options.seed, 1701);
  assert.equal(resolved.pragmaticAdapter.options.modelVersion, "digest-a");
});

test("local model service refuses remote endpoints before saving configuration", async () => {
  const { service, store } = buildHarness();
  await assert.rejects(
    service.saveConfig({ baseUrl: "https://example.com:11434", model: null }),
    /refuses non-loopback host/,
  );
  assert.equal(store.config, null);
});

test("local model service exposes an explicit blocker when the loopback runtime is unavailable", async () => {
  const { service } = buildHarness({ fail: "connection refused" });
  const status = await service.status();
  assert.equal(status.available, false);
  assert.equal(status.ready, false);
  assert.match(status.error, /connection refused/);

  const resolved = await service.resolveForAnalysis();
  assert.equal(resolved.ready, false);
  assert.equal(resolved.blocker.code, "LOCAL_OLLAMA_UNAVAILABLE");
});
