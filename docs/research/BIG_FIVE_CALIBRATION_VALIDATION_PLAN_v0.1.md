# BIG_FIVE_CALIBRATION_VALIDATION_PLAN v0.1

**Projekt:** Longitudinal Behavioral Modeling from Private Communication  
**Arbeitstitel Consumer Product:** TBD  
**Version:** 0.1  
**Stand:** 18. August 2026  
**Status:** Kanonischer Calibration-/Validation-Research-Plan; keine Modellkalibrierung und kein V1.x-Feature-Sprint  
**Übergeordnete Referenzen:** `PROJECT_CHARTER v0.1`, `RESEARCH_AUDIT v0.1`, `FOUNDATION_AUDIT v0.1`, `ARCHITECTURE v0.2`, `V0.5_PATTERN_ENGINE_SPEC v0.5`, `V0.6_QUESTIONNAIRE_LAYER_SPEC v0.6`, `V0.7_SELF_REPORT_LAYER_SPEC v0.7`, `V0.8_INTEGRATION_ENGINE_SPEC v0.8`, `V0.9_INITIAL_BIG_FIVE_MODEL_SPEC v0.9`

---

# 1. Zweck

Dieses Dokument legt fest, wie aus dem vorhandenen V0.9-Psychometric-Bridge-Contract erstmals **empirisch vertretbare Communication-derived Big-Five-Modelle** entstehen und geprüft werden sollen.

Die Kernfrage lautet:

> **Wie muss die erste echte Calibration-/Validation-Studie gebaut sein, damit ein späterer Communication-derived Big-Five-Score wissenschaftlich mehr ist als eine plausible Zahl?**

Dieses Dokument ist ein **Research- und Validation-Plan**. Es erzeugt:

- keine empirischen Pattern→Trait-Koeffizienten,
- keine synthetisch behaupteten Effektgrößen,
- keine Big-Five-Produktionsscores,
- keine V1.x-Implementierung.

Negative Ergebnisse sind ausdrücklich zulässig.

---

# 2. Status-Tags

Dieses Dokument unterscheidet weiterhin konsequent:

- **[CANON]** — bereits im Projekt verbindlich festgelegt,
- **[RESEARCH]** — durch externe Forschung oder offizielle Instrumentquellen gestützt,
- **[INFERENCE]** — methodische Ableitung für unser konkretes Problem,
- **[DECISION]** — kanonische Entscheidung dieses Plans.

---

# 3. Rekonstruktion des bestehenden Kanons V0.5–V0.9

## 3.1 V0.5 — Behavioral Predictor Source

**[CANON]**

V0.5 liefert keine Traits, sondern evidenzgebundene `BehaviorPattern`s mit:

- Supporting Evidence,
- Counterevidence,
- Opportunity-Denominatoren,
- `supportRate`, sofern definierbar,
- Dyaden-/Kontext-/Zeitstrata,
- Evidence Sufficiency,
- EvidenceScope / Observability,
- focal-general, dyad-, conversation- und relationship-type Scope,
- expliziter Abstention.

Der derzeit eingefrorene Pattern-Katalog lautet:

```text
responsivity
reciprocity
conversation_initiation_tendency
repair_initiation_tendency
conflict_avoidance
reassurance_seeking_tendency
self_disclosure_tendency
directness_tendency
boundary_setting_tendency
withdrawal_tendency
```

`focal_general` setzt explizite Identitätsauflösung über mehrere Conversations/Dyaden voraus. V0.5-Engineering-Sufficiency-Thresholds sind ausdrücklich **keine psychometrisch validierten Grenzwerte**.

## 3.2 V0.6 — Questionnaire Criterion Channel

**[CANON]**

V0.6 modelliert standardisierte Fragebögen instrument- und versionsspezifisch. Es trennt:

```text
QuestionnaireResult
QuestionnaireMeasurementUse
```

und unterstützt die Rollen:

```text
independent_user_measurement
calibration_training_target
held_out_validation_criterion
```

mit:

```text
studyId
split
cohort
modelExposure
```

Training-/Tuning-Exposition derselben Modellgeneration disqualifiziert einen Questionnaire Result als unabhängiges Held-out-Kriterium für diese Generation.

V0.6 enthält aktuell eine ausführbare IPIP-BFM-50-Scoring-Referenz, entscheidet aber nicht, dass IPIP-BFM-50 das endgültige Calibration-Instrument ist.

## 3.3 V0.7 — Self-Report

**[CANON]**

Self-Report bleibt ein unabhängiger subjektiver Kanal und ist **nicht** Calibration Ground Truth für V0.9.

Self-Report darf in der ersten Big-Five-Calibration-Studie:

- Context/Observability ergänzend beschreiben,
- als späteres multimethodisches Vergleichsmaterial dienen,

aber nicht als verstecktes Trainingsfeature in `Communication → Big Five` eingehen.

## 3.4 V0.8 — Integration Engine

**[CANON]**

V0.8 ist ein Relation Layer, kein Score-Fusion-Modell. Direkte Communication→Questionnaire-Trait-Bridges sind dort verboten und V0.9 vorbehalten.

V0.8 darf deshalb nicht als Umweg benutzt werden, um Questionnaire- oder Self-Report-Werte in die individuelle V0.9-Inferenz einzuschleusen.

## 3.5 V0.9 — Current Psychometric Bridge Contract

**[CANON]**

V0.9 erlaubt erstmals Pattern→Big-Five-Mapping, unterscheidet aber:

```text
hypothesis_only
calibration_candidate
held_out_validated
```

Der Default enthält keine erfundenen Koeffizienten.

Numerische Gleichungen benötigen mindestens:

```text
studyId
modelGenerationId
targetInstrumentVersionIds
split
cohort
```

Die individuelle Inferenz akzeptiert keine Questionnaire-, Self-Report- oder V0.8-Integration-Payloads.

Aktuell unterstützt der Numeric Contract nur:

```text
feature = support_rate
allowedScopeLevels = focal_general
outputScale = latent_linear_score
```

V0.9 enthält fünf Domains und 15 Facetten, deren Struktur der BFI-2-Hierarchie entspricht.

---

# 4. Externe Research-Synthese

## 4.1 Language-based Personality Prediction ist möglich, aber stark kontextabhängig

**[RESEARCH]**

Große Sprach-/Social-Media-Datensätze zeigen, dass Big-Five-Selbstberichte aus Sprache teilweise vorhergesagt werden können. Park et al. (2015) trainierten Sprachmodelle auf mehr als 60.000 Facebook-Nutzern und evaluierten sie in einer separaten Stichprobe.

Neuere LLM-Arbeiten zeigen jedoch erhebliche Kontextabhängigkeit. Peters, Cerf & Matz (2024) berichten deutlich höhere Korrelationen in personality-eliciting Gesprächen als in naturalistischeren Assistant-Kontexten. Zhu, Jin & Coifman (2025) berichten für reale semi-strukturierte Gespräche trotz hoher Re-Test-Stabilität nur schwache Konstruktvalidität gegenüber BFI-10-Scores und Verteilungsbiases.

**[INFERENCE]**

Dass Personality-Signal in Sprache existiert, rechtfertigt die Studie. Es rechtfertigt nicht die Annahme, dass alle fünf Traits oder Facetten aus privaten Messenger-Daten zuverlässig ableitbar sind.

