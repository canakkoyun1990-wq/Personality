# DECISIONS

**Project:** Longitudinal Behavioral Modeling from Private Communication  
**Initialized:** 18 August 2026

This file records concrete implementation decisions that were intentionally left open by the architecture/specification documents.

## ADR-001 — Node.js 24 LTS

**Status:** Accepted

Use Node.js 24 LTS for V0.1 development and CI.

Rationale:
- LTS rather than the current release line for a lower-maintenance solo-developer baseline.
- Modern ESM, Web `TextDecoder`, and built-in cryptographic hashing are sufficient for the parser.
- The runtime remains newer than Vitest's minimum requirement.

## ADR-002 — pnpm 11 workspace

**Status:** Accepted

Use pnpm 11 as the workspace package manager, pinned through `packageManager` and Corepack.

Rationale:
- Strong monorepo/workspace support.
- Low disk overhead.
- pnpm 11 requires Node 22+, compatible with Node 24.
- Default release-age protection is retained in `pnpm-workspace.yaml`.

## ADR-003 — TypeScript 5.9 for initial V0.x

**Status:** Accepted

Use TypeScript 5.9 with strict compiler options.

Rationale:
- TypeScript 6.0 is a fresh transition release preparing for TypeScript 7 and introduces breaking/deprecation changes.
- The parser does not need 6.0-specific features.
- Re-evaluate after V0.1 is stable.

## ADR-004 — Vitest 4

**Status:** Accepted

Use Vitest 4 for unit, golden fixture, invariant, and acceptance tests.

## ADR-005 — Zod 4 at package boundaries

**Status:** Accepted

Use Zod 4 for runtime schema validation of public package-boundary objects.

Rationale:
- TypeScript-first runtime schemas.
- Stable v4 line.
- Keeps untrusted/imported data validation explicit rather than relying only on compile-time types.

## ADR-006 — Biome 2 for formatting and linting

**Status:** Accepted

Use Biome 2 as a single formatter/linter tool rather than maintaining ESLint + Prettier configuration separately.

## ADR-007 — Built-in SHA-256

**Status:** Accepted

Use `node:crypto` (`createHash('sha256')`) instead of a hashing dependency.

Rationale:
- Required SHA-256 behavior is deterministic and available in the standard runtime.
- Avoids an unnecessary dependency in the privacy-sensitive parser core.

## ADR-008 — No SQLite package in first parser commit

**Status:** Accepted

Do not add SQLite yet. The parser returns structured `ImportResult` objects and remains storage-agnostic. The local-store adapter is introduced when persistence is integrated.

## ADR-009 — CI minimum

**Status:** Accepted

GitHub Actions CI executes on Node 24 and runs:

1. dependency installation,
2. TypeScript typecheck,
3. Biome check,
4. Vitest suite.

No private fixtures or network-dependent parser behavior are permitted.

## ADR-010 — Current architecture document

**Status:** Accepted

`ARCHITECTURE_v0.2.md` is canonical. `ARCHITECTURE_v0.1.md` remains under `docs/history/` only for decision history. Parser V0.1 remains governed by `V0.1_WHATSAPP_PARSER_SPEC.md` because Architecture v0.2 explicitly leaves that spec unchanged.

## ADR-011 — Content-blind deterministic V0.2 baseline

**Status:** Accepted

The first Interaction Structure implementation uses only canonical IDs, source order, participant identity, record type, and timestamp state/value. It does not inspect message bodies.

Rationale:
- creates a reproducible structure baseline before semantic modeling,
- makes failure modes measurable,
- keeps V0.2 clearly below V0.3 pragmatics,
- provides a meaningful baseline for later model-assisted alternatives.

## ADR-012 — Turn and session engineering defaults

**Status:** Accepted for V0.2 baseline, explicitly subject to evaluation

Defaults:
- same-speaker Turn gap: 5 minutes,
- TemporalSession gap: 120 minutes.

These are technical parameters, not psychological claims. Turn thresholds 1/5/15 minutes and session thresholds 30/120/480 minutes remain planned comparison settings for structural validation.

## ADR-013 — Bounded ResponseLink candidates

**Status:** Accepted

V0.2 creates:
- a primary adjacency candidate to the immediately preceding other-speaker Turn within 30 minutes and the same session,
- up to two secondary recency candidates within 120 minutes and a bounded 12-Turn lookback,
- no cross-session candidates by default.

