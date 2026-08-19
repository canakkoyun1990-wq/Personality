# Repository Consolidation — V0.5

**Date:** 18 August 2026

This repository extends the canonical V0.4 consolidated Git snapshot with the first Pattern Engine baseline.

## Added in V0.5

1. Canonical specification: `docs/specs/V0.5_PATTERN_ENGINE_SPEC.md`.
2. New workspace package: `packages/pattern-engine`.
3. Deterministic pattern aggregation for:
   - responsivity,
   - reciprocity,
   - conversation initiation tendency,
   - repair initiation tendency,
   - conflict avoidance,
   - reassurance seeking tendency,
   - self-disclosure tendency,
   - directness tendency,
   - boundary-setting tendency,
   - withdrawal tendency.
4. Opportunity-aware denominators and explicit separation of supporting, counter, ambiguous and excluded evidence.
5. Distributional output by conversation, dyad, relationship type, event family and time.
6. Focal-general aggregation only after explicit cross-conversation identity resolution.
7. Relationship-type metadata only as an aggregation dimension; lower-layer inference leakage is rejected.
8. Temporal stability/change heuristics with explicit engineering thresholds.
9. EvidenceScope propagation, alternative hypotheses, sufficiency and abstention.
10. Committed V0.5 acceptance/invariant test code.

## Boundary retained

V0.5 produces behavior patterns, not personality traits. It does not produce Big Five, attachment, diagnosis, psychometric scores, causal partner effects, Self-Report integration or Questionnaire integration.

No V0.1–V0.4 implementation package was modified during this consolidation.

## Validation

- V0.5 isolated package: **52/52 tests pass** (45 canonical Acceptance Criteria + 7 additional bridge/invariant checks).
- Standalone V0.3 implementation reference re-run: **31/31 tests pass**.
- Archived V0.4 consolidation reference: **71/71 tests pass** (31 V0.3 + 40 V0.4).
- The exact isolated V0.4 40-test source was not present in the V0.4 consolidated Git snapshot, so that slice cannot be freshly re-run from this repository alone. The archived result is retained as historical validation evidence, not represented as a new execution.
- Lower implementation directories V0.1–V0.4 have no source diff from the input V0.4 Git snapshot.
- `git diff --check` passes.

The consolidation runtime provides Node 22 and a global TypeScript compiler rather than the repository's declared Node 24 + pnpm 11 toolchain. The V0.5 package is dependency-light and was directly built/tested with TypeScript and Node's built-in test runner. A fresh full-workspace `pnpm install && pnpm check` remains the intended local environment verification step.

## Next milestone

`V0.6 Questionnaire Layer`, followed by V0.7 Self-Report Layer, V0.8 Integration Engine and V0.9 Initial Big Five Model.
