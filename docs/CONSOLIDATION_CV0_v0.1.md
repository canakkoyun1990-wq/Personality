# CV-0 Consolidation v0.1

**Date:** 18 August 2026  
**Repository snapshot version:** 0.9.1  
**Purpose:** convert the post-V0.9 Big-Five calibration/validation plan into executable research contracts without fitting a model.

## Added

### `@pbm/psychometrics`

German full BFI-2 research scoring reference:

```text
packages/psychometrics/src/bfi-2-de.ts
```

The instrument definition keeps item wording separate from scoring metadata and is research-only by license metadata.

### `@pbm/research-contracts`

New package implementing:

- `BigFiveResearchBundleV01`,
- raw-chat / direct-identifier research-export guards,
- exact ten-pattern feature-set identity,
- deterministic feature-set hash,
- participant split assignments and cross-split leakage checks,
- dataset freeze identities,
- `ResearchAnalysisManifestV01`,
- canonical pilot analysis manifest,
- deterministic analysis-manifest hash.

### `@pbm/big-five-model` 0.9.1

Additive calibration-contract hardening:

- `TraitOntologyRef`,
- `FeatureContractRef`,
- `ExtendedNumericEquationTrainingProvenance`,
- `TargetValidationRecord`,
- target-specific validation metrics/status,
- compatible inference context,
- target-specific validated-estimate eligibility.

## Unchanged research boundary

```text
No invented coefficients.
No questionnaire/self-report leakage into individual communication inference.
No forced five-score output.
No global validation claim from one successful target.
No raw private chat in the default central research bundle.
```

## Canonical research documents added

```text
docs/research/BIG_FIVE_CALIBRATION_VALIDATION_PLAN_v0.1.md
docs/research/CALIBRATION_STUDY_PROTOCOL_v0.1.md
docs/research/RESEARCH_DATA_MANIFEST_v0.1.md
docs/research/V0.9_CALIBRATION_CONTRACT_PATCH_SPEC_v0.1.md
docs/research/ANALYSIS_MANIFEST_CONTRACT_v0.1.md
```

## Validation

See:

```text
docs/validation/CV0_REGRESSION_REPORT_v0.1.md
```

Fresh totals:

```text
V0.5             52/52
V0.6             70/70
V0.7             55/55
V0.8             70/70
V0.9.1           88/88
Research         55/55
```

## Next boundary

The software/research-contract side can continue with synthetic end-to-end pilot tooling. Real CV-1 recruitment starts only after governance/data protection and recruitment source are resolved according to the Study Protocol.
