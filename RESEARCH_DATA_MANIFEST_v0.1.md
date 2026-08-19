# RESEARCH DATA MANIFEST v0.1

**Projekt:** Longitudinal Behavioral Modeling from Private Communication  
**Version:** 0.1  
**Stand:** 18. August 2026  
**Status:** CV-0 research data contract draft  
**Study:** `PBM-BF-CAL-PILOT-001`

---

# 1. Zweck

Dieses Manifest definiert, **welche Daten den lokalen Analysepfad verlassen dürfen**, welche Identitäten benötigt werden und welche Variablen für Pilot, spätere Calibration und Held-out Validation eingefroren werden müssen.

Grundregel:

```text
Raw private communication stays local by default.
Research receives derived features, criterion scores and minimal metadata.
```

---

# 2. Research Bundle Top-Level Contract

```ts
interface BigFiveResearchBundleV01 {
  schemaVersion: '0.1.0';
  study: StudyManifest;
  participant: ParticipantResearchRecord;
  communication: CommunicationFeatureManifest;
  questionnaire: QuestionnaireCriterionManifest;
  split: ParticipantSplitAssignment | null;
  processing: ProcessingProvenanceManifest;
  privacy: PrivacyManifest;
}
```

---

# 3. StudyManifest

```ts
interface StudyManifest {
  studyId: string;
  protocolVersion: string;
  cohortId: string;
  studyPhase:
    | 'pilot'
    | 'calibration'
    | 'held_out_validation'
    | 'external_validation';
  featureSetVersion: string;
  analysisManifestVersion: string;
}
```

---

# 4. ParticipantResearchRecord

```ts
interface ParticipantResearchRecord {
  researchParticipantId: string;
  ageBand: string | null;
  genderCategory: string | null;
  primaryLanguage: string | null;
  additionalLanguages: string[];
  recruitmentSource: string;
  consentVersion: string;
  consentedAt: string;
}
```

## Rules

- kein Name,
- keine private E-Mail im Analysis Dataset,
- kein Telefon,
- keine WhatsApp-ID,
- Contact-/consent lookup table getrennt vom Analysis Dataset.

Demografische Kategorien werden nur erhoben, wenn sie für Generalisierbarkeits-/Bias-Audits begründet sind.

---

# 5. CommunicationFeatureManifest

```ts
interface CommunicationFeatureManifest {
  focalSubjectResearchId: string;
  observationWindow: {
    from: string;
    to: string;
    policyId: string;
  };
  conversations: ResearchConversationSummary[];
  dyads: ResearchDyadSummary[];
  focalGeneralPatterns: ResearchPatternFeature[];
  windowSensitivity?: WindowSensitivitySummary[];
}
```

---

# 6. ResearchConversationSummary

```ts
interface ResearchConversationSummary {
  researchConversationId: string;
  researchDyadId: string | null;
  platform: 'whatsapp';
  isOneToOne: boolean;
  firstObservedAt: string | null;
  lastObservedAt: string | null;
  messageCountBand: string;
  turnCount: number | null;
  processingStatus: 'usable' | 'partial' | 'failed';
}
```

Raw message text is forbidden in this object.

---

# 7. ResearchDyadSummary

```ts
interface ResearchDyadSummary {
  researchDyadId: string;
  counterpartResearchAlias: string;
  relationshipType: string | null;
  relationshipTypeSource: 'explicit_user' | 'not_collected';
  usableForFocalGeneral: boolean;
  firstObservedAt: string | null;
  lastObservedAt: string | null;
}
```

`counterpartResearchAlias` ist study-local und darf keine reale Identität rekonstruieren.

---

# 8. ResearchPatternFeature

Für jeden der zehn V0.5-Pattern Types:

```ts
interface ResearchPatternFeature {
  patternType: string;
  scopeLevel: 'focal_general' | 'dyad' | 'conversation' | 'relationship_type';
  supportRate: number | null;
  sufficiency: string;
  eligibleEvidenceCount: number;
  supportingCount: number;
  counterevidenceCount: number;
  ambiguousCount: number;
  excludedCount: number;
  dyadCount: number;
  temporalBinCount: number;
  observabilityStatus: string;
  evidenceScopeIds: string[];
  patternProducerVersion: string;
  patternConfigHash: string;
}
```

## Pilot rule

Meta-evidence fields are exported for audit/stratification. They are **not automatically included as trait predictors**.

---

# 9. QuestionnaireCriterionManifest

```ts
interface QuestionnaireCriterionManifest {
  questionnaireResultId: string;
  subjectResearchId: string;
  instrumentId: string;
  instrumentVersionId: string;
  definitionHash: string;
  administeredAt: string;
  domainScores: CriterionScore[];
  facetScores: CriterionScore[];
  completionStatus: string;
  scorabilityStatus: string;
  responseQualityStatus: string;
  measurementUseId: string;
  measurementRole: string;
  modelExposure: string;
}
```

