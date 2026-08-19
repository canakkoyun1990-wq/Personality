# Personal Behavioral Model

Local-first research/product prototype for longitudinal behavioral modeling from private communication.

## Current implementation scope

**Phase 0 is complete through V0.5; Phase 1 is complete through V0.9. CV-0 research-contract hardening is implemented as V0.9.1.**

- **V0.1 — WhatsApp TXT Parser:** source provenance, canonical messages/system events, timestamps, participants, deterministic IDs, parse issues.
- **V0.2 — Interaction Structure:** `Turn`, `TemporalSession`, bounded `ResponseLink` candidates, `InteractionEpisode`, structural uncertainty and provenance edges.
- **V0.3 — Pragmatic + Communicative Annotation:** multi-label communicative acts, pragmatic interpretation candidates/modifiers, addressee candidates, response functions, prospective/retrospective modes, correction/validation contracts.
- **V0.4 / V0.4.1 — Semantic Social Events + Behavioral Observations:** semantic event families, actor→target behavior observations, behavior opportunities, explicit evidence-of-absence rules, EvidenceScope and provenance. V0.4.1 additively exposes bounded V0.3 annotation content to replaceable semantic adapters.
- **V0.5 — Pattern Engine:** distributional, opportunity-aware aggregation with supporting evidence, counterevidence, alternative hypotheses, dyad/focal-general comparison, relationship-type aggregation, temporal stability/change, EvidenceScope propagation, sufficiency and abstention.
- **V0.6 — Questionnaire Layer:** versioned psychometric instruments/items, responses, explicit scoring rules, reverse coding, scale/facet/domain hierarchy, missingness, completion/scorability/quality status, optional reference sets, license metadata, provenance, and research measurement-role controls.
- **V0.7 — Self-Report Layer:** immutable raw self-reports, elicitation provenance, capture time vs. referent time, structured subjective claims, context scope, stance, explicit communication anchor IDs, supersession, provenance and strict no-integration/no-pattern-mutation guards.
- **V0.8 — Integration Engine:** explicit cross-channel construct definitions, scope-aware comparison of commensurable evidence, agreement/partial agreement/context-specific agreement/discrepancy/missing-evidence/observability outputs, research-use audit, and strict no-master-score/no-communication-to-questionnaire-trait-bridge guards.
- **V0.9 / V0.9.1 — Initial Big Five Model + Calibration Contract:** hierarchical domain/facet targets, explicit Pattern→Trait model definitions, hypothesis-vs-empirical separation, extended training/feature provenance, target-specific validation records, observability/sufficiency propagation, and strict no-questionnaire/self-report leakage into individual communication inference.
- **CV-0 Research Contracts:** local-first research bundle, participant-level split guards, pilot analysis manifest, deterministic freeze hashes, and explicit no-raw-chat central research defaults.

V0.5 still models repeated **behavior patterns, not traits**. V0.6 adds **independent instrument scores**. V0.7 adds **independent subjective self-report claims**. V0.8 may compare explicitly commensurable channel-native evidence, but does not average methods or infer Big Five from communication; V0.9 now defines that bridge contract, but ships no fabricated production coefficients; the default model abstains until empirical calibration exists.

Canonical references:

- `docs/PROJECT_CHARTER_v0.1.md`
- `docs/ARCHITECTURE_v0.2.md`
- `docs/FOUNDATION_AUDIT_v0.1.md`
- `docs/specs/V0.1_WHATSAPP_PARSER_SPEC.md`
- `docs/specs/V0.2_INTERACTION_STRUCTURE_SPEC.md`
- `docs/specs/V0.3_PRAGMATIC_COMMUNICATIVE_SPEC.md`
- `docs/specs/V0.4_SEMANTIC_EVENTS_BEHAVIORAL_OBSERVATIONS_SPEC.md`
- `docs/specs/V0.5_PATTERN_ENGINE_SPEC.md`
- `docs/specs/V0.6_QUESTIONNAIRE_LAYER_SPEC.md`
- `docs/specs/V0.7_SELF_REPORT_LAYER_SPEC.md`
- `docs/specs/V0.8_INTEGRATION_ENGINE_SPEC.md`
- `docs/specs/V0.9_INITIAL_BIG_FIVE_MODEL_SPEC.md`
- `docs/research/BIG_FIVE_CALIBRATION_VALIDATION_PLAN_v0.1.md`
- `docs/research/CALIBRATION_STUDY_PROTOCOL_v0.1.md`
- `docs/research/RESEARCH_DATA_MANIFEST_v0.1.md`
- `docs/research/V0.9_CALIBRATION_CONTRACT_PATCH_SPEC_v0.1.md`
- `docs/research/ANALYSIS_MANIFEST_CONTRACT_v0.1.md`

## Requirements

- Node.js 24 LTS
- pnpm 11

```bash
corepack enable
corepack prepare pnpm@11.7.0 --activate
pnpm install
pnpm check
```

## Packages