## 4.2 Questionnaire Score ist Kriterium, nicht metaphysische Ground Truth

**[RESEARCH]**

Psychometrische Validität bezieht sich auf Evidenz für konkrete Interpretationen und Nutzungen von Scores. Self-Report und andere Methoden enthalten jeweils methodenspezifische Varianz.

Multitrait-Multimethod-Logik verlangt deshalb, Konvergenz und Methodeneffekte nicht zu kollabieren.

**[DECISION]**

Die erste Studie prüft primär:

> **Criterion convergence / predictive validity against a specified questionnaire instrument version.**

Sie behauptet nicht:

```text
Questionnaire score = true personality
```

## 4.3 Participant-aware Validation ist zwingend

**[RESEARCH]**

Bei repeated-measures Daten führt Row-/Trial-level Cross-Validation mit derselben Person in Train und Test zu Leistungsinflation. Participant-aware Group Splits verhindern diesen Leakage-Typ.

Model Selection auf derselben Cross-Validation, die anschließend als Performance-Schätzung berichtet wird, kann ebenfalls optimistisch verzerren.

**[DECISION]**

Die primäre Split-Einheit ist immer:

```text
participant / subjectId
```

nicht:

```text
chat
dyad
time window
message
```

## 4.4 Regularisierung vor Modellkomplexität

**[RESEARCH]**

Ridge Regression stabilisiert Schätzungen bei korrelierten Prädiktoren. Elastic Net kombiniert L1- und L2-Regularisierung und kann bei korrelierten Feature-Gruppen sinnvoll sein. Es gibt jedoch kein universell bestes Verfahren; kleine Stichproben machen auch Tuning instabil.

**[DECISION]**

Für die erste Studie sind regularisierte lineare Modelle der Default. Nichtlineare Ensembles oder Deep Learning benötigen einen späteren, datenbegründeten Sprint.

## 4.5 Sample Size ist eine Prediction-Stability-Frage, keine 10-per-variable-Regel

**[RESEARCH]**

Aktuelle Prediction-Model-Guidance lehnt simple Rules of Thumb ab. Für kontinuierliche Outcomes hängt die benötigte Stichprobe von:

- Zahl der Kandidatenparameter,
- erwarteter erklärter Varianz,
- Outcome-Varianz,
- Modellierungsstrategie,
- gewünschter Stabilität/Präzision der Vorhersagen,
- gewünschter Präzision der Validierungsmetriken

ab.

Neuere allgemeine Frameworks empfehlen simulationsbasierte Planung auf Basis eines Pilot-/Referenzmodells und der erwarteten Predictor-Verteilung.

**[DECISION]**

Es wird keine pseudo-präzise finale N-Zahl ohne Pilotdaten kanonisiert.

## 4.6 Selective Prediction ist methodisch passend, aber muss als Coverage Trade-off evaluiert werden

**[RESEARCH]**

Selective Prediction / Reject Option kann Fehler reduzieren, indem bei unsicheren Inputs abstained wird. Entscheidend ist der **Risk-Coverage Trade-off**: bessere Performance bei geringerer Coverage ist nicht kostenlos.

Selective Regression kann außerdem Subgruppen unterschiedlich stark ausschließen.

**[DECISION]**

Abstention wird als eigener Forschungsgegenstand evaluiert und nicht nur als Produkt-UX behandelt.

---

# 5. Kritischer Audit von V0.9

## 5.1 BFI-2-Form des Target Contracts

**[INFERENCE]**

Die 15 V0.9-Facetten entsprechen strukturell dem BFI-2. Das ist keine neutrale, instrumentunabhängige Facettenontologie des gesamten Five-Factor-Model-Feldes.

IPIP-NEO-120 besitzt beispielsweise 30 Facetten.

**[DECISION]**

V0.9s aktuelle 15-Facet-Ontologie wird für die **erste BFI-2-basierte Studie akzeptiert**, aber nicht als universelle Big-Five-Facet-Ontologie interpretiert.

Vor einer Calibration gegen ein anderes Facetteninstrument braucht der Trait Contract entweder:

1. instrumentgebundene Target-Ontologien, oder
2. einen expliziten, validierten Construct-Harmonization-Layer.

Kein stilles Crosswalk.

## 5.2 `Facet before Domain` ist zu stark als Research Default

**[RESEARCH]**

Facetten können spezifischere Kriterien besser vorhersagen, sind aber schmaler und häufig weniger reliabel als Domains. Der deutsche BFI-2 berichtet über Domain-/Facet-Skalen Reliabilitäten in einer breiten Range; die Facetten bestehen jeweils aus wenigen Items.

**[DECISION]**

Für die erste Studie:

```text
PRIMARY TARGETS   = 5 Big-Five Domains
SECONDARY TARGETS = 15 BFI-2 Facets
```

Ein Facet-Bridge-Modell muss das direkte Domain-Modell empirisch schlagen oder zusätzlichen interpretierbaren Wert zeigen. Es wird nicht architektonisch vorausgesetzt.

## 5.3 Model-level `held_out_validated` ist zu grob

**[INFERENCE]**

Ein Modell kann Extraversion sinnvoll vorhersagen und bei Conscientiousness vollständig scheitern. Ein globaler Modelstatus kann dadurch zu weitreichende Validitätssemantik erzeugen.

**[DECISION]**

Validierungsstatus muss künftig mindestens scoped sein auf:

```text
modelGenerationId
trait target
instrument version
population / cohort
language scope
communication scope
evidence policy
```

Ein einzelner erfolgreicher Target darf nicht alle anderen Targets „validieren“.

Empfohlene spätere Contract-Änderung:

```text
ModelGeneration = frozen artifact
ValidationRecord = target-specific empirical evidence
```

statt Validität ausschließlich als globales Model-Flag zu repräsentieren.

## 5.4 `held_out_validated_estimate` darf keine universelle Validität suggerieren

**[DECISION]**

Semantisch bedeutet eine erfolgreiche Held-out-Evaluation nur:

> Für den dokumentierten Target-, Instrument-, Population- und Scope-Kontext existiert unabhängige Out-of-sample-Evidenz.

Sie bedeutet nicht:

```text
universally valid personality measurement
```

Für eine spätere Schema-Revision ist `held_out_evaluated` beziehungsweise ein separater `ValidationRecord` methodisch präziser als ein globaler „validated“-Status.

## 5.5 Numeric Equation ist derzeit feature-seitig zu eng

**[CANON]**

Der aktuelle Contract erlaubt ausschließlich `support_rate` als numerisches Feature.

**[INFERENCE]**

Das ist für einen ersten konservativen Calibration Run ausreichend, aber möglicherweise nicht für die beste empirische Nutzung der V0.5-Information. V0.5 besitzt zusätzlich:

- Dyadenverteilung,
- Kontextverteilung,
- Evidence Counts,
- Sufficiency,
- Temporal Profile,
- Uncertainty.

**[DECISION]**

Die erste confirmatory Pattern-basierte Baseline nutzt ausschließlich die zehn `supportRate`-Features, sofern verfügbar.

