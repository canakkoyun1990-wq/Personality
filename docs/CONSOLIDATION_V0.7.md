# Repository Consolidation — V0.7

**Date:** 18 August 2026

This repository extends the canonical V0.6 consolidated Git snapshot with the independent free Self-Report layer.

## Added in V0.7

1. Canonical specification: `docs/specs/V0.7_SELF_REPORT_LAYER_SPEC.md`.
2. New workspace package: `packages/self-report`.
3. Immutable `SelfReportEntry` preserving exact user wording, capture provenance and elicitation context.
4. Explicit separation between capture time and the temporal referent of a self-report claim.
5. Structured `SelfReportClaim` types for self-description, felt experience, behavioral tendency, context differences, event interpretation, representativeness feedback, observability context and reported factual context.
6. Explicit temporal scope, relationship/situation/channel context scope and user stance.
7. Optional descriptive construct tags without score semantics.
8. Communication anchor IDs for pattern/event feedback without importing communication payloads or depending on communication-analysis packages.
9. Append-only supersession and preservation of contradictory self-reports.
10. Versioned `SelfReportExtractionRun` provenance supporting explicit user structure, human annotation, import mapping and future model adapters.
11. Model-support/calibration distinction consistent with earlier semantic layers.
12. Evidence edges from structured claims to immutable raw entries and explicit anchors.
13. Strict no-questionnaire, no-pattern-mutation and no-agreement/discrepancy contracts before V0.8.
14. Committed V0.7 acceptance/invariant test code.

## Boundary retained

The three channels remain analytically independent:

```text
Private Communication → V0.1–V0.5 → Behavior Patterns

Questionnaires → V0.6 → Independent Questionnaire Results

Free Self-Report → V0.7 → Independent Self-Report Claims
```

A V0.7 claim may preserve the ID of a communication object the user explicitly commented on, but this is provenance only. V0.7 does not import the target object's content, does not compare it with the claim, and cannot mutate it.

`V0.8 Integration Engine` remains the first layer allowed to compute agreement, partial agreement, discrepancy, context-specific agreement or missing-evidence relationships across channels.

No V0.1–V0.6 implementation package was modified during this consolidation.

## Validation

- V0.7 isolated package: **55/55 tests pass** (45 canonical Acceptance Criteria + 10 additional invariants).
- V0.6 Questionnaire Layer fresh regression rerun: **55/55 tests pass**.
- V0.5 Pattern Engine fresh regression rerun: **52/52 tests pass**.
- Historical lower-layer logs remain archived; no historical suite is falsely represented as a new execution.
- Source regression guard confirms no changes under V0.1–V0.6 implementation package directories.
- `git diff --check` passes at consolidation time.

The consolidation runtime provides Node 22 and a global TypeScript compiler rather than the repository's declared Node 24 + pnpm 11 toolchain. V0.5, V0.6 and V0.7 were built/tested directly with TypeScript and Node's built-in test runner. A fresh full-workspace `pnpm install && pnpm check` remains the intended verification in the target development environment.

## Next milestone

`V0.8 Integration Engine`. V0.9 Initial Big Five Model remains explicitly unstarted.
