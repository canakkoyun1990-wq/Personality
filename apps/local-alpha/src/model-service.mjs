const DEFAULT_CONFIG = Object.freeze({
  provider: "ollama",
  baseUrl: "http://127.0.0.1:11434",
  model: null,
  modelDigest: null,
});

export class LocalModelService {
  constructor({ store, OllamaLocalClient, OllamaPragmaticAdapter, OllamaSemanticBehaviorAdapter, GroqPragmaticAdapter, GroqSemanticBehaviorAdapter }) {
    this.store = store;
    this.OllamaLocalClient = OllamaLocalClient;
    this.OllamaPragmaticAdapter = OllamaPragmaticAdapter;
    this.OllamaSemanticBehaviorAdapter = OllamaSemanticBehaviorAdapter;
    this.GroqPragmaticAdapter = GroqPragmaticAdapter;
    this.GroqSemanticBehaviorAdapter = GroqSemanticBehaviorAdapter;
    this.runtimeMode = "local";
    this.remoteConfig = { model: "openai/gpt-oss-120b", reasoningEffort: "medium", apiKey: null, consent: false };
  }

  getConfig() {
    return { ...DEFAULT_CONFIG, ...(this.store.getLocalModelConfig() ?? {}) };
  }

  async status() {
    const config = this.getConfig();
    try {
      const client = new this.OllamaLocalClient({ baseUrl: config.baseUrl, requestTimeoutMs: 4_000 });
      const [version, models] = await Promise.all([client.version(), client.listModels()]);
      const selected = config.model ? models.find((model) => model.model === config.model || model.name === config.model) ?? null : null;
      return {
        provider: "ollama",
        execution: "local",
        available: true,
        version,
        baseUrl: config.baseUrl,
        models,
        selectedModel: selected?.model ?? config.model,
        selectedDigest: selected?.digest ?? null,
        ready: Boolean(selected),
        privacy: {
          loopbackOnly: true,
          rawTextCloudProcessing: false,
          networkScope: "localhost",
        },
      };
    } catch (error) {
      return {
        provider: "ollama",
        execution: "local",
        available: false,
        version: null,
        baseUrl: config.baseUrl,
        models: [],
        selectedModel: config.model,
        selectedDigest: config.modelDigest,
        ready: false,
        error: error instanceof Error ? error.message : String(error),
        privacy: {
          loopbackOnly: true,
          rawTextCloudProcessing: false,
          networkScope: "localhost",
        },
      };
    }
  }

  async saveConfig({ baseUrl, model }) {
    const candidate = {
      provider: "ollama",
      baseUrl: typeof baseUrl === "string" && baseUrl.trim() ? baseUrl.trim() : DEFAULT_CONFIG.baseUrl,
      model: typeof model === "string" && model.trim() ? model.trim() : null,
      modelDigest: null,
    };
    // Constructor enforces the loopback-only boundary even when Ollama is currently offline.
    new this.OllamaLocalClient({ baseUrl: candidate.baseUrl, requestTimeoutMs: 4_000 });
    if (candidate.model) {
      const client = new this.OllamaLocalClient({ baseUrl: candidate.baseUrl, requestTimeoutMs: 4_000 });
      const models = await client.listModels();
      const selected = models.find((entry) => entry.model === candidate.model || entry.name === candidate.model);
      if (!selected) throw new Error(`Selected Ollama model is not installed locally: ${candidate.model}`);
      candidate.model = selected.model;
      candidate.modelDigest = selected.digest;
    }
    this.store.saveLocalModelConfig(candidate);
    return this.status();
  }

  remoteStatus() {
    return {
      provider: "groq",
      execution: "cloud",
      model: this.remoteConfig.model,
      reasoningEffort: this.remoteConfig.reasoningEffort,
      keyConfigured: Boolean(this.remoteConfig.apiKey),
      consent: Boolean(this.remoteConfig.consent),
      ready: Boolean(this.remoteConfig.apiKey && this.remoteConfig.consent),
      privacy: {
        loopbackOnly: false,
        rawTextCloudProcessing: true,
        networkScope: "api.groq.com",
        apiStore: false,
        retentionNote: "Groq provider policy applies; configure account data controls separately if needed",
      },
    };
  }

  async runtimeStatus() {
    return { mode: this.runtimeMode, local: await this.status(), remote: this.remoteStatus() };
  }

  saveRemoteConfig({ apiKey, model, reasoningEffort, consent }) {
    const allowedModels = new Set(["openai/gpt-oss-120b", "openai/gpt-oss-20b"]);
    const allowedEfforts = new Set(["low", "medium", "high"]);
    const nextModel = typeof model === "string" && allowedModels.has(model) ? model : "openai/gpt-oss-120b";
    const nextEffort = typeof reasoningEffort === "string" && allowedEfforts.has(reasoningEffort) ? reasoningEffort : "medium";
    const nextKey = typeof apiKey === "string" && apiKey.trim() ? apiKey.trim() : this.remoteConfig.apiKey;
    this.remoteConfig = { model: nextModel, reasoningEffort: nextEffort, apiKey: nextKey, consent: consent === true };
    this.runtimeMode = "remote";
    return this.remoteStatus();
  }

  useLocalRuntime() { this.runtimeMode = "local"; return this.runtimeMode; }

  async resolveForAnalysis() {
    if (this.runtimeMode === "remote") {
      const status = this.remoteStatus();
      if (!status.ready || !this.remoteConfig.apiKey || !this.remoteConfig.consent) {
        return { ready: false, blocker: { code: "REMOTE_MODEL_NOT_AUTHORIZED", message: "Groq Remote Test Mode requires an API key and explicit consent that chat excerpts leave this device." }, status };
      }
      const adapterOptions = {
        apiKey: this.remoteConfig.apiKey,
        model: this.remoteConfig.model,
        reasoningEffort: this.remoteConfig.reasoningEffort,
        requestTimeoutMs: 300_000,
      };
      return {
        ready: true,
        status,
        pragmaticAdapter: new this.GroqPragmaticAdapter(adapterOptions),
        semanticBehaviorAdapter: new this.GroqSemanticBehaviorAdapter(adapterOptions),
      };
    }
    const status = await this.status();
    if (!status.available) {
      return {
        ready: false,
        blocker: {
          code: "LOCAL_OLLAMA_UNAVAILABLE",
          message: "V0.2 is complete, but the local Ollama runtime was not reachable on the configured loopback address.",
        },
        status,
      };
    }
    if (!status.ready || !status.selectedModel) {
      return {
        ready: false,
        blocker: {
          code: "LOCAL_MODEL_NOT_SELECTED",
          message: "V0.2 is complete. Select an installed local Ollama model before running V0.3/V0.4.",
        },
        status,
      };
    }
    const adapterOptions = {
      baseUrl: status.baseUrl,
      model: status.selectedModel,
      ...(status.selectedDigest ? { modelVersion: status.selectedDigest } : {}),
      temperature: 0,
      seed: 1701,
      requestTimeoutMs: 300_000,
      numCtx: 8_192,
      numPredict: 1_024,
      keepAlive: "15m",
    };
    return {
      ready: true,
      status,
      pragmaticAdapter: new this.OllamaPragmaticAdapter(adapterOptions),
      semanticBehaviorAdapter: new this.OllamaSemanticBehaviorAdapter(adapterOptions),
    };
  }
}
