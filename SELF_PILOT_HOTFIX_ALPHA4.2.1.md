# Self-Pilot Runtime Hotfix — alpha.4.2.1

**Date:** 18 August 2026  
**Base:** `big-five-beziehung-app_v1.0.0-alpha.4.2_LOCAL_ALPHA_GIT`  
**Product stage:** still Alpha.4; this is a runtime/self-pilot hotfix only.

## Trigger

The first real local self-pilot reached V0.4.1 with `qwen3.5:4b` on Ollama 0.32.14. Ollama's server log showed silent prompt truncation:

```text
truncating input prompt
limit=2050 prompt=8304
```

The run UI remained `RUNNING`, while the model runner could disappear from `ollama ps`. The pre-hotfix V0.4 output from that run must therefore not be treated as valid evidence.

## Changes

1. Ollama API generation explicitly requests an 8192-token context window.
2. Output budget is bounded with `num_predict = 1024`.
3. Model keep-alive is set to `15m` for sequential local batches.
4. Local-model request timeout is raised from 180s to 300s for weak CPU hardware.
5. V0.3 local batching is reduced from 6 to 2 target turns.
6. V0.4 local batching is reduced from 3 to 1 semantic input.
7. V0.4 maximum turns per model input is reduced from 40 to 12.
8. A queued/running analysis left behind by a terminated Local Alpha process is marked failed on the next Run request and a fresh run is created instead of permanently blocking reruns.

## Non-changes

- V0.1–V0.5 domain semantics are unchanged.
- No Pattern→Trait scoring is added.
- No cloud fallback is added.
- Self-report / questionnaire blindness is unchanged.
- Relationship metadata still does not feed backwards into V0.2–V0.4.

## Known remaining self-pilot issues

- No per-batch progress indicator yet.
- V0.2 UI exposes turns but not enough session/response-link/episode inspectability.
- The first real V0.3 run showed `resolved pragmatics = 0`; this requires evidence-level inspection after a clean rerun before deciding whether it is a model-quality or UI/summary issue.