Zusätzliche Pattern-Struktur wird zunächst **nicht** als Trait-Signal hineingemischt, sondern als:

```text
gating / abstention
stratification
robustness analysis
```

behandelt.

Erst wenn diese Variablen im Calibration-Set inkrementellen Out-of-sample-Wert zeigen, darf eine spätere Modellgeneration den Feature Contract erweitern.

## 5.6 Evidence amount darf kein versteckter Trait-Shortcut werden

**[INFERENCE]**

`eligibleCount`, Chatvolumen, Zahl der Dyaden oder Sufficiency könnten mit Traits korrelieren, gleichzeitig aber auch Plattformnutzung, Lebenssituation, Alter oder Beziehungskontext abbilden.

**[DECISION]**

Evidence Amount / Sufficiency sind im **primären Trait-Modell keine Personality-Prädiktoren**.

Sie dienen primär:

- Eligibility,
- Abstention,
- Unsicherheits-/Precision-Stratifikation,
- Bias-Audit.

Ein späterer Einsatz als Prädiktor muss separat gegen Kommunikationsintensitäts-Confounding validiert werden.

## 5.7 Training Provenance ist noch zu dünn

**[INFERENCE]**

`studyId`, `modelGenerationId`, Instrumentversion, Split und Cohort reichen nicht aus, um einen echten Research Run vollständig zu rekonstruieren.

**[DECISION]**

Vor Import eines real trainierten Modells muss Provenienz zusätzlich mindestens referenzieren:

```text
featureSetVersion
featureExtractionConfigHash
observationWindowDefinition
preprocessingPipelineVersion
splitAssignmentId
resamplingPlanId
modelFamily
hyperparameterSearchSpace
finalHyperparameters
randomSeed / RNG policy
trainingCodeCommit
researchDataManifestHash
targetScaleDefinition
```

Dies ist ein geplanter **minor contract hardening step**, kein V1.x-Feature-Sprint dieses Dokuments.

---

# 6. Primäre Forschungsfrage und Estimand

## 6.1 Primary Research Question

**[DECISION]**

> Wie gut sagen V0.5-derived focal-general Behavior Patterns die fünf Big-Five-Domain-Scores eines festgelegten Questionnaire-Instruments bei **neuen, im Training vollständig ungesehenen Personen** voraus?

## 6.2 Primary estimand

Für jede Domain separat:

```text
Expected out-of-sample predictive performance
for a new participant
under the frozen communication evidence policy
and frozen model generation.
```

## 6.3 Secondary questions

1. Welche Facetten sind überhaupt aus Messengerkommunikation vorhersagbar?
2. Verbessert Facet-Modellierung die Domain-Prediction?
3. Verbessert Abstention die Validität bei sinkender Coverage?
4. Generalisieren Predictions über verschiedene Dyaden derselben Person?
5. Sind Predictions über Zeit stabil?
6. Schlägt die Pattern-Pipeline einfachere Text-/Lexical-/LLM-Baselines?
7. Welche Domains bleiben `unsupported`?

---

# 7. Criterion / Target Instrument

## 7.1 Primary Criterion Decision

**[DECISION]**

Für die erste deutschsprachige Calibration-/Validation-Studie wird als **primärer Research Criterion Candidate** festgelegt:

> **deutsche Vollversion des BFI-2, 60 Items, exakt versioniert**

Begründung:

- fünf Domains,
- 15 Facetten,
- direkte strukturelle Kompatibilität mit V0.9,
- validierte deutsche Adaptation,
- erheblich geringere Belastung als ein 120-Item-Facetteninventar,
- offizielle Research-Nutzung des BFI-2 ist vorgesehen.

## 7.2 Licensing Guard

**[RESEARCH]**

Die offizielle BFI-2-Seite gewährt Permission für persönliche und Research-Nutzung. Die deutsche ZIS-Seite führt eigene Nutzungsbedingungen und weist darauf hin, für andere Zwecke die Autor:innen zu kontaktieren.

**[DECISION]**

Die BFI-2-Wahl gilt **für die Forschungsstudie**, nicht automatisch für einen späteren kommerziellen Built-in-Fragebogen.

Vor produktiver Redistribution muss die Lizenzlage separat und schriftlich geklärt werden.

## 7.3 Secondary / External Criterion Candidate

**[DECISION]**

Für eine spätere externe Domain-Replikation bleibt der **IPIP-NEO-120** ein starker Kandidat, weil:

- Public Domain,
- 30 Facetten,
- umfangreiche psychometrische Basis.

Er wird **nicht** im ersten Calibration Run als 1:1-Facet-Ersatz für den BFI-2 behandelt.

## 7.4 Informant Criterion

**[DECISION]**

Informant Reports sind für die erste Solo-Calibration nicht verpflichtend.

Sie werden als späteres Multimethod-Upgrade vorgesehen, besonders um zu prüfen, ob Communication Predictions nur mit Self-Perception oder auch mit Close-Other Ratings konvergieren.

---

# 8. Prediction Targets

## 8.1 Confirmatory Primary Targets

```text
Extraversion
Agreeableness
Conscientiousness
Negative Emotionality
Open-Mindedness
```

Jede Domain ist ein eigenständiges Prediction Target.

Es gibt keinen „overall Big Five accuracy“-Score, der schlechte Trait-spezifische Ergebnisse versteckt.

## 8.2 Secondary Facet Targets

Die 15 BFI-2-Facetten werden separat evaluiert.

Sie gelten zunächst als:

```text
secondary / exploratory
```

und nicht als zwingende Zwischenstufe.

## 8.3 Facet → Domain Bridge

Zu vergleichen sind mindestens:

```text
Model D:
Patterns → Domain directly
```

und, nur bei ausreichender Calibration-Evidenz:

```text
Model F:
Patterns → Facets → Domain
```

Domain-Aggregation aus vorhergesagten Facetten benötigt eine eigene trainierte und validierte Regel.

Kein simples arithmetisches Mittel als Default.

---

# 9. Predictor Space

## 9.1 Primary Pattern Predictor Set

**[DECISION]**

Alle zehn aktuellen V0.5-Patterns sind Kandidatenprädiktoren für jedes der fünf Domain-Targets.

Es wird vor der ersten Studie **keine intuitive Pattern→Trait-Directional-Matrix als Filterzwang** eingefroren.

Grund:

> Die vorhandene Literatur rechtfertigt nicht für alle zehn Patterns ausreichend präzise und kontextunabhängige Richtungsannahmen.

Theoretische Mapping-Hypothesen dürfen dokumentiert werden, aber Feature Eligibility und numerische Koeffizienten werden empirisch geschätzt.

## 9.2 Primary Numeric Feature

Pro Pattern zunächst:

```text
supportRate
```

sofern V0.5 den Wert fachlich definiert und Sufficiency/Observability die Nutzung erlaubt.

## 9.3 Meta-Evidence Features

Folgende Informationen werden gespeichert, aber im primären Trait-Modell nicht als Trait-Signal benutzt:

- eligible evidence count,
- number of dyads,
- dyad diversity,
- temporal coverage,
- lower-layer ambiguity,
- known missing channels,
- V0.5 sufficiency,
- EvidenceScope.

Sie dienen:

```text
gating
abstention
stratification
sensitivity analysis
bias audit
```

