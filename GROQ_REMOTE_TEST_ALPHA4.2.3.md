# Alpha.4.2.3 Groq Remote Test Mode

Self-pilot development hotfix layered on `alpha.4.2.1`.

## Purpose

Run V0.3/V0.4 through Groq's remote API so the first real product-quality self-pilot is not bottlenecked by the test laptop. V0.1/V0.2 remain local/deterministic and V0.5 remains deterministic over returned evidence.

## Runtime

- Local mode remains Ollama loopback-only.
- Remote Test Mode uses `https://api.groq.com/openai/v1/chat/completions`.
- Default model: `openai/gpt-oss-120b`.
- Fallback: `openai/gpt-oss-20b`.
- Structured Outputs: strict JSON Schema.
- Reasoning output is excluded; reasoning effort is configurable low/medium/high.
- No tools, browsing, or silent provider fallback.
- API key is held only in server memory and is cleared on app restart.
- Explicit consent is required before remote analysis.

## Free-tier robustness

Requests are serialized and rate-limited conservatively, and HTTP 429 responses are retried with backoff / Retry-After when provided. Quota exhaustion still fails visibly rather than silently changing model/provider.

## Privacy boundary

Remote mode sends message text/context needed for V0.3/V0.4 to Groq. The local-alpha server remains bound to loopback. This is a development/quality-comparison mode, not a redefinition of the project's local-first default.