Item-level responses können im getrennten psychometrics research store gehalten werden, müssen aber nicht Teil des Prediction Analysis Table sein.

---

# 10. CriterionScore

```ts
interface CriterionScore {
  targetId: string;
  targetLevel: 'domain' | 'facet';
  rawInstrumentScore: number | null;
  missingnessStatus: string;
}
```

Keine automatische Umwandlung in `high`, `low`, `normal` oder Percentile ohne explizite Referenzbasis.

---

# 11. Participant Split Manifest

```ts
interface ParticipantSplitAssignment {
  studyId: string;
  modelGenerationId: string | null;
  researchParticipantId: string;
  dataset:
    | 'P'
    | 'C'
    | 'H'
    | 'external';
  split:
    | 'pilot'
    | 'train'
    | 'tune'
    | 'internal_validation'
    | 'held_out_test'
    | 'external_test';
  assignmentSeed: string | null;
  assignmentManifestHash: string;
}
```

## Hard invariant

```text
one researchParticipantId -> exactly one dataset family per model generation
```

Keine Dyade derselben Person darf in einer anderen Split-Familie auftauchen.

---

# 12. ProcessingProvenanceManifest

```ts
interface ProcessingProvenanceManifest {
  repositoryCommit: string;
  coreSchemaVersion: string;
  whatsappParserVersion: string;
  interactionStructureVersion: string;
  pragmaticEngineVersion: string;
  semanticBehaviorEngineVersion: string;
  patternEngineVersion: string;
  psychometricsVersion: string;
  featureSetVersion: string;
  observationWindowPolicyId: string;
  modelAdapterRefs: string[];
  configHashes: Record<string, string>;
  generatedAt: string;
}
```

---

# 13. PrivacyManifest

```ts
interface PrivacyManifest {
  consentVersion: string;
  rawChatExported: false;
  rawTextCloudProcessing: boolean;
  counterpartDirectIdentifiersExported: false;
  pseudonymizationSchemeVersion: string;
  retentionPolicyId: string;
  dataControllerRef: string;
  legalBasisRef: string;
}
```

`rawTextCloudProcessing = true` ist im Pilot-Default unzulässig und würde einen separaten protocol/consent path benötigen.

---

# 14. Forbidden Central Research Fields

Default Research Dataset darf nicht enthalten:

```text
raw message text
raw WhatsApp export
phone numbers
contact names
counterpart real identities
media content
message-level third-party quotations
free-text participant notes not explicitly required
hidden Self-Report hints for trait prediction
```

---

# 15. Bias / Generalizability Audit Fields

Im Pilot werden mindestens sichtbar gehalten, sofern ethisch/datenschutzrechtlich vertretbar erhoben:

```text
age band
self-described gender category
primary language
additional languages
recruitment source
number of usable dyads
chat intensity / archive size band
observation-window length
```

Relationship type kann für Generalisierbarkeitsanalysen optional erhoben werden, bleibt aber von Lower-Layer-Inferenz getrennt.

---

# 16. Research Feature Set Identity

```text
featureSetId = PBM-V05-BF-PILOT-FEATURES-001
featureSetVersion = 0.1
```

Primary candidate columns:

```text
10 x focal-general V0.5 supportRate
```

Audit/stratification columns:

```text
sufficiency
eligibleEvidenceCount
dyadCount
temporalBinCount
observabilityStatus
archive-size band
window length
```

Keine zusätzlichen Features dürfen später still in Dataset C eingeführt werden, ohne neue Feature-Set-Version.

---

# 17. Pilot Export Acceptance Checks

Ein Bundle wird abgewiesen, wenn:

1. `studyId` fehlt,
2. participant pseudonym fehlt,
3. Raw Chat Text enthalten ist,
4. focal identity nicht aufgelöst ist,
5. package/config provenance fehlt,
6. Questionnaire instrumentVersion/definitionHash fehlt,
7. Measurement Role fehlt,
8. Observation Window nicht dokumentiert ist,
9. Feature Set Version fehlt.

---

# 18. Dataset Freeze Hashes

Vor Dataset C:

```text
protocolHash
featureSetHash
questionnaireDefinitionHash
splitManifestHash
analysisManifestHash
codeCommit
```

Vor Dataset H zusätzlich:

```text
modelGenerationHash
coefficientHash
preprocessingHash
abstentionPolicyHash
analysisScriptHash
```

---

# 19. Open Items

- exact storage backend,
- retention duration,
- controller/institutional responsibility,
- legal basis reference,
- consent version content,
- contact-to-pseudonym lookup storage,
- secure transfer mechanism for Research Bundles.

Diese Punkte müssen vor Recruitment geschlossen werden, ändern aber nicht den wissenschaftlichen Feature Contract.
