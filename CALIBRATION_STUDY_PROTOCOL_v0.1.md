# CALIBRATION STUDY PROTOCOL v0.1

**Projekt:** Longitudinal Behavioral Modeling from Private Communication  
**Sprint:** Big Five Calibration / Validation  
**Version:** 0.1  
**Stand:** 18. August 2026  
**Status:** Draft research protocol for CV-0 freeze — no participant recruitment yet  
**Übergeordnete Referenz:** `BIG_FIVE_CALIBRATION_VALIDATION_PLAN_v0.1`

---

# 1. Zweck

Dieses Protokoll operationalisiert Phase **CV-0 — Research Protocol Freeze**.

Es definiert die erste empirische Machbarkeitsstudie, ohne bereits ein Big-Five-Modell zu kalibrieren.

Die Studie beantwortet zunächst:

> Können aus der bestehenden V0.1–V0.5 Communication Pipeline für reale Personen ausreichend stabile, beobachtbare und vergleichbare Pattern-Features gewonnen werden, um anschließend eine wissenschaftlich vertretbare Calibration-Studie zu planen?

Die Pilotstudie ist ausdrücklich **keine Produktvalidierung** und darf keine produktiven Big-Five-Scores freigeben.

---

# 2. Status-Tags

- **[CANON]** bereits durch Projektquellen festgelegt
- **[RESEARCH]** durch externe Forschung/Instrumentdokumentation gestützt
- **[INFERENCE]** daraus für dieses Projekt abgeleitet
- **[DECISION]** für dieses Studienprotokoll festgelegt
- **[OPEN]** vor Rekrutierungsstart noch zu klären

---

# 3. Study Identity

**[DECISION]**

```text
studyId = PBM-BF-CAL-PILOT-001
protocolVersion = 0.1
studyPhase = feasibility_pilot
modelGenerationId = none
```

Es existiert in diesem Pilot **keine trainierte Model Generation**.

---

# 4. Forschungsfragen

## 4.1 Primary feasibility questions

1. Welcher Anteil vollständiger Teilnehmer erzeugt mindestens zwei aufgelöste 1:1-Dyaden und damit `focal_general`-Pattern-Evidenz?
2. Welche der zehn V0.5-Patterns sind bei realen Daten ausreichend häufig beobachtbar?
3. Wie verteilen sich Evidence Sufficiency, Missingness, Dyadenzahl, Zeitabdeckung und Datenvolumen?
4. Wie groß ist die Varianz der fünf BFI-2-Domain-Scores in der Pilotpopulation?
5. Welche Pattern-Features sind stark korreliert oder praktisch konstant?
6. Wie stark verändert sich Predictor Availability bei verschiedenen zulässigen Pre-Criterion-Observation-Windows?
7. Wie hoch sind lokale Laufzeit und technische Fehlerraten der Pipeline?
8. Ist der Research-Export ohne zentrale Speicherung von Raw Chats praktikabel?

## 4.2 Exploratory questions

- Welche 15 BFI-2-Facetten zeigen genügend Criterion-Varianz für spätere explorative Prediction?
- Welche Pattern unterscheiden sich stark nach Dyade oder Zeitraum?
- Wie häufig würde die derzeitige Evidence-Sufficiency-Logik zu Abstention führen?

**Keine Pilotkorrelation wird als Validierungsnachweis interpretiert.**

---

# 5. Criterion Instrument

## 5.1 Exact first-study criterion

**[RESEARCH]** Die deutsche Vollversion des BFI-2 bei GESIS ZIS umfasst 60 Items, fünf Domains und 15 Facetten; die deutsche Adaptation dokumentiert Scoring, Reliabilität und Validität.

**[DECISION]**

```text
instrument = Big Five Inventory 2 (BFI-2)
locale = de-DE
form = full 60-item self-report
primary source = GESIS ZIS
source DOI = 10.6102/zis247
original instrument = Soto & John BFI-2
```

Primary Domain Targets:

```text
Extraversion
Verträglichkeit
Gewissenhaftigkeit
Negative Emotionalität
Offenheit
```

Secondary Facet Targets:

```text
Geselligkeit
Durchsetzungsfähigkeit
Aktivität
Mitgefühl
Höflichkeit
Vertrauen
Ordnungsliebe
Fleiß
Verlässlichkeit
Ängstlichkeit
Niedergeschlagenheit
Unbeständigkeit der Gefühle
Ästhetisches Empfinden
Intellektuelle Neugierde
Kreativer Einfallsreichtum
```

## 5.2 Instrument version record

Vor Administration wird in V0.6-kompatibler Form ein immutable Instrument-Version-Record registriert mit:

```text
instrumentVersionId
locale
definitionHash
item order
response scale
reverse-keying
facet/domain scoring rules
sourceRefs
license metadata
```

## 5.3 Licensing guard

**[RESEARCH]** Die offizielle BFI-2-Seite erlaubt persönliche und Forschungsnutzung. Die GESIS-ZIS-Seite führt für die deutsche Fassung eine Standard License und weist für andere Zwecke auf Kontakt mit den Autor:innen hin.

**[DECISION]**

- Verwendung in diesem Pilot ausschließlich als **Research Criterion**.
- Diese Entscheidung ist **keine Freigabe für kommerzielle Built-in-Nutzung**.
- Produktive/commercial redistribution bleibt `OPEN` und muss separat geklärt werden.

---

# 6. Population and Recruitment

## 6.1 Pilot target

**[CANON]**

```text
operational target = 40–50 complete participants
```

Diese Zahl ist ein Feasibility-Ziel, keine Power-Behauptung.

## 6.2 Initial population scope

**[DECISION]** Für den ersten Pilot:

- Erwachsene 18–65 Jahre.
- ausreichende Deutschkenntnisse für die deutsche BFI-2-Administration.
- mindestens ein exportierbarer WhatsApp-1:1-Chat mit eigener Teilnahme.
- für den **primary focal-general feasibility subset**: mindestens zwei eindeutig aufgelöste 1:1-Dyaden.
- Teilnehmer mit nur einer Dyade bleiben für technische und dyad-spezifische Sekundäranalysen erhalten.

## 6.3 Exclusion rules

Ausschluss aus der vollständigen Pilotanalyse bei:

- nicht einwilligungsfähiger oder nicht vollständig dokumentierter Teilnahme,
- unvollständigem/ungültigem BFI-2 nach dessen Scoring-/Missingness-Regeln,
- technisch nicht verarbeitbaren Communication-Daten,
- nicht auflösbarer focal identity,
- fehlendem Research Feature Bundle.

Nicht automatisch ausschließen wegen:

- kleiner Chatmenge,
- geringer Pattern-Evidenz,
- fehlender zweiter Dyade.

Solche Fälle sind selbst wichtige Feasibility-/Abstention-Daten.

## 6.4 Recruitment source

**[OPEN]** Der erste konkrete Recruitment-Kanal wird vor Start festgelegt und provenance-tragend dokumentiert, z. B. persönliche Netzwerke, universitäre Rekrutierung oder Online-Rekrutierung.

Der Kanal muss später als Generalisierbarkeitsgrenze berichtet werden.

---

# 7. Unit of Analysis and Identity

## 7.1 Independent unit

**[CANON]**

```text
1 participant = 1 independent primary modeling unit
```

Chats, Dyaden und Zeitfenster derselben Person sind verschachtelte Evidenzquellen.

## 7.2 Focal-general eligibility

Primary generalized-trait feasibility requires:

```text
resolved identity across >= 2 distinct 1:1 dyads
```

## 7.3 No cross-split participant leakage

Alle Daten derselben Person müssen in späteren Train/Tune/Test-Splits vollständig zusammenbleiben.

---

# 8. Temporal Design

## 8.1 Criterion timing

**[DECISION]** Communication Predictor Evidence muss zeitlich **vor oder spätestens unmittelbar vor** der Questionnaire-Administration liegen.

Keine spätere Chatkommunikation darf in die Predictor-Bildung für denselben Criterion-Zeitpunkt eingehen.

## 8.2 Pilot window candidates

Für Feasibility werden, soweit Daten vorhanden sind, folgende Pre-Criterion-Fenster erzeugt:

```text
6 months
12 months
24 months
```

Diese Fenster dienen nur zum Vergleich von:

- Predictor Availability,
- Evidence Sufficiency,
- Stabilität,
- Datenmenge,
- Rechenaufwand.

Das finale Prediction Window wird erst nach dem Pilot für Dataset C eingefroren.

---

# 9. Communication Processing

## 9.1 Canonical pipeline

```text
V0.1 Canonical Communication
→ V0.2 Interaction Structure
→ V0.3 Pragmatic + Communicative Annotation
→ V0.4 Semantic Events / Behavioral Observations / Opportunities
→ V0.5 Pattern Engine
→ Research Feature Bundle
```

## 9.2 Primary predictor bundle

Die Pilot-Hauptfeatures sind die bestehenden zehn Pattern Types:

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

Primary numerical candidate per Pattern:

```text
supportRate
```

Nur wenn V0.5 das Pattern innerhalb des aktuellen Scope als verfügbar ausgibt.

## 9.3 Meta-evidence retained separately

Zusätzlich exportiert werden u. a.:

```text
sufficiency status
eligible evidence count
supporting count
counterevidence count
ambiguous/excluded counts
dyad count
temporal coverage
evidenceScope IDs
observability state
pattern scope level
```

Diese Variablen sind im Pilot primär **Eligibility-/Audit-/Stratification-Metadaten**, nicht automatisch Trait-Prädiktoren.

---

# 10. Privacy and Research Data Flow

## 10.1 Default architecture

**[DECISION]**

```text
Raw WhatsApp export
    ↓ participant device / local research client
V0.1–V0.5 local processing
    ↓
Research Feature Bundle
+ BFI-2 result
+ minimal participant/research metadata
    ↓
Research dataset
```

**Raw private chat text is not part of the default central research donation.**

## 10.2 Counterpart minimization

- keine Klarnamen von Chatpartnern im Research Dataset,
- keine Telefonnummern,
- keine originalen Participant IDs aus Messengerexporten,
- Dyaden nur als study-local pseudonymous IDs,
- keine Cross-participant counterpart linkage, sofern nicht explizit und methodisch erforderlich.

## 10.3 Derived data are still protected data

**[DECISION]** Das Research Feature Bundle wird konservativ als **pseudonymes personenbezogenes Forschungsdatum** behandelt, nicht automatisch als anonym.

## 10.4 Raw-text baselines

Lexical oder Direct-LLM-Baselines werden nach Möglichkeit lokal berechnet. Zentral exportiert werden nur:

- Featurevektoren,
- Modellprediction,
- Audit-/Versionierungsmetadaten.

Cloud-basierte Übertragung von Raw Chats gehört **nicht** zum Pilot-Default.

---

# 11. Consent / Participant Information Schema

Dieses Protokoll ist **kein Rechtsgutachten** und ersetzt keine institutionelle Datenschutz-/Ethikprüfung.

Vor Rekrutierungsstart muss die Teilnehmerinformation mindestens explizit enthalten:

1. Forschungszweck und Study ID.
2. Welche eigenen Daten verarbeitet werden.
3. Dass private Chats auch Inhalte anderer Personen enthalten können.
4. Dass Raw Chats standardmäßig lokal bleiben und nicht zentral gespendet werden.
5. Welche abgeleiteten Research Features übertragen werden.
6. Welche Questionnaire-Daten übertragen werden.
7. Zweck und Umfang der Metadaten.
8. Pseudonymisierungskonzept.
9. Aufbewahrungs-/Löschkonzept.
10. mögliche Empfänger/Verarbeitungsorte.
11. Freiwilligkeit und Widerrufs-/Betroffenenrechte entsprechend der final festgelegten Rechtsgrundlage.
12. getrennte Zustimmung für optionale Raw-text-/Cloud-Baselines, falls diese später überhaupt eingesetzt werden.
13. Hinweis, dass keine klinische Diagnose erfolgt.
14. Hinweis, dass Pilotoutputs keine validierten Persönlichkeitsscores darstellen.

**[OPEN]** Konkrete Rechtsgrundlage, Controller-Verantwortlichkeit, Aufbewahrungsdauer und institutionelle Datenschutztexte werden vor Start mit der zuständigen Stelle geklärt.

---