Cross-session candidates may be explicitly enabled and are marked uncertain. No V0.2 link score is exposed as a probability.

## ADR-014 — Temporal InteractionEpisode baseline

**Status:** Accepted for V0.2.0

InteractionEpisodes are local structural context containers inside a TemporalSession. The baseline splits at gaps greater than 30 minutes or unresolved/non-monotonic timestamp boundaries.

V0.2.0 deliberately does not use semantic topic-resumption logic. Later producers may generate alternative versioned episode reconstructions against the same evaluation contract.

## ADR-015 — Deterministic V0.5 pattern baseline

**Status:** Accepted

V0.5 is a deterministic aggregation layer over already-derived V0.2–V0.4 records. It does not introduce a new LLM/model dependency. Pattern definitions, thresholds and evidence-role rules are explicit and versioned.

## ADR-016 — Opportunity-specific denominators

**Status:** Accepted

Pattern rates use only hypothesis-relevant, resolved opportunities. `presentOpportunityCount` records the observable opportunity pool; `eligibleCount` contains only opportunities classifiable as supporting or counterevidence. Uncertain, unresolved or absent opportunities are never silently converted into negative evidence.

## ADR-017 — Explicit cross-conversation identity

**Status:** Accepted

Focal-general and cross-conversation dyad aggregation require an explicit participant→subject identity mapping. Display names, participant labels or similar strings are never treated as proof that participants from different imports are the same person.

## ADR-018 — Relationship type is aggregation-only in V0.5

**Status:** Accepted

Relationship-type metadata may stratify already-derived patterns, but V0.5 rejects metadata marked as having influenced lower-layer inference. This preserves the blind communication-analysis boundary.

## ADR-019 — Descriptive dyad difference, not partner effect

**Status:** Accepted

V0.5 may compare a dyad-specific distribution with the focal-general distribution. It does not label the difference as a causal/statistical Partner Effect or Social Relations Model component.

## ADR-020 — Pattern is not trait

**Status:** Accepted

V0.5 exposes only behavior-pattern constructs and may abstain for insufficient evidence, insufficient opportunities or insufficient observability. Big Five, attachment, diagnostic and other psychometric outputs remain out of scope until later phases.

## ADR-021 — Questionnaire channel remains blind and independent

**Status:** Accepted

V0.6 is a separate measurement channel. `@pbm/psychometrics` must not depend on V0.1–V0.5 communication-analysis packages, and those packages must not consume questionnaire results. Cross-channel comparison begins only in V0.8.

## ADR-022 — Instrument definitions are versioned scoring contracts

**Status:** Accepted

Instrument identity, instrument version, items, response scales, scoring rules, hierarchy and missingness rules are explicit and receive a deterministic definition hash. Scoring changes require a changed definition and cannot silently reinterpret an old administration.

## ADR-023 — Measurement role is an append-only use record

**Status:** Accepted

`independent_user_measurement`, `calibration_training_target` and `held_out_validation_criterion` are modeled as uses of an immutable questionnaire result, not as mutable properties of the score itself. Research use records preserve `studyId`, `split`, `cohort` and model exposure. A result exposed to training/tuning for a model generation cannot later be labeled as held-out validation for that same generation.

## ADR-024 — Reference sets are optional and provenance-bound

**Status:** Accepted

Raw instrument scores remain valid outputs without a norm/reference comparison. Z-scores, percentiles or other reference-relative transformations require an explicit compatible `QuestionnaireReferenceSet` tied to the same instrument version/definition. V0.6 does not invent universal default norms.

## ADR-025 — IPIP executable reference; BFI-2 not bundled by assumption

**Status:** Accepted

V0.6 includes an executable IPIP 50-item Big-Five Factor Marker scoring reference because the official IPIP materials permit public-domain use, including commercial use. The implementation preserves official factor labels and reverse keys, uses conservative declared missingness rules, and does not bundle canned norms.

BFI-2 remains a strong research/reference candidate but is not redistributed as a commercial built-in under V0.6 because its published permission statement covers personal and research use rather than supplying an assumed blanket commercial redistribution grant. A later product decision requires explicit license/permission resolution.

## ADR-026 — Self-report remains an independent subjective channel

**Status:** Accepted

