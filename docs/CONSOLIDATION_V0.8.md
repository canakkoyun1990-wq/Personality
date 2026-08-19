# Repository Consolidation — V0.8

**Date:** 18 August 2026

This repository extends the canonical V0.7 consolidated Git snapshot with the first explicit cross-channel Integration Engine.

## Added in V0.8

1. Canonical specification: `docs/specs/V0.8_INTEGRATION_ENGINE_SPEC.md`.
2. New workspace package: `packages/integration-engine`.
3. Versioned `IntegrationConstructDefinition`s that explicitly state which channel-native constructs may be compared.
4. Scope-aware Communication Pattern ↔ Self-Report comparison.
5. Scope-aware Questionnaire Scale ↔ Self-Report comparison with explicit reference-bound questionnaire interpretation.
6. Cross-channel relation types for agreement, partial agreement, context-specific agreement, discrepancy, missing evidence, insufficient observability and non-comparability.
7. Explicit temporal, relationship/context and anchor alignment before relation classification.
8. Observability-context records that can contextualize communication evidence without mutating V0.5 `EvidenceScope`.
9. Method-preserving construct summaries with relation counts/status rather than a fused master score.
10. Research-use audit for held-out questionnaire validation, including same-model-generation contamination detection.
11. Deterministic plan/run/comparison identities and provenance-bearing cross-channel evidence edges.
12. Hard rejection of a direct Communication Pattern ↔ Questionnaire trait bridge in V0.8.
13. Strict source immutability and one-way downstream dependency boundaries.
14. Committed V0.8 acceptance/invariant test code.

## Boundary changed — integration is now allowed

The channels remain independently produced:

```text
Private Communication → V0.1–V0.5 → Behavior Patterns

Questionnaires → V0.6 → Independent Questionnaire Results

Free Self-Report → V0.7 → Independent Self-Report Claims
```

V0.8 is the first layer allowed to place explicit comparison relations across those channel-native results:

```text
Behavior Pattern ───────┐
                        ├─→ V0.8 Integration Relations
Self-Report Claim ──────┤
                        │
Questionnaire Scale ────┘
```

However, the deterministic V0.8 baseline does **not** treat all three as freely interchangeable measurements of one latent variable. It allows only explicitly declared, methodologically commensurable pairings.

## Boundary retained — no V0.9 psychometric bridge

V0.8 rejects:

```text
Communication Behavior Pattern
        ↓
Big-Five / Questionnaire Trait Mapping
```

That bridge requires empirical model development and validation and remains the responsibility of `V0.9 Initial Big Five Model`.

V0.8 also does not:

- average channels into a true-personality score,
- overwrite disagreement,
- choose a winning method,
- mutate V0.5, V0.6 or V0.7 objects,
- infer questionnaire direction from raw scores without an explicit compatible reference interpretation,
- invent numeric offline/relationship coverage.

## Validation

- V0.8 isolated package: **70/70 tests pass** (60 canonical Acceptance Criteria + 10 additional invariants).
- V0.7 Self-Report Layer fresh regression rerun: **55/55 tests pass**.
- V0.6 Questionnaire Layer fresh regression rerun: **55/55 tests pass**.
- V0.5 Pattern Engine fresh regression rerun: **52/52 tests pass**.
- Source regression guard confirms no changes under V0.1–V0.7 implementation package directories.
- `git diff --check` is required to pass at consolidation time.

The consolidation runtime provides Node 22 and a global TypeScript compiler rather than the repository's declared Node 24 + pnpm 11 toolchain. V0.5–V0.8 were built/tested directly with TypeScript and Node's built-in test runner. A fresh full-workspace `pnpm install && pnpm check` remains the intended verification in the target development environment.

## Next milestone

`V0.9 Initial Big Five Model`. It remains explicitly unstarted in V0.8.