# 12. Ethics / Governance Gate

**[RESEARCH]** Die Universität Freiburg verfügt über eine Ethikkommission, die Forschende berät.

**[DECISION]** Vor Rekrutierung gilt ein Governance Gate:

```text
NO RECRUITMENT
until
ethics/data-protection route is resolved
```

Zu klären:

- Wird die Studie als universitäres Forschungsprojekt durchgeführt?
- Wer ist Principal Investigator / verantwortliche Stelle?
- Ist eine formelle Ethikvotums-/Beratungsanfrage erforderlich oder sinnvoll?
- Welche Datenschutzstelle ist zuständig?
- Welche Datenverarbeitungsvereinbarungen werden bei eingesetzten Tools benötigt?

Bis zur Klärung kann der technische Research Stack mit ausschließlich synthetischen Daten weiterentwickelt werden.

---

# 13. Questionnaire Measurement Roles

## Pilot

Alle Pilot-Questionnaire-Results, deren Outcomes für Designentscheidungen verwendet werden, gelten für die spätere Generation als:

```text
measurementRole = calibration_training_target
studyId = PBM-BF-CAL-PILOT-001
modelExposure = exposed_to_development
```

Sie dürfen später **nicht** als unabhängiger held-out Criterion derselben Model Generation etikettiert werden.

---

# 14. Pilot Analysis Plan

## 14.1 Descriptive outputs

Pro Domain und Facet:

- N complete/scorable,
- mean,
- SD,
- range,
- missingness.

Pro Pattern:

- availability,
- sufficiency distribution,
- supportRate distribution,
- dyad coverage,
- temporal coverage,
- ambiguous/excluded evidence,
- observability states.

Systemweit:

- import success rate,
- processing failures,
- runtime distribution,
- archive size distribution,
- number of usable dyads.

## 14.2 Correlation matrix

Explorative Predictor–Predictor- und Predictor–Criterion-Korrelationen dürfen für:

- Sample-Size-Planung,
- Redundanzprüfung,
- Feature-Feasibility

verwendet werden.

Sie dürfen nicht als held-out Validität publiziert oder als Produktfreigabe verwendet werden.

## 14.3 No pilot model promotion

Keine Pilotmodell-Performance darf zu:

```text
held_out_validated
production_ready
validated_personality_score
```

führen.

---

# 15. Pilot Completion Criteria

Dataset P gilt als abgeschlossen, wenn:

1. 40–50 vollständige Teilnehmer angestrebt und Recruitment Outcome dokumentiert wurde.
2. Technical failure / dropout / incomplete rates bekannt sind.
3. BFI-2-Domain-Verteilungen vorliegen.
4. Pattern Availability und Sufficiency für alle zehn Pattern dokumentiert sind.
5. focal-general eligibility rate bekannt ist.
6. Window-Sensitivity (6/12/24 Monate) soweit möglich dokumentiert ist.
7. Privacy-/consent workflow praktisch getestet wurde.
8. Research Feature Bundle reproduzierbar erzeugt wurde.
9. Preliminary covariance structure für Sample-Size-Planung verfügbar ist.
10. Dataset-C/H Sample-Size-Plan revidiert werden kann.

---

# 16. Explicit Non-Goals

Dieser Pilot erzeugt nicht:

- finale Pattern→Trait-Koeffizienten,
- produktive Big-Five-Scores,
- universelle Facet-Mappings,
- Relationship-Typen,
- Diagnosen,
- Partner-Persönlichkeitsprofile,
- Cloud-Raw-Chat-Datensatz,
- endgültige Sample-Size-Aussage für Calibration,
- held-out Validation.

---

# 17. Immediate CV-0 Open Items

Vor echter Rekrutierung müssen nur noch folgende Punkte geschlossen werden:

1. exakter V0.6 Instrument-Version-Record + `definitionHash`,
2. finaler Research Feature Bundle Contract,
3. Participant/Split Manifest Contract,
4. Analysis Manifest Contract,
5. Datenschutz-/Ethikroute und Verantwortlichkeit,
6. konkrete Recruitment Source,
7. V0.9 target-specific validation/provenance patch spec.

Danach kann **CV-1 Feasibility Pilot** starten.