## 9.4 Exploratory Predictor Extensions

Nur nach dem Primary Model:

- dyad variance,
- context spread,
- temporal stability / change,
- relationship-type heterogeneity,
- selected Pattern×Pattern interactions.

Keine automatische vollständige Interaktionsmatrix.

---

# 10. Unit of Analysis

## 10.1 Primary Unit

**[DECISION]**

```text
1 participant = 1 primary modeling row
```

Multiple Chats, Dyaden, Events und Zeitbins derselben Person sind verschachtelte Evidenzquellen, keine unabhängigen Personen.

## 10.2 Focal-general first

Primäre Trait-Generalisation nutzt `focal_general` Patterns.

Single-Dyad- oder Conversation-Patterns dürfen nicht still als generalisierte Personality Features verwendet werden.

## 10.3 Minimum Dyadic Scope

Für einen primary focal-general Trait Run gilt:

```text
resolved identity across >= 2 distinct 1:1 dyads
```

als strukturelle Mindestvoraussetzung, entsprechend der V0.5-Focal-general-Logik.

Teilnehmer mit nur einer Dyade bleiben nutzbar für:

```text
context-limited / dyad-specific secondary analysis
```

aber nicht für den primären generalisierten Trait-Claim.

## 10.4 No dyad duplication

Nicht zulässig:

```text
Participant P / Dyad A = row 1
Participant P / Dyad B = row 2
```

in einer normalen Person-level Regression mit identischem Questionnaire Target.

Das würde Personen mit vielen Chats übergewichten und die effektive Stichprobe künstlich aufblasen.

---

# 11. Temporal Alignment

## 11.1 Predictor precedes criterion

**[DECISION]**

Der Communication Predictor Window endet **vor** der Questionnaire-Administration.

Damit wird verhindert, dass:

- der Fragebogen selbst,
- Feedback zum Fragebogen,
- resultierende Personality-Selbstbeschreibungen

in die Predictor-Kommunikation hineinleaken.

## 11.2 Observation Window

Der erste technische Kandidat ist:

```text
12 months preceding questionnaire administration
```

Dieser Wert ist eine Engineering-/Research-Policy, keine Persönlichkeitstheorie.

Im Pilot dürfen 6-/12-/24-Monatsfenster ausschließlich hinsichtlich:

- Pattern-Verfügbarkeit,
- Evidence Sufficiency,
- Datenmenge,
- Rechenkosten

verglichen werden.

Die finale Window Policy wird **vor** outcome-basiertem Model Tuning eingefroren.

## 11.3 Longitudinal sensitivity

Zusätzlich werden bei ausreichender Evidenz frühere und spätere Teilfenster desselben Pre-Criterion-Zeitraums erzeugt, um Prediction-Stabilität zu prüfen.

Sie bleiben an participant-level Evaluation gebunden.

---

# 12. Data Splitting / Research Cohorts

## 12.1 Dataset P — Feasibility Pilot

Zweck:

- Datenimport testen,
- Recruitment-/Consent-Prozess prüfen,
- Pattern-Verfügbarkeiten messen,
- Missingness messen,
- Predictor-Verteilungen schätzen,
- Questionnaire-Varianz schätzen,
- Datenvolumen und Laufzeit messen,
- Sample-Size-Simulation vorbereiten.

Dataset P ist **kein finaler Held-out-Test**.

Wenn seine Outcomes für Feature-/Modellentscheidungen verwendet wurden, gilt es für diese Modellgeneration als Development Exposure.

## 12.2 Dataset C — Calibration / Development Cohort

Verwendung:

```text
model fitting
hyperparameter tuning
feature-policy comparison
internal validation
```

Alle Resampling-Splits sind participant-level grouped.

## 12.3 Nested participant-level CV

Für Modelle mit Tuning:

```text
OUTER participant folds
    → internal out-of-fold performance

INNER participant folds
    → hyperparameter / preprocessing selection
```

Alle Schritte mit Datenlernen müssen innerhalb der jeweiligen Training-Folds stattfinden, einschließlich:

- Scaling,
- Imputation,
- Lexical vocabulary construction,
- Feature selection,
- Regularization tuning.

## 12.4 Dataset H — Frozen Held-out Validation Cohort

Dataset H wird nicht für:

- Featureauswahl,
- Hyperparameter,
- Modellfamilienauswahl,
- Abstention-Threshold-Tuning,
- Observation-Window-Auswahl

verwendet.

Erst nachdem Model Generation + Research Analysis Plan eingefroren sind, wird H ausgewertet.

## 12.5 Holdout contamination rule

Wenn Dataset H nach Inspektion zu einer Modelländerung führt:

```text
H is no longer held-out for the new generation
```

Die neue Modellgeneration benötigt neue unabhängige Held-out-Evidenz.

## 12.6 External validation

Eine spätere neue Studie beziehungsweise neue Population ist methodisch stärker als wiederholtes Resampling derselben Calibration-Kohorte.

Langfristige Reihenfolge:

```text
internal grouped validation
→ frozen held-out cohort
→ external / temporal / language replication
```

---

# 13. V0.6 Measurement Role Assignment

## 13.1 Pilot / Calibration

Questionnaire Results, die zur Entwicklung derselben Generation beitragen, erhalten:

```text
role = calibration_training_target
split = train / tune
```

mit passendem `modelExposure`.

## 13.2 Held-out

Dataset-H-Questionnaires erhalten:

```text
role = held_out_validation_criterion
split = holdout / test
modelExposure = unexposed
```

für die zu evaluierende Generation.

## 13.3 Independent Product Measurement

Ein Questionnaire Result kann zusätzlich als normale unabhängige User Measurement existieren; Research Uses bleiben append-only und ändern den ursprünglichen Result Record nicht.

---

# 14. Sample Size / Feasibility Strategy

## 14.1 No invented effect size

**[DECISION]**

Keine finale Sample-Size-Berechnung wird aus willkürlich angenommenen `r=.30` oder `R²=.10` abgeleitet.

## 14.2 Pilot size

Für Dataset P wird als **operative Solo-Developer-Zielgröße**, nicht als Power Claim, festgelegt:

```text
40–50 complete participants
```

Ein kleinerer Datensatz kann technische Feasibility zeigen, aber soll nicht zur Freigabe eines Big-Five-Modells genutzt werden.

## 14.3 Revised sample plan after pilot

Nach Dataset P werden mindestens geschätzt:

- Outcome SD je BFI-2-Domain,
- Predictor joint distribution,
- Predictor correlations,
- Missingness,
- Anteil `focal_general` verfügbar,
- Evidence-Sufficiency-Verteilung,
- plausibler R²-Bereich mit Unsicherheit,
- effective number of model parameters.

Danach wird die Calibration-N mit einer kontinuierlichen Prediction-Model-Sample-Size-Methode und simulationsbasierter Stability-Analyse neu festgelegt.

## 14.4 Development N

Es wird **keine feste kanonische Zahl in v0.1 behauptet**.

Für Ressourcenplanung gilt lediglich:

> Eine wissenschaftlich belastbare multivariate Calibration wird voraussichtlich **mehrere hundert eindeutige Personen** realistischer machen als einige Dutzend; die exakte Zahl muss aus dem Pilot und dem eingefrorenen Model Space folgen.

