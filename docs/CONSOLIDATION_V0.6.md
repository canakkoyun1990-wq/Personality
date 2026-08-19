# Repository Consolidation — V0.6

**Date:** 18 August 2026

This repository extends the canonical V0.5 consolidated Git snapshot with the first independent standardized-questionnaire layer.

## Added in V0.6

1. Canonical specification: `docs/specs/V0.6_QUESTIONNAIRE_LAYER_SPEC.md`.
2. New workspace package: `packages/psychometrics`.
3. Generic versioned contracts for instruments, versions, response scales, items and administrations.
4. First-class responses with provenance and explicit invalid/duplicate/unknown-item handling.
5. Executable forward/reverse item scoring, explicit weights, sum/mean aggregation and scale/facet/domain hierarchy.
6. Explicit Missingness plus separate completion, scorability and response-quality states; no silent imputation.
7. Optional provenance-bound reference sets for z-score/percentile comparisons; no fabricated default norms.
8. License metadata and use-policy checks.
9. Independent measurement-use ledger with `measurementRole`, `studyId`, `split`, `cohort` and per-model-generation exposure.
10. Guard preventing training/tuning targets from later masquerading as held-out validation for the same model generation.
11. Executable IPIP 50-item Big-Five Factor Marker scoring reference with official factor labels and public-domain license metadata.
12. BFI-2 retained as a research/reference candidate but not bundled as a presumed commercial instrument.
13. Committed V0.6 acceptance/invariant test code.

## Boundary retained

Questionnaire measurement remains a separate channel:

```text
Private Communication → V0.1–V0.5 → Behavior Patterns

Questionnaires → V0.6 → Independent Questionnaire Results
```

There is no V0.6 data edge from questionnaire results into V0.1–V0.5. V0.6 also performs no pattern-to-trait inference, no Self-Report integration and no cross-channel comparison. Those remain V0.7–V0.9 roadmap work, with comparison first allowed in V0.8.

No V0.1–V0.5 implementation package was modified during this consolidation.

## Validation

- V0.6 isolated package: **55/55 tests pass** (47 canonical Acceptance Criteria + 8 additional invariants).
- V0.5 Pattern Engine fresh regression rerun: **52/52 tests pass**.
- Historical lower-layer logs remain archived; no historical suite is falsely represented as a new execution.
- Source regression guard confirms no changes under V0.1–V0.5 implementation package directories.
- `git diff --check` passes at consolidation time.

The consolidation runtime provides Node 22 and a global TypeScript compiler rather than the repository's declared Node 24 + pnpm 11 toolchain. V0.5 and V0.6 were built/tested directly with TypeScript and Node's built-in test runner. A fresh full-workspace `pnpm install && pnpm check` remains the intended verification in the target development environment.

## Next milestone

`V0.7 Self-Report Layer`. V0.8 Integration Engine and V0.9 Initial Big Five Model remain explicitly unstarted.
