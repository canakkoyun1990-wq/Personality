# ANALYSIS MANIFEST CONTRACT v0.1

**Project:** Longitudinal Behavioral Modeling from Private Communication  
**Study:** `PBM-BF-CAL-PILOT-001`  
**Version:** 0.1  
**Status:** CV-0 executable research-analysis contract; no empirical model coefficients

## 1. Purpose

This contract freezes the analysis semantics needed before a real calibration study can begin. It implements the analysis constraints already established by `BIG_FIVE_CALIBRATION_VALIDATION_PLAN_v0.1` and `CALIBRATION_STUDY_PROTOCOL_v0.1`.

It does not fit a model, choose coefficients, or promote any Big-Five target.

## 2. Frozen target policy

Primary targets are the five continuous Big-Five domains:

```text
extraversion
agreeableness
conscientiousness
negative_emotionality
open_mindedness
```

Secondary/exploratory targets are the 15 BFI-2 facets. They are not co-primary targets and do not force a facet-first model architecture.

Dichotomization into `high` / `low` is forbidden by the contract.

## 3. Frozen predictor contract

```text
featureSetId      = PBM-V05-BF-PILOT-FEATURES-001
featureSetVersion = 0.1
primary scope     = focal_general
primary value     = support_rate
```

V0.5 Evidence Sufficiency, evidence counts, dyad counts, temporal coverage and observability remain eligibility/audit/stratification metadata by default. They do not silently become trait predictors.

## 4. Pilot observation windows

CV-1 may compare the pre-criterion windows:

```text
6 months
12 months
24 months
```

The comparison is for feature availability, sufficiency, data volume, stability and feasibility. Criterion outcomes may not be used to select the window during the pilot.

## 5. Independent unit and resampling

```text
independent unit = participant
```

Dyads from one participant may not be resampled as independent participants.

For the feasibility pilot the analysis mode is descriptive only. Later Dataset-C tuning must use participant-grouped nested resampling, and all learned preprocessing must be fit inside training folds.

## 6. Evaluation metrics

Primary validation metrics:

```text
Pearson r
MAE
```

Secondary metrics:

```text
Spearman rho
RMSE
out-of-sample R²
mean prediction bias
SD(predicted) / SD(observed)
calibration intercept
calibration slope
```

Negative out-of-sample R² values must be retained. Uncertainty is participant-level; dyads are not bootstrapped as independent persons.

## 7. Comparison models

Required baselines:

```text
mean / intercept-only
simple lexical/statistical
direct text → LLM
```

Initial pattern-model families:

```text
Ridge regression
Elastic Net
```

No hyperparameter ranges are invented by CV-0. They require a later versioned hyperparameter plan before Dataset C.

## 8. Abstention

The existing V0.5 sufficiency policy is evaluated as a fixed baseline rather than treated as psychometrically validated.

Every selective-prediction result must report:

```text
performance + coverage
```

Any learned abstention threshold is restricted to Dataset-C inner cross-validation and may not be tuned on Dataset H.

## 9. Promotion semantics

The pilot cannot promote any model or target.

Later promotion is target-specific and requires:

- independent held-out evidence,
- value beyond the intercept/mean baseline,
- construct convergence rather than only mean-compression accuracy,
- a compatible target-specific V0.9 `TargetValidationRecord`.

No single global model flag can validate all five traits.

## 10. Executable implementation

Package:

```text
@pbm/research-contracts
```

Key exports:

```ts
createPilotAnalysisManifest()
validateAnalysisManifest(...)
analysisManifestHash(...)
```

The package also contains the Research Bundle and participant-split contracts from `RESEARCH_DATA_MANIFEST_v0.1`.

## 11. CV-0 boundary

After this contract, the remaining pre-recruitment blockers are governance rather than prediction engineering:

- final ethics/data-protection route and responsible controller/institution,
- concrete recruitment source,
- final consent/retention/secure-transfer implementation derived from that governance decision.

Until those are resolved, only synthetic-data research-stack validation is authorized by the current protocol.