V0.7 stores free user self-reports as subjective evidence with an immutable raw entry and versioned structured claims. A SelfReportClaim is evidence about the user's perspective, not observed behavior, a questionnaire score or objective ground truth. Cross-channel agreement/discrepancy begins only in V0.8.

## ADR-027 — Capture time and referent time are separate

**Status:** Accepted

Each raw self-report may record when it was captured, while each derived claim separately records whether it refers to the current moment, a bounded retrospective period, an event, a habitual/general pattern, lifetime context, a future expectation or an unresolved temporal scope. No unspecified report is silently treated as a current trait statement.

## ADR-028 — Pattern/event feedback anchors by ID without importing lower-layer payloads

**Status:** Accepted

V0.7 may preserve an explicit communication-object ID when a user comments on a pattern or event. This is provenance only. The self-report package does not depend on the Pattern Engine or other communication-analysis packages, does not read their payloads, and cannot modify them. Interpretation of agreement/discrepancy is reserved for V0.8.

## ADR-029 — Self-report revisions are append-only and contradictions are preserved

**Status:** Accepted

A new self-report may explicitly supersede an earlier raw entry, but the previous entry and its derived claims remain immutable. Contradictory reports may coexist. V0.7 does not adjudicate which report is true because temporal change, context, ambivalence, memory and genuine inconsistency remain competing explanations.

## ADR-030 — Integration is a relation layer, not a consensus score

**Status:** Accepted

V0.8 preserves communication patterns, questionnaire results and self-report claims as channel-native evidence and creates explicit relations between them. It does not average methods into a "true personality" or consensus score. Agreement and discrepancy are themselves provenance-bearing outputs.

## ADR-031 — Cross-channel comparison requires explicit construct definitions

**Status:** Accepted

Automatic comparison in V0.8 requires a versioned `IntegrationConstructDefinition`. Surface-label similarity, embeddings or LLM guesses are not accepted as mapping evidence in the deterministic baseline. Scope compatibility is checked before agreement/discrepancy is emitted.

## ADR-032 — Direct communication-to-questionnaire trait bridge is reserved for V0.9

**Status:** Accepted

V0.8 may compare V0.5 behavior patterns with explicitly corresponding self-report constructs, and questionnaire scales with explicitly corresponding self-report constructs. A construct definition that directly bridges a communication pattern to a psychometric questionnaire scale is rejected. Defining and validating that psychometric mapping is the responsibility of V0.9.

## ADR-033 — Questionnaire direction requires an explicit interpretation basis

**Status:** Accepted

A raw questionnaire scale score is not automatically categorized as high/low. V0.8.0 only projects a questionnaire score direction when the comparison definition provides a provenance-bound reference interpretation rule and the corresponding V0.6 reference comparison exists. No default norm or cutoff is invented.

## ADR-034 — Discrepancy is information, not adjudication

**Status:** Accepted

V0.8 never marks one source as the winner when channels disagree. Discrepancy records preserve temporal scope, relationship scope, observability limits and alternative methodological/context explanations. Lower-layer outputs remain immutable.


## ADR-035 — Big Five mapping is a versioned empirical model contract

**Status:** Accepted

V0.9 introduces an explicit `BigFiveModelDefinition`. Pattern→Trait hypotheses, numeric equations, target hierarchy, model generation and source references are versioned. No intuitive coefficient is treated as a production psychometric parameter.

## ADR-036 — Questionnaire targets train/evaluate models but do not enter individual communication inference

**Status:** Accepted

The V0.9 inference boundary consumes Behavior Patterns plus an already-frozen model definition. Questionnaire Results, Self-Report Claims and V0.8 Integration Results are rejected as direct inference inputs. Questionnaire measurement roles remain available in separate calibration/held-out-validation workflows.

## ADR-037 — Hypothesis evidence and numeric trait estimates are distinct

**Status:** Accepted

A directional Pattern→Trait research hypothesis may organize evidence but cannot be numeric-scoring-eligible. Numeric equations require empirical training provenance. The repository reference model contains no hard-coded Pattern→Trait weights.

## ADR-038 — Held-out validation is model-generation specific

**Status:** Accepted

A Questionnaire result exposed as training or tuning target for a model generation cannot serve as independent held-out validation for that same generation. A numeric estimate may be labeled `held_out_validated_estimate` only when the frozen model definition itself records held-out validation status.