Falls die berechnete Zielgröße für einen Solo-Entwickler nicht erreichbar ist, wird der Scope reduziert:

- weniger Targets,
- nur Domain Prediction,
- kleinerer Predictor Set,
- Collaboration / academic partnership,
- oder kein produktiver Score.

Nicht zulässig ist, die Sample-Size-Anforderung durch komplexere Modelle zu „umgehen“.

## 14.5 Held-out N

Die Held-out-Größe wird separat auf gewünschte Präzision von:

- correlation,
- MAE/RMSE,
- R²,
- mean/variance bias,
- calibration slope/intercept

geplant.

Auch hier gilt:

```text
precision-based planning > rule of thumb
```

---

# 15. Baselines

Alle Baselines verwenden denselben participant-level Split und denselben temporalen Predictor Scope.

## B0 — Intercept / Mean Baseline

```text
predict training-set mean target score
```

Pflichtbaseline für MAE, RMSE und R².

## B1 — Simple communication-statistics baseline

Kleiner fest definierter Satz nichtpsychologischer Kommunikationsstatistiken, beispielsweise:

- message volume,
- mean/median message length,
- active days,
- response-latency summaries,
- session frequency.

Ziel:

> Prüfen, ob die aufwendige Behavioral Pipeline nur triviale Nutzungsmuster reproduziert.

## B2 — Lexical baseline

Low-/moderate-complexity Textmodell, bevorzugt:

```text
TF-IDF / n-gram representation
→ Ridge regression
```

Vocabulary, dimensionality reduction und Tuning ausschließlich innerhalb innerer Training-Folds.

## B3 — Direct text → LLM Big Five baseline

Ein eingefrorenes Foundation Model mit:

- fixer Model-ID/Version,
- fixem Prompt,
- fixem Chunking/Sampling,
- keinem Questionnaire-/Self-Report-Zugriff.

Diese Baseline ist Research Comparator, kein Produktionspfad.

Wenn Cloud-Inferenz nötig wäre, benötigt sie einen separaten expliziten Research-Consent; bevorzugt wird eine lokale Ausführung oder eine on-device erzeugte Baseline Prediction.

## B4 — V0.5 Pattern Model

Primary proposed architecture:

```text
10 focal-general Pattern supportRates
→ regularized regression
→ Domain target
```

## B5 — Facet Bridge Model

Sekundär und nur bei ausreichender Datenlage:

```text
Patterns
→ Facet targets
→ validated domain aggregation
```

---

# 16. Model Families

## 16.1 Primary: Ridge Regression

**[DECISION]**

Default für die erste Calibration:

```text
standardized predictors
→ Ridge regression
```

Begründung:

- wenige bis moderat viele, wahrscheinlich korrelierte Patterns,
- geringe Varianz der Koeffizienten wichtiger als aggressive Feature-Selektion,
- interpretierbar,
- geringe Komplexität.

## 16.2 Secondary: Elastic Net

Elastic Net wird als zweite lineare Modellfamilie evaluiert.

Es darf Ridge nur ersetzen, wenn nested out-of-sample Ergebnisse einen reproduzierbaren Vorteil zeigen.

## 16.3 Unregularized OLS

Kann als diagnostische Referenz dienen, ist aber nicht Default-Produktionskandidat.

## 16.4 Hierarchical / Multilevel Model

Erst für sekundäre Analysen, in denen Dyad-/Relationship-Level Variation explizit modelliert wird.

Es ist nicht notwendig, um die primäre Person-level Frage zu beantworten.

## 16.5 Deferred

In der ersten Studie nicht primär:

- random forests,
- gradient boosting,
- neural networks,
- deep multimodal models,
- end-to-end chat transformers.

Freigabe erst bei ausreichend größerem N und nachweisbarem inkrementellem Nutzen.

---

# 17. Preprocessing Rules

## 17.1 Train-only fitting

Alle datenabhängigen Transformationen werden ausschließlich auf Training-Daten fitten.

## 17.2 Missing predictors

`not_observable` oder `insufficient` wird nicht als `0` codiert.

Primärer Umgang:

1. Trait Equation prüft Feature Availability.
2. Fehlende Pattern können zu Abstention führen.
3. Falls Imputation experimentell geprüft wird, muss sie im Inner-CV trainiert werden und Missingness Indicators getrennt erhalten.

## 17.3 Target scaling

Questionnaire Target Scaling ist versionsgebunden.

Erlaubte Modelle:

- raw instrument scale,
- training-set standardized score.

Nicht erlaubt:

```text
standardize using full dataset including held-out test
```

Die Target Scale gehört in die Modellprovenienz.

---

# 18. Evaluation Metrics

## 18.1 Primary metrics per Domain

Für jede Domain separat:

```text
Pearson r
MAE
```

Pearson r misst Rang-/lineare Kovariation, MAE absolute Scoreabweichung.

Keiner der beiden Werte allein reicht.

## 18.2 Secondary metrics

```text
Spearman rho
RMSE
out-of-sample R²
mean prediction bias
predicted-vs-observed SD ratio
continuous calibration intercept
continuous calibration slope
```

Negative Out-of-sample-R²-Werte werden nicht abgeschnitten oder verborgen.

## 18.3 Distribution compression

Explizit reporten:

```text
SD(predicted) / SD(observed)
```

sowie Verteilungsplots.

Ein Modell, das fast alle Personen zur Mitte zieht, darf trotz moderater Korrelation nicht als präziser Individual Score ausgegeben werden.

## 18.4 Uncertainty intervals

Held-out-Metriken erhalten participant-level Bootstrap-Confidence-Intervals beziehungsweise eine andere vorab festgelegte robuste Unsicherheitsdarstellung.

Kein Resampling von Dyaden als wären sie unabhängige Personen.

## 18.5 Multiple targets

Domains sind confirmatory co-primary Targets.

Facetten sind secondary/exploratory und werden hinsichtlich multipler Vergleiche entsprechend gekennzeichnet; falls inferenzstatistische Tests berichtet werden, wird eine vorab definierte FDR-Kontrolle eingesetzt.

## 18.6 No dichotomization

Big-Five-Scores werden nicht in `high/low` geschnitten, nur um Accuracy/AUC zu erzeugen.

Primäre Aufgabe bleibt Continuous Prediction.

---

# 19. Model Comparison

## 19.1 Same held-out participants

Baselines werden auf denselben Personen verglichen.

## 19.2 Paired performance differences

Zu berichten sind beispielsweise:

```text
ΔMAE Pattern vs Mean
ΔMAE Pattern vs Lexical
Δr Pattern vs Lexical
Δr Pattern vs Direct LLM
```

mit paired participant-level uncertainty.

## 19.3 Value criterion

Die Behavioral Pipeline kann auf mindestens drei Arten Wert zeigen:

1. bessere Prediction,
2. gleiche Prediction bei besserer Interpretierbarkeit / Provenienz,
3. bessere selective prediction / besseres Erkennen von Nicht-Beobachtbarkeit.

Sie darf aber nicht als **genauer** beworben werden, wenn sie die einfacheren Baselines nicht empirisch schlägt.

---

# 20. Abstention / Selective Prediction

