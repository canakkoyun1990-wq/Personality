# Alpha.4.2.5 Groq JSON Reliability Fix

Self-pilot hotfix after Groq V0.4 returned HTTP 400 `Failed to validate JSON`.

Changes:
- V0.4 Groq requests now analyze exactly one semantic input per request.
- V0.4 remote context reduced from 6 to 4 turns per model input.
- V0.4 Groq reasoning effort forced to `low` to preserve output budget on the Free Plan.
- V0.4 structured output schema simplified by removing the redundant `outputs[]/inputIndex` wrapper.
- Completion budget is derived conservatively from estimated request + schema size against the 8K TPM envelope.
- V0.4 may request up to 3200 completion tokens where the free-tier budget permits, reducing JSON truncation risk.
- Groq `failed_generation` details are preserved in local error messages for future diagnosis.
- Existing completed remote V0.3 artifacts remain reusable on retry.

Validation:
- Focused orchestration + Groq adapter suite: 7/7 passed.
- Full local-alpha glob cannot be executed in this consolidation environment because workspace package links/node_modules are absent for two historical integration tests. The focused tests covering all modified runtime paths are green.