- `@pbm/core-schema`
- `@pbm/whatsapp-parser`
- `@pbm/interaction-structure`
- `@pbm/pragmatic-engine`
- `@pbm/pragmatic-stub` — deterministic test adapter
- `@pbm/semantic-behavior-engine`
- `@pbm/semantic-behavior-stub` — deterministic test adapter
- `@pbm/ollama-local-adapter` — alpha.3 loopback-only production adapter for V0.3/V0.4.1
- `@pbm/pattern-engine` — deterministic V0.5 aggregation engine
- `@pbm/psychometrics` — deterministic V0.6 questionnaire registration, scoring, reference-comparison and measurement-use layer
- `@pbm/self-report` — deterministic V0.7 self-report capture, claim structuring and provenance layer
- `@pbm/integration-engine` — deterministic V0.8 cross-channel relation and scope-alignment engine
- `@pbm/big-five-model` — deterministic V0.9.1 Pattern→Big-Five inference contract with target-specific validation/provenance guards
- `@pbm/research-contracts` — CV-0 research bundle, split, analysis-manifest, privacy and freeze-identity contracts

## Validation status

The CV-0/V0.9.1 baseline completed fresh isolated validation at **V0.5 52/52, V0.6 70/70, V0.7 55/55, V0.8 70/70, V0.9.1 88/88, and Research Contracts 55/55** without empirical coefficients. Alpha.4 adds only product/query-layer functionality on top of the alpha.3 runtime: Pattern Dashboard, Evidence Explorer and append-only self-pilot review feedback. No V0.1–V0.9.1 domain source is changed by alpha.4. The earlier alpha.3 V0.4.1 pragmatic-context patch and local Ollama adapter remain the semantic execution baseline.

The consolidation runtime provides Node 22 and a global TypeScript compiler rather than the repository's declared Node 24 + pnpm 11 environment. Therefore a fresh full `pnpm install && pnpm check` remains a follow-up for the intended local development runtime. Alpha.4 adds focused Local Alpha tests for persisted Pattern/Evidence traversal and review-feedback isolation; see `docs/validation/V1.0_ALPHA4_VALIDATION_REPORT.md`.

## Questionnaire reference policy in V0.6

The psychometrics core is instrument-agnostic. V0.6 includes the executable **IPIP 50-item Big-Five Factor Marker scoring reference** and now also a **German full BFI-2 research scoring reference** for CV-0. The BFI-2 reference contains stable item positions, exact reverse/scoring keys, five domains and 15 facets, but intentionally does **not** bundle the 60 item wordings. Commercial built-in use/redistribution remains unlicensed by this repository record.

The reference implementation stores scoring metadata and stable item references rather than treating questionnaire wording, translations, norms, and scoring rules as one inseparable blob. This keeps licensing, localization, versioning and validation provenance explicit.

## Data safety

Never commit real private chats. `local-data/` is gitignored except for its placeholder. Committed fixtures must be synthetic or explicitly approved for research use. Research use of questionnaire measurements is recorded separately from ordinary user measurement and must preserve study/model-exposure provenance. Free self-reports can contain equally sensitive personal context; committed V0.7 fixtures are synthetic and raw user self-reports remain local by default.

## Integration policy in V0.8

V0.8 treats cross-channel relations as evidence **between methods**, not as a method-averaged truth score. Behavior Patterns can be compared with normalized Self-Report constructs; Questionnaire Scales can be compared with explicitly corresponding Self-Report constructs only when an explicit interpretation/reference rule exists. Direct Communication → Questionnaire/Big-Five mapping is rejected in V0.8 and reserved for V0.9.

## V1.0 Local Alpha / Self-Pilot

The active product milestone is **V1.0 Local Alpha**. The current implemented slice is `1.0.0-alpha.4` under `apps/local-alpha`:

```text
open local app
→ choose WhatsApp TXT
→ V0.1 parser preview
→ choose focal identity + relationship context
→ persist local project
→ V0.2 reconstructs interaction structure
→ explicitly select an installed local Ollama model
→ V0.3 pragmatic annotation (loopback-only local model)
→ V0.4.1 semantic events + behavioral observations
→ V0.5 deterministic behavior-pattern aggregation
→ Pattern Dashboard (support + counterevidence + sufficiency + scope)
→ Evidence Explorer (pattern → source object → event/pragmatics → turns → original messages)
→ append-only self-pilot review feedback that does not mutate analysis
```

The repository still contains V0.3/V0.4 **test stub adapters**, but Personal Analysis never routes to them. If the local Ollama runtime is unavailable or no local model has been selected, the run stops explicitly at V0.3 instead of fabricating semantic analysis. Group chats remain structurally importable but the semantic/behavior path is still restricted to resolved 1:1 chats. Alpha.4 reads the latest completed/partial V0.5 artifact; it does not re-run inference when browsing evidence.

Run it in the declared Node 24 / pnpm 11 environment:

```bash
pnpm install --no-frozen-lockfile
pnpm alpha
```

On Windows, `START_LOCAL_ALPHA.cmd` provides the same path without requiring PowerShell. The local host binds to `127.0.0.1`; imported source files, parser artifacts, V0.2–V0.5 analysis artifacts and project/run metadata are stored below `local-data/local-alpha/` by default and remain gitignored.

The product architecture and alpha sequence are documented in `docs/product/V1.0_LOCAL_ALPHA_ARCHITECTURE.md`. The alpha.3 local-model path is documented in `docs/product/V1.0_ALPHA3_LOCAL_MODEL_PIPELINE.md`; the alpha.4 Pattern/Evidence UX is documented in `docs/product/V1.0_ALPHA4_PATTERN_EVIDENCE_EXPLORER.md`. Calibration/validation remains a separate research track; no communication-derived Big-Five coefficients are introduced by the Local Alpha.