## 20.1 Fixed baseline policy

Zunächst wird die bereits existierende V0.5-Sufficiency-Logik als vorab definierte Selektionspolicy evaluiert.

Dabei gilt ausdrücklich:

```text
V0.5 adequate != psychometrically adequate
```

Es ist nur eine transparente Baseline.

## 20.2 Risk-Coverage Curve

Für jeden Trait wird reportet:

```text
coverage
vs.
MAE / RMSE / r / R²
```

unter zunehmend strengen Evidence-Anforderungen.

## 20.3 Learned abstention threshold

Falls ein Threshold gelernt wird:

- ausschließlich Dataset C / Inner CV,
- nie auf Dataset H optimieren.

## 20.4 Product guard

Ein Modell darf nicht deshalb als „besser“ gelten, weil es nur bei einem winzigen, besonders einfachen Teil der Nutzer Prediction ausgibt.

Deshalb müssen immer gemeinsam berichtet werden:

```text
performance + coverage
```

## 20.5 Selective fairness

Abstention-Raten werden deskriptiv nach relevanten Gruppen geprüft, weil ein Evidence Filter bestimmte Nutzertypen systematisch ausschließen kann.

---

# 21. Context Generalization

## 21.1 Primary claim

Primary Validation betrifft:

```text
new participant
using focal-general communication patterns
```

## 21.2 Cross-dyad generalization

Sekundär wird pro Held-out-Teilnehmer geprüft:

- Prediction aus einzelnen ausreichend beobachteten Dyaden,
- Prediction aus focal-general Aggregation,
- Streuung der Trait Predictions über Dyaden.

Dyad-Predictions bleiben innerhalb derselben Person gruppiert.

## 21.3 Relationship-type generalization

Nur bei ausreichender Stichprobe:

```text
friendship-derived patterns
romantic-derived patterns
family-derived patterns
```

separat vergleichen.

Eine Prediction, die nur in romantischen Chats funktioniert, darf nicht als relationship-general Personality Validity bezeichnet werden.

## 21.4 Temporal generalization

Für Personen mit genügend Daten:

```text
early-window prediction
vs.
late-window prediction
```

und Stabilität der Pattern-/Trait-Prediction prüfen.

## 21.5 Cross-platform / offline limits

WhatsApp-basierte Validität wird nicht auf:

- Calls,
- Face-to-face behavior,
- andere Plattformen

verallgemeinert, solange keine Daten dies stützen.

---

# 22. Bias / Generalizability

## 22.1 First-study population scope

**[DECISION]**

Die erste Calibration soll den Scope bewusst enger halten, bevorzugt:

```text
adults
German-dominant questionnaire administration
1:1 WhatsApp text communication
```

Code-Switching / Mehrsprachigkeit im Chat wird nicht automatisch ausgeschlossen, aber dokumentiert.

## 22.2 Record, do not silently normalize away

Mindestens als Research Metadata erfassen:

- Alter,
- Geschlecht,
- primäre Chat-Sprache(n),
- Mehrsprachigkeit / Code-Switching,
- Beziehungstypen,
- Chatintensität,
- Anzahl importierter Dyaden,
- Datenzeitraum,
- bekannte andere Kommunikationskanäle,
- optionale kulturelle/regionale Kontextvariablen nur bei sinnvoller, consentierter Erhebung.

## 22.3 Primary model predictors

Demografische Merkmale werden in der ersten Primary Personality Prediction **nicht** als versteckte Hilfsprädiktoren verwendet.

Sie dienen zunächst:

```text
performance audit
bias audit
generalizability description
```

## 22.4 Sparse subgroup rule

Keine starken Fairness-/Bias-Claims für Subgruppen mit zu kleinen Zellen.

Dann lautet das Ergebnis:

```text
insufficient subgroup evidence
```

---

# 23. Communication Evidence Quantity

## 23.1 No raw-message universal cutoff

Es wird keine wissenschaftliche Regel wie:

```text
1000 messages = enough personality data
```

kanonisiert.

## 23.2 Evidence-based eligibility

Relevant sind stattdessen:

- Zahl eligible Opportunities pro Pattern,
- Zahl ausreichend beobachteter Dyaden,
- zeitliche Abdeckung,
- Pattern Availability,
- Lower-layer ambiguity.

## 23.3 Unequal archives

Ungleich große Chatarchive werden nicht durch naive Message-Counts gewichtet.

Pattern Rates bleiben opportunity-aware; zusätzliche Datenmenge beeinflusst primär Precision/Sufficiency und Abstention.

## 23.4 Volume sensitivity

Performance wird nach Evidence-Menge stratifiziert.

Damit wird geprüft, ob das Modell:

- ab einer gewissen Evidenz stabiler wird,
- nur für Heavy Chatters funktioniert,
- oder durch Datenvolumen selbst verzerrt wird.

---

# 24. Privacy / Research Data Architecture

## 24.1 Default research donation

**[DECISION]**

Für die Pattern-basierte Hauptstudie soll nach Möglichkeit **kein Raw Chat zentral gesammelt werden**.

Bevorzugter Ablauf:

```text
Raw WhatsApp export
    ↓ local device
V0.1–V0.5
    ↓
Research feature bundle
    + Questionnaire Result
    + required metadata
    ↓
Research dataset
```

## 24.2 Counterpart data minimization

Counterpart identifiers werden für Research Export pseudonymisiert beziehungsweise nur als lokale Dyad IDs übertragen, soweit die Forschungsfrage keine Identität benötigt.

## 24.3 Text baselines

Lexical und Direct-LLM-Baselines sollen bevorzugt lokal berechnet und nur als:

- derived feature vectors,
- predictions,
- audit metadata

exportiert werden.

Cloud-basierte Rohtextanalyse benötigt einen separaten, ausdrücklichen Research Consent und ist nicht Default.

---

# 25. Reproducibility / Study Freeze

Vor Start von Dataset C werden eingefroren:

```text
studyId
protocolVersion
questionnaireInstrumentVersionId
questionnaire scoring definitionHash
featureSetVersion
V0.1–V0.5 package versions
observationWindowPolicy
inclusion / exclusion rules
primary targets
secondary targets
model families
hyperparameter search spaces
resampling plan
metrics
baseline definitions
abstention policies
bias audit fields
```

Vor Öffnung von Dataset H zusätzlich:

```text
modelGenerationId
final feature pipeline
final model family
final hyperparameters
final coefficients
final abstention rule
analysis script version
code commit
```

---

# 26. Model Generation Lifecycle

```text
PILOT
  ↓
protocol refinement
  ↓
CALIBRATION GENERATION
  ↓
participant-level internal validation
  ↓
MODEL FREEZE
  ↓
HELD-OUT EVALUATION
  ↓
TARGET-SPECIFIC VALIDATION RECORDS
  ↓
optional EXTERNAL REPLICATION
```

Ändert sich nach Model Freeze eine predictive relevante Komponente:

```text
new modelGenerationId
```

---

# 27. Decision Rules After Held-out Evaluation

## 27.1 Trait-specific promotion

Jede Domain wird separat beurteilt.

Mögliche Outcomes:

```text
supported_for_scope
provisional_only
insufficient_evidence
unsupported
```

