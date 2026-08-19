# CV-0 / V0.9.1 Regression & Validation Report

**Date:** 18 August 2026  
**Snapshot:** CV-0 research-contract hardening on V0.9  
**Repository base commit:** `6f45e2f`

## Scope

This consolidation implements the technical CV-0 research contracts required before real calibration data can be accepted. It does **not** fit a Big-Five model and introduces **no Pattern→Trait coefficients**.

Implemented changes:

1. German full BFI-2 research scoring reference in `@pbm/psychometrics`.
2. New `@pbm/research-contracts` package for the local-first research bundle, privacy guards, participant split rules, feature-set identity, analysis manifest, and deterministic freeze hashes.
3. V0.9.1 additive calibration-contract patch with target-specific validation records, extended training provenance, feature contracts, inference-context compatibility and target-specific held-out estimate eligibility.
4. Canonical CV-0 research documents committed under `docs/research/`.

## Fresh executions

| Package / layer | Result |
|---|---:|
| V0.5 Pattern Engine | **52 / 52 passed** |
| V0.6 Psychometrics + German BFI-2 reference | **70 / 70 passed** |
| V0.7 Self-Report | **55 / 55 passed** |
| V0.8 Integration Engine | **70 / 70 passed** |
| V0.9.1 Big Five Model | **88 / 88 passed** |
| CV-0 Research Contracts | **55 / 55 passed** |

Raw outputs:

```text
docs/validation/CV0_V0.5_REGRESSION_RERUN.txt
docs/validation/CV0_V0.6_REGRESSION_RERUN.txt
docs/validation/CV0_V0.7_REGRESSION_RERUN.txt
docs/validation/CV0_V0.8_REGRESSION_RERUN.txt
docs/validation/CV0_V0.9.1_TEST_RESULTS_ONLY.txt
docs/validation/CV0_RESEARCH_CONTRACTS_TEST_RESULTS_ONLY.txt
```

## German BFI-2 research reference

The executable reference contains:

- 60 stable item positions,
- 1–5 response scale metadata,
- exact positive/reverse scoring keys,
- five domain definitions,
- 15 facet definitions,
- mean aggregation on the original 1–5 response metric,
- conservative complete-scale missingness policy because no project-authorized missing-data rule is inferred,
- research-only license metadata,
- source provenance.

It intentionally does **not** bundle the 60 German item wordings.

Current deterministic instrument definition hash:

```text
b4645391d81d00857e182fcc68f5449a0eecc405169b657a6629f98a0d5a3d0d
```

## Frozen pilot feature contract

```text
featureSetId      = PBM-V05-BF-PILOT-FEATURES-001
featureSetVersion = 0.1
scope             = focal_general
value             = support_rate
meta evidence     = eligibility / audit / stratification
```

Current deterministic feature-set hash:

```text
e85f140a69202ee63d22d6aec8aeed304bd850dad06a03bdfe1249621e8cc2f7
```

The contract retains all ten V0.5 pattern columns, including unavailable/abstaining patterns, so missing observability cannot silently change the feature schema.

## Analysis manifest

The pilot analysis manifest freezes:

- five continuous Big-Five domains as primary targets,
- 15 BFI-2 facets as secondary/exploratory targets,
- participant as independent unit,
- no independent dyad resampling,
- 6/12/24-month pre-criterion window candidates for feasibility only,
- Pearson `r` and MAE as primary validation metrics,
- Spearman, RMSE, OOS R², mean bias, prediction/criterion SD ratio, calibration intercept/slope as secondary metrics,
- mean/intercept, lexical/statistical and direct-text→LLM baselines,
- Ridge and Elastic Net as initial model families,
- V0.5-sufficiency selective-prediction baseline,
- mandatory risk–coverage reporting,
- no pilot promotion.

Current deterministic pilot analysis-manifest hash:

```text
ebad5bf8410461bfc9b383f28a3d5bd7933d35a3bd7d4adb34fcb5f616ddcbdf
```

No hyperparameter ranges or empirical promotion thresholds are invented in CV-0.

## V0.9.1 calibration-contract guards

Fresh tests verify that:

- a global `held_out_validated` model flag alone no longer creates `held_out_validated_estimate`,
- a compatible target-specific `TargetValidationRecord` is required,
- validation compatibility is scoped to target, model generation, criterion instrument/version/hash, language, population, communication platform, observation-window policy and evidence policy,
- external replication can be represented separately,
- patched numeric equations require extended training provenance,
- numeric equations bind to an explicit feature contract,
- feature-contract mismatch blocks numeric inference,
- validation records without a matching equation are rejected,
- questionnaire/self-report/integration payloads remain forbidden individual inference inputs,
- no coefficient is introduced by the patch.

## Source regression guard

Fresh guard result:

```text
packages/core-schema: UNCHANGED
packages/whatsapp-parser: UNCHANGED
packages/interaction-structure: UNCHANGED
packages/pragmatic-engine: UNCHANGED
packages/semantic-behavior-engine: UNCHANGED
packages/model-adapters: UNCHANGED
packages/pattern-engine: UNCHANGED
packages/self-report: UNCHANGED
packages/integration-engine: UNCHANGED
```

V0.6 is intentionally extended only with the BFI-2 research instrument reference. V0.9 is intentionally extended to V0.9.1 by the calibration-contract patch.

## Build / static checks

Fresh TypeScript builds passed for:

```text
@pbm/psychometrics
@pbm/big-five-model
@pbm/research-contracts
```

Fresh `--noEmit` typechecks passed for the same modified/new packages.

`git diff --check` passed.

## Environment limitation

Repository target remains Node 24 + pnpm 11. Consolidation runtime provides:

```text
Node v22.16.0
TypeScript 5.8.3 via npx
```

Therefore a full fresh workspace `pnpm install && pnpm check` under the declared Node 24 / pnpm 11 environment remains a local follow-up. The direct TypeScript builds and Node test executions above are fresh and real.

## CV-0 result

Technical CV-0 is complete for the current research-contract scope:

- exact BFI-2 scoring/reference contract: implemented,
- research feature bundle/privacy contract: implemented,
- participant split/leakage contract: implemented,
- analysis manifest contract: implemented,
- target-specific V0.9 validation/provenance patch: implemented,
- regression validation: green.

The remaining blockers before real recruitment are governance/operations rather than model engineering:

1. final ethics/data-protection route and responsible controller/institution,
2. concrete recruitment source,
3. finalized consent/retention/secure-transfer implementation derived from those decisions.

No real participant recruitment is authorized by the current protocol until that governance gate is closed.