Nicht alle fünf Domains müssen denselben Status erhalten.

## 27.2 No baseline value

Wenn Pattern Model den Intercept-/Mean-Baseline bei absoluten Fehlermaßen nicht sinnvoll übertrifft:

```text
no numeric trait score
```

für diesen Target/Scope.

## 27.3 No construct convergence

Wenn Out-of-sample Korrelation nahe null beziehungsweise hochunsicher ist, selbst bei akzeptablem MAE durch Mittelwertkompression:

```text
no claim of individual-difference validity
```

## 27.4 Compression failure

Wenn Prediction-Verteilung stark kollabiert:

```text
no precise individual score claim
```

auch wenn `r` moderat aussieht.

## 27.5 Context-only signal

Wenn Trait Prediction nur aus bestimmten Beziehungstypen funktioniert:

```text
context-limited evidence
```

statt focal-general Personality Claim.

## 27.6 Selective-only validity

Wenn ausreichende Validität nur bei hoher Evidence Sufficiency entsteht:

```text
selective prediction allowed
```

mit expliziter Coverage.

Kein Score für die ausgeschlossenen Fälle.

## 27.7 Pipeline does not beat simpler baselines

Wenn Lexical oder Direct-LLM Baseline gleich gut oder besser ist:

- keine Behauptung predictive superiority,
- Evidence Graph kann weiterhin Erklärbarkeit/Provenienz liefern,
- Pattern-Pipeline muss ihren Mehrwert separat zeigen.

---

# 28. First Study Analysis Matrix

| Question | Level | Confirmatory? | Dataset | Model / Metric |
|---|---|---:|---|---|
| Predict 5 Domains from V0.5 Patterns | participant | yes | C + H | Ridge; r + MAE primary |
| Elastic Net vs Ridge | participant | secondary | C; frozen choice → H | paired performance |
| Facet prediction | participant | secondary | C + H | 15 facet targets |
| Facet bridge improves domains | participant | secondary | C + H | direct vs bridge |
| Pattern model beats mean baseline | participant | yes | H | ΔMAE, ΔR² |
| Pattern model beats simple stats | participant | yes | H | paired metrics |
| Pattern model beats lexical model | participant | yes/secondary | H | paired metrics |
| Pattern model vs direct LLM | participant | secondary | H | paired metrics |
| Evidence abstention improves performance | participant | yes secondary | C tune, H eval | risk-coverage |
| Cross-dyad stability | participant×dyad nested | secondary | H | within-person dispersion |
| Temporal stability | participant×window nested | secondary | H | prediction correlation / error |
| Subgroup / language audit | participant | descriptive | H | metric + coverage CIs |

---

# 29. Required Minor Contract Hardening Before Real Model Import

Dieser Plan implementiert nichts. Er identifiziert aber folgende V0.9-Härtungen als notwendig, bevor ein echtes trainiertes Modell als kanonischer Artifact importiert wird.

## 29.1 Validation Evidence Object

Benötigt wird konzeptionell:

```ts
interface BigFiveValidationRecord {
  modelGenerationId: string;
  target: TraitTarget;
  studyId: string;
  criterionInstrumentVersionId: string;
  cohort: string;
  populationScope: string;
  communicationScope: string;
  evidencePolicyVersion: string;
  sampleSize: number;
  metrics: ...;
  uncertaintyIntervals: ...;
  baselineComparisons: ...;
  status: ...;
}
```

## 29.2 Extended Training Provenance

Numeric Equation Training Provenance muss den Study-Run reproduzierbar machen, nicht nur benennen.

## 29.3 Target-specific Estimate Eligibility

`held_out_validated_estimate` darf nur entstehen, wenn für genau diesen Target ein kompatibler Validation Record existiert.

## 29.4 Instrument-neutral future ontology

Die 15-Facet-Hierarchie bleibt für BFI-2 Generationen zulässig, muss aber langfristig von einer universellen Facet-Annahme entkoppelt werden.

## 29.5 Feature Contract Versioning

Wenn spätere Generationen andere V0.5-Features als `support_rate` verwenden, muss dies ein expliziter Feature Contract sein und keine still erweiterte Equation.

---

# 30. What We Explicitly Do Not Do

```text
No invented coefficients.
No synthetic participants presented as empirical calibration.
No row-wise dyad CV.
No questionnaire leakage into communication inference.
No self-report leakage into communication inference.
No feature selection on held-out test.
No test-set normalization.
No post-hoc threshold tuning on held-out test.
No forced five-score output.
No forced facet bridge.
No high/low dichotomization.
No universal personality claim from one dyad.
No fake sample-size precision.
No deep learning because it looks advanced.
No claim that questionnaire self-report is perfect ground truth.
```

---

# 31. Phased Execution Plan

## Phase CV-0 — Research Protocol Freeze

1. Register exact German BFI-2 version and license metadata in V0.6-compatible form.
2. Define research consent and local-first export bundle.
3. Freeze participant identity / dyad requirements.
4. Freeze pilot observation-window candidates.
5. Implement research-only feature manifest and split manifest schemas if required.

**No model coefficients.**

## Phase CV-1 — Feasibility Pilot

Operational target:

```text
40–50 complete participants
```

Outputs:

- predictor availability,
- Evidence Sufficiency distribution,
- target variance,
- dyad count distribution,
- data volume distribution,
- compute runtime,
- missingness,
- preliminary correlation matrix for sample-size planning only,
- revised sample-size simulation.

Pilot performance is not production validity.

## Phase CV-2 — Sample Plan Revision + Preregistration

Using Pilot estimates:

- choose candidate predictor count,
- run continuous-prediction sample-size planning,
- run simulation-based instability / degradation scenarios,
- determine Dataset C and H targets,
- preregister confirmatory targets/metrics/splits.

## Phase CV-3 — Calibration Cohort

- collect Dataset C,
- nested participant-level validation,
- compare model families and baselines,
- choose/freeze model generation,
- do not inspect H.

## Phase CV-4 — Frozen Held-out Evaluation

- apply frozen generation once,
- compute trait-specific metrics,
- compute baseline differences,
- compute distribution bias,
- compute abstention risk-coverage,
- create target-specific Validation Records.

## Phase CV-5 — External / Generalization Study

Only if warranted:

- new cohort,
- different recruitment source,
- possibly different questionnaire instrument at Domain level,
- language / relationship-type replication.

---

# 32. Definition of Done — Plan v0.1

`BIG_FIVE_CALIBRATION_VALIDATION_PLAN_v0.1` gilt als erfüllt, wenn folgende Entscheidungen kanonisiert sind:

1. Questionnaire Criterion ist versioniert und kein Ground-Truth-Claim.
2. Deutsche BFI-2-Vollversion ist primärer First-study Criterion Candidate.
3. Domains sind primäre Targets; Facets sekundär.
4. Facet Bridge ist empirische Hypothese, kein Architekturzwang.
5. Teilnehmer ist primäre unabhängige Unit of Analysis.
6. Multiple Dyaden derselben Person bleiben in demselben Split.
7. Primary Trait Model nutzt focal-general Patterns.
8. Primary Feature Set startet konservativ mit den zehn Pattern `supportRate`s.
9. Evidence Sufficiency ist primär Gate/Stratifier, kein versteckter Trait-Prädiktor.
10. Predictor Window liegt vor Questionnaire Administration.
11. Pilot, Calibration und Held-out Cohort sind getrennt.
12. Tuning erfolgt participant-aware und verschachtelt.
13. Held-out-Evidence wird bei Modelländerung nicht wiederverwendet.
14. Mean, simple-statistical, lexical, direct-LLM und Pattern-basierte Baselines sind vorgesehen.
15. Ridge ist primäre Modellfamilie; Elastic Net sekundär.
16. Pearson r + MAE sind primäre Domain-Metriken.
17. R², RMSE, Spearman, mean/variance bias und calibration diagnostics werden zusätzlich berichtet.
18. Score-distribution compression wird explizit geprüft.
19. Abstention wird als Risk-Coverage-Problem evaluiert.
20. Context-/Dyad-/Temporal-Generalisation bleibt scope-spezifisch.
21. Bias-/Language-/Chat-intensity-Dimensionen bleiben sichtbar.
22. Raw private chats müssen für die Pattern-Hauptstudie nicht zentral gespeichert werden.
23. Sample Size wird nach Pilotdaten simulations-/prediction-orientiert revidiert.
24. Validierungsclaims werden trait- und scope-spezifisch gemacht.
25. Ein negativer Befund kann korrekt zu `unsupported` / `no estimate` führen.

---

# 33. Kanonische Leitregeln nach diesem Plan

> **A participant, not a chat, is the independent prediction unit.**

> **Questionnaire scores are operational criteria, not ground truth.**

> **Domains first; facets must earn their bridge empirically.**

> **Evidence quantity controls eligibility before it becomes a personality signal.**

> **No model choice may see the final held-out cohort.**

> **Validation is target-, cohort-, instrument- and scope-specific.**

> **Performance without coverage is incomplete when abstention is allowed.**

> **A simpler baseline that performs equally well is a scientifically meaningful result.**

> **If the evidence does not support a Trait, the correct product output is no score.**

---

# 34. Research Sources Used for v0.1 Decisions

## Project Canon

- `PROJECT_CHARTER v0.1`
- `RESEARCH_AUDIT v0.1`
- `FOUNDATION_AUDIT v0.1`
- `ARCHITECTURE v0.2`
- `V0.5_PATTERN_ENGINE_SPEC v0.5`
- `V0.6_QUESTIONNAIRE_LAYER_SPEC v0.6`
- `V0.7_SELF_REPORT_LAYER_SPEC v0.7`
- `V0.8_INTEGRATION_ENGINE_SPEC v0.8`
- `V0.9_INITIAL_BIG_FIVE_MODEL_SPEC v0.9`

## Personality / Language Prediction

- Park, G., Schwartz, H. A., Eichstaedt, J. C., Kern, M. L., Kosinski, M., Stillwell, D. J., Ungar, L. H., & Seligman, M. E. P. (2015). *Automatic Personality Assessment Through Social Media Language*. Journal of Personality and Social Psychology, 108(6), 934–952. DOI: 10.1037/pspp0000020.
- Peters, H., Cerf, M., & Matz, S. C. (2024). *Large Language Models Can Infer Personality from Free-Form User Interactions*. arXiv:2405.13052.
- Zhu, J., Jin, R., & Coifman, K. G. (2025). *Can LLMs Infer Personality from Real World Conversations?* arXiv:2507.14355.

## Big Five Instruments

- Soto, C. J., & John, O. P. (2017). *The Next Big Five Inventory (BFI-2): Developing and Assessing a Hierarchical Model With 15 Facets to Enhance Bandwidth, Fidelity, and Predictive Power*. Journal of Personality and Social Psychology, 113, 117–143. DOI: 10.1037/pspp0000096.
- Danner, D., Rammstedt, B., Bluemke, M., Lechner, C., Berres, S., Knopf, T., Soto, C. J., & John, O. P. *Die deutsche Version des Big Five Inventory 2 (BFI-2)*. GESIS ZIS, DOI: 10.6102/zis247.
- Johnson, J. A. (2014). *Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory: Development of the IPIP-NEO-120*. Journal of Research in Personality, 51, 78–89. DOI: 10.1016/j.jrp.2014.05.003.
- International Personality Item Pool (IPIP), official public-domain and scoring documentation.

## Validation / Leakage / Resampling

- Cawley, G. C., & Talbot, N. L. C. (2010). *On Over-fitting in Model Selection and Subsequent Selection Bias in Performance Evaluation*. Journal of Machine Learning Research, 11, 2079–2107.
- Karbalaie, A., Abtahi, F., & Häger, C. K. (2026). *Participant-Aware Model Validation for Repeated-Measures Data: Comparative Cross-Validation Study*. JMIR AI, 5, e87728. DOI: 10.2196/87728.

## Regularization

- Zou, H., & Hastie, T. (2005). *Regularization and Variable Selection via the Elastic Net*. Journal of the Royal Statistical Society: Series B, 67(2), 301–320. DOI: 10.1111/j.1467-9868.2005.00503.x.
- Pavlou, M., Ambler, G., Seaman, S. R., Guttmann, O., Elliott, P., King, M., & Omar, R. Z. (2016). *Review and evaluation of penalised regression methods for risk prediction in low-dimensional data with few events*. Statistics in Medicine.

## Sample Size / Prediction Model Stability

- Riley, R. D., Snell, K. I. E., Ensor, J., et al. (2019). *Minimum sample size for developing a multivariable prediction model: Part I — Continuous outcomes*. Statistics in Medicine, 38(7), 1262–1275. DOI: 10.1002/sim.7993.
- Archer, L., Snell, K. I. E., Ensor, J., Hudda, M. T., Collins, G. S., & Riley, R. D. (2021). *Minimum sample size for external validation of a clinical prediction model with a continuous outcome*. Statistics in Medicine.
- Riley, R. D., Whittle, R., Sadatsafavi, M., Martin, G. P., Pate, A., Collins, G. S., & Ensor, J. (2026). *A general sample size framework for developing or updating a predictive algorithm: with application to clinical prediction models*. BMC Medical Research Methodology.

## Selective Prediction

- Geifman, Y., & El-Yaniv, R. (2017). *Selective Classification for Deep Neural Networks*. NeurIPS.
- Geifman, Y., & El-Yaniv, R. (2019). *SelectiveNet: A Deep Neural Network with an Integrated Reject Option*. ICML / PMLR 97, 2151–2159.
- Shah, A., Bu, Y., Lee, J. K.-W., et al. (2021). *Selective Regression Under Fairness Criteria*. arXiv:2110.15403.

---

# 35. Immediate Next Research Step

Der nächste Schritt nach diesem Dokument ist **nicht V1.0**.

Er lautet:

```text
CALIBRATION STUDY PROTOCOL / DATA MANIFEST
```

mit:

1. exakter deutscher BFI-2-Instrumentversion,
2. Consent-/Privacy-Schema,
3. Pilot-Recruitment-Plan,
4. Research Feature Bundle,
5. participant-level Split Manifest,
6. Analysis/Metric Manifest,
7. V0.9 minor provenance/validation-contract patch specification.

Erst danach beginnt echte Pilotdatenerhebung.
