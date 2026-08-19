# ARCHITECTURE v0.2

**Projekt:** Longitudinal Behavioral Modeling from Private Communication  
**Version:** 0.2  
**Stand:** 18. August 2026  
**Status:** Kanonische technische Architekturgrundlage  
**Übergeordnete Referenz:** `PROJECT_CHARTER v0.1`  
**Ersetzt:** `ARCHITECTURE v0.1`  
**Research-Grundlagen:** `RESEARCH_AUDIT v0.1`, `FOUNDATION_AUDIT v0.1`  
**Unveränderte Implementierungsspezifikation:** `V0.1_WHATSAPP_PARSER_SPEC v0.1`

---

# 1. Zweck dieses Dokuments

Dieses Dokument konsolidiert die technische Architektur nach dem ersten Research Audit und dem Foundation Audit.

Es übernimmt die tragfähigen Entscheidungen aus `ARCHITECTURE v0.1` und kanonisiert die Änderungen, die für die Schichten **oberhalb der Canonical Communication Layer** erforderlich geworden sind.

Die wichtigsten Änderungen gegenüber v0.1 sind:

1. Zwischen `Canonical Messages` und semantischer Interpretation wird eine eigene **Interaction Structure Layer** eingeführt.
2. `Message`, `Turn`, `TemporalSession`, `ResponseLink`, `InteractionEpisode` und `SocialEvent` werden strikt voneinander getrennt.
3. Die Behavioral Ontology wird als **mehrstufiges Modell** statt als flache Label-Liste definiert.
4. Behavioral Observations werden gerichtet als `actor → target` und in einer Dyade beziehungsweise Relationship verortet.
5. Pattern Aggregation wird **distributional, opportunity-aware, longitudinal und counterevidence-aware**.
6. `EvidenceScope`, `CoverageAssessment` und Analyseunsicherheit werden getrennte Konzepte.
7. Intelligente Schichten werden ab V0.2 kontinuierlich mit kleinen unabhängigen Goldsets evaluiert.
8. Frühe behaviorale und psychologische Validierung fokussiert zunächst **1:1-Chats**; Gruppenchats bleiben strukturell unterstützt.
9. Relationship-Type-Information darf nicht unsichtbar in die Baseline-Analyse einfließen.
10. Ein unbekanntes oder nicht ausreichend belegtes Ergebnis ist ein gültiger Output.

Dieses Dokument definiert weiterhin **keine vollständige Implementierungsspezifikation** für V0.2. Diese folgt gegebenenfalls als `V0.2_INTERACTION_STRUCTURE_SPEC.md`.

---

# 2. Architekturziel

Das System bleibt ein **local-first, modularer Analyse-Stack mit lückenloser Evidenzkette**.

Die kanonische Richtung lautet ab v0.2:

```text
SOURCE DATA
    ↓
RAW / CANONICAL COMMUNICATION
    ↓
INTERACTION STRUCTURE
    ├── Turn
    ├── TemporalSession
    ├── ResponseLink
    └── InteractionEpisode
    ↓
PRAGMATIC + COMMUNICATIVE ANNOTATION
    ↓
SEMANTIC SOCIAL EVENTS
    ↓
BEHAVIORAL OBSERVATIONS
    ↓
BEHAVIORAL PATTERNS
    ↓
PSYCHOLOGICAL / RELATIONAL INTERPRETATION
    ↓
INTEGRATION WITH SELF-REPORT + QUESTIONNAIRES
    ↓
PERSONAL MODEL
    ↓
EVIDENCE QUERY API / USER EXPERIENCE
```

Quer über alle Derived Layers gelten:

```text
PROVENANCE
VERSIONING
UNCERTAINTY
EVIDENCE SCOPE
VALIDATION
USER CORRECTIONS
```

Eine höhere Schicht darf ihre Annahmen nicht still in eine niedrigere Schicht zurückschreiben.

---

# 3. Leitende Architekturprinzipien

## 3.1 Local-first by default

Private Kommunikation wird im normalen Produktmodus lokal importiert, gespeichert und analysiert.

Kein Kernmodul darf voraussetzen, dass Rohkommunikation an einen Server übertragen wird.

Cloud-Funktionen bleiben optionale, explizit freigeschaltete Adapter.

---

## 3.2 Lossless before intelligent

Die erste technische Pflicht bleibt die möglichst verlustarme Rekonstruktion und Rückverfolgbarkeit der Kommunikation.

Der Parser interpretiert keine Pragmatik, Events, Persönlichkeit oder Beziehungskonstrukte.

`V0.1_WHATSAPP_PARSER_SPEC v0.1` bleibt unverändert.

---

## 3.3 Structure before semantics

Die Architektur trennt technische und strukturelle Gesprächseinheiten von semantischen Interpretationen.

Insbesondere gilt:

```text
Message ≠ Turn
TemporalSession ≠ SocialEvent
InteractionEpisode ≠ SocialEvent
ResponseLink ≠ native reply metadata
```

Semantik darf erst auf einer darunterliegenden rekonstruierten Interaktionsstruktur aufbauen.

---

## 3.4 Evidence before interpretation

Je höher eine Aussage im Modell liegt, desto stärker muss sie auf darunterliegende Evidenz verweisen können.

Eine Trait- oder Relationship-Aussage ohne rekonstruierbaren Evidenzpfad ist architektonisch unzulässig.

---

## 3.5 Provenance everywhere

Jedes abgeleitete Objekt muss mindestens zurückführen auf:

- seine Eingabeobjekte,
- das erzeugende Modul,
- die Producer-/Modellversion,
- die Schema-Version,
- relevante Konfiguration,
- den Erzeugungszeitpunkt,
- den Analysemodus,
- Unsicherheits- beziehungsweise Statusinformationen, sofern anwendbar.

---

## 3.6 Immutable evidence, versioned derivations

Rohdaten und kanonische Kommunikationsobjekte werden nicht durch spätere Interpretation überschrieben.

Derived Records werden versioniert.

Nutzerkorrekturen sind eigene Objekte und verändern nicht rückwirkend die ursprüngliche Evidenz.

---

## 3.7 One-way dependencies and blind channels

Private Communication, Self-Report und Questionnaires bleiben bis zur Integration technisch getrennte Datenkanäle.

Die Kommunikationspipeline darf vor der Integration keine Self-Report- oder Questionnaire-Ergebnisse lesen.

Blindheit ist eine Package-/API-Grenze und keine bloße UI-Konvention.

---

## 3.8 Determinism where possible

Parsing, Normalisierung und konfigurationsgebundene Strukturheuristiken sollen bei gleicher Eingabe, Version und Konfiguration reproduzierbar sein.

Nichtdeterministische Modellkomponenten müssen ihre relevanten Inferenzparameter und Modellversionen protokollieren.

---

## 3.9 Replaceable model components

LLMs, Embedding-Modelle und Klassifikatoren werden über Interfaces eingebunden.

Kein Kern-Datenmodell darf an einen bestimmten Anbieter, Prompt oder Foundation-Model-Typ gebunden sein.

---

## 3.10 Structured uncertainty and abstention

`unknown`, `ambiguous`, `unresolved`, `insufficient evidence` und `unsupported` sind gültige Analysezustände.

Intelligente Schichten dürfen nicht gezwungen werden, immer ein Label oder einen Score zu liefern.

---

## 3.11 Observed within scope

Jede höherstufige Interpretation gilt nur für den beobachteten Datenbereich.

Die Architektur muss unterscheiden zwischen:

- Sicherheit einer Analyse **innerhalb vorhandener Daten** und
- unbekannter Repräsentativität dieser Daten für das gesamte Offline-/Online-Verhalten.

---

## 3.12 Opportunity before tendency

Das Nichtauftreten eines Verhaltens ist nicht automatisch Gegenbeweis oder psychologisches Merkmal.

Wo sinnvoll, müssen Pattern auf relevanten Verhaltensgelegenheiten beruhen.

---

## 3.13 Dyadic description before causal attribution

Frühe Versionen dürfen Unterschiede beschreiben:

```text
with Person A
with Person B
across relationships
```

Sie dürfen daraus nicht automatisch kausale Partner Effects oder ein vollständiges Social Relations Model behaupten.

---

## 3.14 Validation alongside intelligence

Sobald eine Schicht nicht mehr rein deterministisch ist, erhält sie ein unabhängiges Evaluationsset.

Vollständige psychometrische Validierung bleibt später; Engineering Validation beginnt ab V0.2.

---

# 4. Systemkontext v0.2

```text
                                       ┌──────────────────────┐
                                       │ Standardized         │
                                       │ Questionnaires       │
                                       └──────────┬───────────┘
                                                  │
                                                  ▼
┌──────────────┐                         ┌──────────────────────┐
│ WhatsApp TXT │                         │ Questionnaire Store  │
└──────┬───────┘                         └──────────┬───────────┘
       │                                          │
       ▼                                          │
┌────────────────────┐                            │
│ Import / Parser    │                            │
└────────┬───────────┘                            │
         ▼                                        │
┌────────────────────┐                  ┌──────────▼───────────┐
│ Canonical Comm.    │                  │ Self-Report Store    │
│ Records            │                  └──────────┬───────────┘
└────────┬───────────┘                             │
         ▼                                         │
┌────────────────────┐                             │
│ Interaction        │                             │
│ Structure          │                             │
└────────┬───────────┘                             │
         ▼                                         │
┌────────────────────┐                             │
│ Pragmatic +        │                             │
│ Communicative      │                             │
│ Annotation         │                             │
└────────┬───────────┘                             │
         ▼                                         │
┌────────────────────┐                             │
│ Semantic           │                             │
│ Social Events      │                             │
└────────┬───────────┘                             │
         ▼                                         │
┌────────────────────┐                             │
│ Behavioral         │                             │
│ Observations       │                             │
└────────┬───────────┘                             │
         ▼                                         │
┌────────────────────┐                             │
│ Pattern Engine     │                             │
└────────┬───────────┘                             │
         ├────────────────┐                        │
         ▼                ▼                        │
┌────────────────┐ ┌──────────────────┐            │
│ Trait Model    │ │ Relational Model │            │
└───────┬────────┘ └────────┬─────────┘            │
        └──────────┬────────┘                      │
                   ▼                               ▼
             ┌──────────────────────────────────────┐
             │ Integration Engine                   │
             └──────────────────┬───────────────────┘
                                ▼
             ┌──────────────────────────────────────┐
             │ Personal Model                       │
             └──────────────────┬───────────────────┘
                                ▼
             ┌──────────────────────────────────────┐
             │ Evidence Query API                   │
             └──────────────────┬───────────────────┘
                                ▼
             ┌──────────────────────────────────────┐
             │ UI / Ask My Data                     │
             └──────────────────────────────────────┘
```

---

# 5. Architekturform

Das Projekt bleibt ein **modularer Monolith in einem Monorepository**.

Das bedeutet weiterhin:

- ein Repository,
- Packages mit klaren Verantwortlichkeiten,
- gemeinsame Schemas und Tests,
- keine Microservices in V0.x,
- keine verteilte Infrastruktur als Voraussetzung,
- lokale In-Process-Kommunikation zwischen Modulen,
- spätere Prozessgrenzen nur bei realer technischer Notwendigkeit.

Research-Ergebnisse dürfen Modulgrenzen verbessern, aber nicht automatisch neue Services erzeugen.

---

# 6. Primäre Systemschichten

## 6.1 Source / Import Layer — V0.1

Verantwortung:

- lokale Quelldateien entgegennehmen,
- Source-Metadaten erfassen,
- Dateiformat erkennen,
- Daten an den passenden Importadapter weitergeben.

V0.1 enthält ausschließlich den WhatsApp-TXT-Adapter.

Keine psychologische oder pragmatische Interpretation.

---

## 6.2 Canonical Communication Layer — V0.1

Verantwortung:

- Messenger-spezifische Daten in messenger-unabhängige Kommunikationsobjekte überführen,
- Messages und SystemEvents rekonstruieren,
- Teilnehmerlabels und Zeitinformationen erhalten,
- Source-Spans und RawRecords verknüpfen,
- ParseIssues ausgeben.

Diese Schicht bleibt der unveränderte Output des Parsers V0.1.

---

## 6.3 Interaction Structure Layer — V0.2

Diese Schicht ist neu.

Sie rekonstruiert **Gesprächsstruktur ohne psychologische Eventlabels**.

Sie erzeugt:

- `Turn`,
- `TemporalSession`,
- `ResponseLink`,
- `InteractionEpisode`.

Sie darf keine Labels wie folgende erzeugen:

- conflict,
- support,
- repair,
- rejection,
- reassurance seeking,
- attachment,
- personality.

Die Schicht darf heuristisch oder modellgestützt arbeiten, muss Unsicherheit und Versionierung erhalten.

---

## 6.4 Pragmatic + Communicative Annotation Layer — V0.3

Verantwortung:

- kommunikative Funktionen annotieren,
- mehrere Acts pro Turn beziehungsweise Textspan erlauben,
- non-literal interpretation candidates repräsentieren,
- Ambiguität explizit erhalten,
- lokale Reaktionsfunktionen und mögliche Adressaten ableiten,
- Modellunterstützung von kalibrierter Wahrscheinlichkeit unterscheiden.

Diese Schicht produziert noch keine Big-Five- oder Relationship-Scores.

---

## 6.5 Semantic Social Event Layer — V0.4-Grenze

Semantic Social Events sind **höher als InteractionEpisodes**.

Sie können mehrere Turns, Acts und pragmatische Annotationen zusammenfassen.

Erste mögliche Event Families:

- coordination / planning,
- support episode,
- conflict / disagreement episode,
- repair / reconciliation,
- self-disclosure episode,
- boundary / negotiation,
- affiliation / play,
- request-response sequence.

Die konkrete Ontologie wird erst in einer nachgelagerten Spezifikation eingefroren.

---

## 6.6 Behavioral Observation Layer — V0.4

Verantwortung:

- beobachtbares Verhalten innerhalb semantisch verstandener Situationen beschreiben,
- Actor, Target und Relationship/Dyad referenzieren,
- konkrete Evidenz angeben,
- Unsicherheit und Scope verknüpfen,
- keine stabilen Persönlichkeitseigenschaften aus Einzelereignissen behaupten.

Beispiele:

```text
actor initiated repair
actor directly rejected request
actor provided emotional support
actor disclosed personal concern
actor softened disagreement
actor did not respond within observed session
```

---

## 6.7 Opportunity Layer — V0.4 / V0.5

Viele Verhaltensmuster benötigen einen Kontext, in dem das Verhalten überhaupt hätte auftreten können.

Dafür wird konzeptionell ein `BehaviorOpportunity` beziehungsweise `OpportunityContext` vorgesehen.

Beispiele:

- response opportunity,
- repair opportunity,
- boundary-setting opportunity,
- direct-confrontation opportunity,
- support opportunity,
- reassurance opportunity,
- disclosure opportunity.

Wenn eine Opportunity nicht zuverlässig bestimmbar ist, bleibt sie `uncertain` beziehungsweise `unknown`.

---

## 6.8 Pattern Layer — V0.5

Patterns entstehen durch Aggregation über viele Beobachtungen und Gelegenheiten.

Die Pattern Engine berücksichtigt mindestens:

- Frequency,
- Opportunity denominator,
- central tendency,
- variance,
- context spread,
- person / dyad spread,
- relationship-type spread,
- temporal stability,
- change,
- counterevidence,
- alternative hypotheses,
- evidence sufficiency.

Pattern-Level-Tendenzen umfassen beispielsweise:

- Responsivität,
- Reziprozität,
- Conversation-initiation tendency,
- Repair-initiation tendency,
- Conflict avoidance,
- Reassurance seeking,
- Self-disclosure tendency,
- Directness tendency,
- Boundary-setting tendency,
- Withdrawal tendency.

Diese Begriffe sind ausdrücklich **keine primitiven Einzel-Message-Labels**.

---

## 6.9 Psychological / Relational Modeling Layer — V0.9 / V1.x

Erst diese Schicht ordnet robuste Patterns vorsichtig psychometrischen oder relationalen Konstrukten zu.

Grundrichtung:

```text
Behavioral Patterns
        ↓
possible facet-level evidence
        ↓
Trait / Relational Estimates
```

Die Facet-Brücke bleibt ein Research-Ziel und ist noch kein Versprechen, jede Facette aus Chatdaten messen zu können.

Die Schicht darf `unsupported` oder `insufficient evidence` liefern.

---

## 6.10 Integration Layer

Erst hier werden zusammengeführt:

1. observed communication behavior,
2. Self-Report,
3. standardized questionnaires.

Mögliche Integrationsergebnisse:

- agreement,
- partial agreement,
- discrepancy,
- context-specific agreement,
- missing evidence,
- insufficient observability.

Self-Report darf die frühere blinde Kommunikationsanalyse nicht rückwirkend umschreiben.

---

## 6.11 Personal Model / Query Layer

Das Personal Model organisiert:

- focal-general patterns,
- relationship-type patterns,
- dyad-specific deviations,
- longitudinal states,
- psychometric estimates,
- relational estimates,
- Evidenzpfade,
- Scope und Coverage.

`Ask My Data` greift über eine kontrollierte Query-Schicht auf diese Daten zu.

Es ist ein Interface über dem Modell und kein freier Rohtext-Orakelzugriff.

---

# 7. Interaction Structure Data Model

## 7.1 `Message`

Bleibt die technische Sendeeinheit aus Parser V0.1.

Messages sind Roh-Evidenz für nachgelagerte Struktur.

---

## 7.2 `Turn`

Ein `Turn` ist ein Derived Record aus einer oder mehreren Messages desselben Participants.

Konzeptionell:

```ts
interface Turn {
  id: string;
  conversationId: string;
  participantId: string;
  messageIds: string[];
  sequenceRange: {
    from: number;
    to: number;
  };
  timeRange: TimeRange;
  boundaryStatus: 'resolved' | 'ambiguous';
  producer: ProducerRef;
  uncertainty?: InteractionUncertainty;
}
```

Wichtige Regeln:

- Same-speaker Messages werden nicht automatisch immer zusammengelegt.
- Zeitabstände und Sprecherwechsel können Turn-Grenzen beeinflussen.
- Turn-Grenzen bleiben korrigierbar und versioniert.
- Messages werden niemals durch Turns ersetzt oder gelöscht.

---

## 7.3 `TemporalSession`

Eine `TemporalSession` ist eine konfigurationsabhängige technische Partition nach Gesprächspausen.

Sie ist kein psychologisches oder semantisches Ereignis.

Konzeptionell:

```ts
interface TemporalSession {
  id: string;
  conversationId: string;
  turnIds: string[];
  gapThresholdMinutes: number;
  configVersion: string;
  timeRange: TimeRange;
  producer: ProducerRef;
}
```

Sessionization muss bei gleicher Konfiguration deterministisch sein.

Der konkrete Gap Threshold wird in der V0.2-Spezifikation evaluiert und nicht hier als psychologische Wahrheit festgelegt.

---

## 7.4 `ResponseLink`

Ein `ResponseLink` repräsentiert einen inferierten strukturellen Bezug zwischen Turns.

Er ist:

- gerichtet,
- many-to-many-fähig,
- unsicherheitsfähig,
- versioniert.

Konzeptionell:

```ts
interface ResponseLink {
  id: string;
  fromTurnId: string;
  toTurnId: string;
  relation:
    | 'responds_to'
    | 'continues'
    | 'clarifies'
    | 'unknown';
  status:
    | 'inferred'
    | 'human_confirmed'
    | 'human_rejected';
  modelSupport?: number;
  calibrationStatus:
    | 'not_applicable'
    | 'uncalibrated'
    | 'calibrated';
  producer: ProducerRef;
  evidenceRefs: string[];
}
```

Wichtig:

```text
Turn 14 → Turn 13
Turn 14 → Turn 9
```

muss zulässig sein.

Es gibt keine Single-parent-Annahme.

---

## 7.5 `InteractionEpisode`

Ein `InteractionEpisode` ist ein strukturell zusammenhängender lokaler Gesprächsabschnitt ohne semantisches Eventlabel.

Konzeptionell:

```ts
interface InteractionEpisode {
  id: string;
  conversationId: string;
  turnIds: string[];
  responseLinkIds: string[];
  sessionIds: string[];
  timeRange: TimeRange;
  boundaryStatus:
    | 'resolved'
    | 'ambiguous'
    | 'open';
  producer: ProducerRef;
  evidenceRefs: string[];
}
```

Ein Episode-Objekt darf nicht implizit behaupten, es handle sich um Konflikt, Support oder Repair.

---

# 8. Behavioral Ontology Architecture

Die Ontologie wird in Ebenen organisiert.

## Level 0 — Structural Interaction

```text
Message
Turn
TemporalSession
ResponseLink
InteractionEpisode
```

Keine Psychologie.

---

## Level 1 — Communicative Acts

Kompakte, ISO-inspirierte funktionale Grundschicht.

Möglicher Startkatalog:

```text
inform
question
answer
request
suggest
offer
commit
accept
reject
agree
disagree
acknowledge
clarify
correct_or_reformulate
apologize
thank
greet
```

Die finale Liste wird in V0.3 spezifiziert.

Multi-label ist zulässig.

Eine Message beziehungsweise ein Turn kann mehrere kommunikative Funktionen enthalten.

---

## Level 2 — Pragmatic / Interpersonal Modifiers

Beschreiben, **wie** kommuniziert wird.

Beispiele:

```text
direct ↔ indirect
mitigated ↔ intensified
literal ↔ non-literal
serious ↔ playful
certain ↔ tentative
```

Agency / Communion können später als zusätzliche Interpersonal Axes evaluiert werden, ersetzen aber nicht die konkrete Behavioral Ontology.

---

## Level 3 — Semantic Social Events

Mehrturnige semantische Situationen.

Beispiele:

```text
coordination_or_planning
support_episode
conflict_or_disagreement_episode
repair_or_reconciliation
self_disclosure_episode
boundary_or_negotiation
affiliation_or_play
request_response_sequence
```

Events dürfen:

- mehrere Labels besitzen,
- Unterevents enthalten,
- mehrdeutig bleiben,
- auf mehrere InteractionEpisodes zurückgreifen.

---

## Level 4 — Behavior Observations

Evidenzgebundene Aussagen über Verhalten in einer Situation.

Jede Observation braucht mindestens:

```text
actor
target(s)
event / episode context
time
evidence
uncertainty
scope
```

---

## Level 5 — Behavior Patterns

Aggregierte Tendenzen über viele Observations und Opportunities.

Hier gehören die stabileren oder wiederkehrenden Konstrukte hin.

---

# 9. Span-addressable Annotation

Die Architektur muss erlauben, dass eine Annotation nicht immer einen ganzen Turn betrifft.

Konzeptionell:

```ts
interface TextSpanRef {
  messageId: string;
  charStart: number;
  charEnd: number;
}
```

Ein späteres `CommunicativeActAnnotation` kann damit:

- den ganzen Turn,
- eine Message,
- oder einen Teil einer Message

referenzieren.

V0.2 benötigt dafür noch kein komplexes Functional-Segment-Objekt.

---

# 10. Actor / Target / Relationship Model

Behavioral Observations werden gerichtet gespeichert.

Konzeptionell:

```ts
interface BehavioralContext {
  relationshipId: string | null;
  actorId: string;
  targetIds: string[];
  interactionEpisodeId: string;
  socialEventId?: string;
  timeRange: TimeRange;
}
```

Für Gruppen muss `targetIds` auch darstellen können:

- einzelne Person,
- mehrere Personen,
- gesamte Gruppe,
- unbekannt / unresolved.

---

# 11. Dyadic aggregation levels

Für einen einzelnen Nutzer werden zunächst drei deskriptive Ebenen vorgesehen.

## 11.1 Focal-general

Was zeigt sich über mehrere ausreichend beobachtete Beziehungen hinweg?

```text
USER across A, B, C, D
```

---

## 11.2 Relationship-type

Was zeigt sich über mehrere Beziehungen desselben Typs?

Beispiele:

- friendships,
- romantic,
- family,
- professional.

Nur sinnvoll, wenn genügend Beziehungen und Evidenz vorliegen.

---

## 11.3 Dyad-specific deviation

Wie unterscheidet sich das Verhalten in einer konkreten Dyade vom focal-general Muster?

```text
USER ↔ A
vs
USER general
```

Diese Ebene ist deskriptiv.

Sie ist kein kausal identifizierter Partner Effect.

---

# 12. Methodische Grenze: kein vorzeitiges Social Relations Model

Die Architektur darf Actor/Target/Dyad-Strukturen speichern, ohne zu behaupten, dass klassische SRM-Varianzkomponenten identifiziert sind.

Ein typischer Single-user-Datensatz besitzt eher:

```text
USER ↔ A
USER ↔ B
USER ↔ C
USER ↔ D
```

als ein vollständiges Round-Robin-Design.

Daher sind Formulierungen wie:

```text
Partner Effect
Actor Effect
Relationship Effect
```

nur dann zulässig, wenn das konkrete Forschungsdesign ihre statistische Identifikation tatsächlich erlaubt.

Produktiv bevorzugen wir zunächst:

- focal-general,
- relationship-type,
- dyad-specific.

---

# 13. Relationship Type und Analyseblindheit

Relationship Type kann nützlicher Kontext sein, kann aber frühe Interpretation ankern.

Deshalb gilt:

## Structural Layer

Relationship Type wird nicht benötigt für:

- Parsing,
- Turn grouping,
- Sessionization,
- grundlegende ResponseLink-Inferenz.

## Baseline Communication Analysis

Die erste Pragmatik-/Behavior-Schicht soll standardmäßig ohne wertende User-Relationship-Labels arbeiten, soweit dies technisch sinnvoll ist.

## Context-aware Pass

Später darf ein explizit versionierter kontextsensitiver Pass Relationship Type verwenden.

Dann muss gespeichert werden:

```text
relationshipType source
usedDuringInference = true
producer/model version
```

## Integration / Aggregation

Relationship Type darf selbstverständlich für:

- Vergleiche,
- Aggregation,
- UI,
- Personal Model

verwendet werden.

---

# 14. Opportunity-aware Behavior

Viele Patterns benötigen einen relevanten Nenner.

Konzeptionell:

```ts
interface BehaviorOpportunity {
  id: string;
  socialEventId: string;
  opportunityType:
    | 'response'
    | 'repair'
    | 'boundary_setting'
    | 'direct_confrontation'
    | 'support'
    | 'reassurance'
    | 'disclosure'
    | 'other';
  status:
    | 'present'
    | 'absent'
    | 'uncertain';
  evidenceRefs: string[];
  producer: ProducerRef;
}
```

Die konkrete Taxonomie ist V0.4-Spezifikationsarbeit.

---

# 15. Negative Evidence

Die Architektur unterscheidet:

## Evidence of absence

Eine relevante Gelegenheit war beobachtbar und ein Verhalten trat erkennbar nicht auf oder wurde vermieden.

## Absence of evidence

Es gibt schlicht keine beobachtete Situation, in der das Verhalten hätte auftreten müssen.

Pattern-Logik darf diese Fälle nicht gleich behandeln.

---

# 16. Pattern Data Model

Ein `BehaviorPattern` soll langfristig nicht nur einen Score speichern.

Konzeptionell:

```ts
interface BehaviorPattern {
  id: string;
  behaviorType: string;
  subjectId: string;
  scopeRef: string;

  supportingObservationIds: string[];
  counterevidenceObservationIds: string[];
  opportunityIds: string[];

  distribution: {
    count: number;
    opportunityCount?: number;
    rate?: number;
    centralTendency?: number;
    variance?: number;
    quantiles?: number[];
  };

  contextVariation: PatternContextVariation[];
  temporalProfile?: PatternTemporalProfile;
  alternativeHypotheses?: string[];

  uncertainty: PatternUncertainty;
  producer: ProducerRef;
}
```

Dies ist ein Architekturcontract, keine finale Implementierungsspezifikation.

---

# 17. Response-time architecture

Zeitliche Interaktionsfeatures werden nicht als einfache psychologische Labels behandelt.

Geeignete spätere deskriptive Features können sein:

- median latency,
- latency quantiles,
- within-session latency,
- A→B vs. B→A distributions,
- response probability within windows,
- response-time balance,
- change over time,
- missing-response handling.

`average response time` allein ist kein ausreichendes Beziehungssignal.

Interpretationen wie Interesse, Nähe oder Ablehnung gehören nicht in die strukturelle oder rohe Behavioral Feature Layer.

---

# 18. EvidenceScope

`EvidenceScope` beschreibt **welche Daten tatsächlich beobachtet wurden**.

Konzeptionell:

```ts
interface EvidenceScope {
  id: string;
  channels: string[];
  sourceFileIds: string[];
  participantIds: string[];
  observedPeriod: {
    from: string | null;
    to: string | null;
  };
  mediaIncluded: boolean;
  callsObserved: boolean;
  offlineInteractionsObserved: boolean;
  knownMissingChannels?: string[];
}
```

Für V0.1-WhatsApp-TXT gilt typischerweise:

```text
channels = ['whatsapp']
mediaIncluded = false
callsObserved = false
offlineInteractionsObserved = false
```

EvidenceScope ist keine Modellkonfidenz.

---

# 19. CoverageAssessment

`CoverageAssessment` beschreibt, was wir über die Repräsentativität des beobachteten Ausschnitts wissen.

Konzeptionell:

```ts
interface CoverageAssessment {
  id: string;
  evidenceScopeId: string;
  status:
    | 'unknown'
    | 'known_partial'
    | 'bounded';
  knownLimitations: CoverageLimitation[];
  contextualizedBySelfReport: boolean;
  selfReportEvidenceIds?: string[];
}
```

Wichtige Architekturregel:

> Wenn der Nenner der nicht beobachteten Offline-/Cross-Platform-Kommunikation unbekannt ist, erzeugen wir keine fiktive numerische Coverage.

Self-Report kann Coverage später kontextualisieren, aber nicht die blinde Kommunikationsanalyse verändern.

---

# 20. Uncertainty Architecture

Es gibt keinen universellen `confidence = 0.82`-Wert für alle Schichten.

Die Architektur verwendet layer-spezifische Unsicherheit.

## 20.1 Parser

- date ambiguity,
- encoding issues,
- record boundary limitations.

## 20.2 Interaction Structure

- turn-boundary ambiguity,
- session-threshold dependence,
- response-link ambiguity,
- episode-boundary ambiguity.

## 20.3 Pragmatics

- literal vs. non-literal,
- serious vs. playful,
- addressee ambiguity,
- communicative act ambiguity.

## 20.4 Behavioral Observation

- event classification uncertainty,
- actor/target uncertainty,
- observation ambiguity.

## 20.5 Pattern

- evidence amount,
- opportunity amount,
- context diversity,
- counterevidence,
- temporal stability.

## 20.6 Psychometrics

- construct mapping uncertainty,
- criterion validity,
- calibration,
- generalization.

---

# 21. Model support vs. probability

Numerische Modellwerte dürfen intern gespeichert werden.

Sie dürfen nicht automatisch als empirisch kalibrierte Wahrscheinlichkeit interpretiert werden.

Konzeptionell:

```ts
interface ModelSupportRef {
  rawSupport?: number;
  calibrationStatus:
    | 'not_applicable'
    | 'uncalibrated'
    | 'calibrated';
  calibrationRef?: string;
}
```

UI darf nur dann Formulierungen wie „67 % Wahrscheinlichkeit“ verwenden, wenn genau dieser Task, dieses Modell und dieses Setup empirisch kalibriert wurden.

---

# 22. Evidence Graph v0.2

Der Evidence Graph bleibt zunächst ein **logisches Datenmodell**, keine Graphdatenbankentscheidung.

Er verbindet jetzt zusätzlich die neue Interaktionsstruktur.

Beispielpfad:

```text
TraitEstimate
  ↓
BehaviorPattern
  ↓
BehaviorObservation
  ↓
SocialEvent
  ↓
Pragmatic / Communicative Annotation
  ↓
InteractionEpisode
  ↓
Turn
  ↓
Message
  ↓
RawRecord
  ↓
SourceSpan
  ↓
SourceFile
```

Zusätzlich existieren strukturelle Relationen wie:

```text
Turn ──responds_to──> Turn
Turn ──member_of────> TemporalSession
Turn ──member_of────> InteractionEpisode
```

Diese Relationen müssen von Derivations-/Evidenzkanten unterscheidbar bleiben.

---

# 23. EvidenceEdge semantics

Ein generisches Edge-Modell muss Relationstypen explizit machen.

Konzeptionell:

```ts
interface EvidenceEdge {
  id: string;
  fromId: string;
  fromType: string;
  relation:
    | 'derived_from'
    | 'supported_by'
    | 'counterevidence_from'
    | 'member_of'
    | 'responds_to'
    | 'targets'
    | 'contextualized_by'
    | 'corrects'
    | 'supersedes';
  toId: string;
  toType: string;
  metadata?: Record<string, unknown>;
  producer?: ProducerRef;
}
```

Spezialisierte Domainobjekte wie `ResponseLink` dürfen zusätzlich eigene Tabellen/Records besitzen.

---

# 24. Derived-record lifecycle and recomputation

Derived Records werden nicht in-place als neue Wahrheit überschrieben.

Ändert sich eine niedrigere Ebene, werden abhängige Resultate invalidiert oder neu erzeugt.

Beispiel:

```text
User corrects Turn boundary
        ↓
old ResponseLinks become stale
        ↓
InteractionEpisodes affected
        ↓
Pragmatic annotations affected
        ↓
Social Events affected
        ↓
Behavior Observations affected
        ↓
Patterns affected
```

Dafür braucht die Architektur langfristig:

- dependency tracking,
- derivation versioning,
- stale / active status,
- recomputation queues oder synchronen lokalen Recompute.

Die genaue Recompute-Engine wird nicht in V0.2 implementiert, aber Derived Records müssen ihre Abhängigkeiten ausdrücken können.

---

# 25. User Corrections

Das Grundmodell aus v0.1 bleibt.

```text
Original evidence
      ↓
Automatic derivation
      ↓
UserCorrection
      ↓
Effective interpretation
      ↓
Recompute dependent layers
```

Korrekturen dürfen beispielsweise betreffen:

- Turn boundary,
- ResponseLink,
- Pragmatic Annotation,
- Communicative Act,
- Social Event,
- Behavior Observation.

Sie dürfen nicht direkt einen Big-Five-Score manipulieren.

---

# 26. Validation Mode vs. Consumer Correction Mode

Diese Modi werden technisch getrennt gedacht.

## Validation Mode

1. Mensch sieht Input ohne Modellprediction.
2. Mensch annotiert.
3. Annotation wird gespeichert.
4. Erst danach wird mit Model Output verglichen.
5. Optional zweite unabhängige Annotation.
6. Adjudication ist ein eigener Record.

## Consumer Correction Mode

Darf später bequemere modellgestützte UX verwenden.

Daten aus Consumer Correction sind nicht automatisch wissenschaftlicher Goldstandard.

---

# 27. Human Annotation Model

Subjektive oder mehrdeutige Tasks dürfen mehrere plausible Labels behalten.

Konzeptionell:

```ts
interface HumanAnnotationSet<T> {
  id: string;
  taskType: string;
  targetId: string;
  annotations: HumanAnnotation<T>[];
  agreementStatus:
    | 'agreement'
    | 'partial_agreement'
    | 'disagreement';
  adjudicatedValue?: T;
}
```

Keine Architekturregel erzwingt `one example = exactly one truth`.

---

# 28. Continuous Validation

Ab V0.2 erhält jede intelligente Schicht ein kleines unabhängiges Evaluationsset.

## V0.2

- Turn boundaries,
- Session boundaries,
- ResponseLink candidates,
- InteractionEpisode boundaries.

## V0.3

- Communicative Acts,
- pragmatic ambiguity,
- non-literal interpretations,
- addressee / target.

## V0.4

- Semantic Social Events,
- Behavior Observations,
- Opportunity Contexts.

## V0.5

- Pattern aggregation,
- counterevidence,
- context stratification,
- longitudinal consistency.

Phase 3 bleibt für wissenschaftliche Gesamtvalidierung, psychometrische Calibration und externe Claims bestehen.

---

# 29. Goldset storage rules

Es werden drei Arten von Evaluationsdaten unterschieden.

## A. Synthetic structural fixtures

- committed,
- keine privaten Daten,
- für Regression und Grenzfälle.

## B. Local private developer validation

- ausschließlich lokal,
- niemals Git,
- kein öffentlicher Research Claim,
- dient Realismuscheck.

## C. Consented research annotations

- nur nach explizitem Opt-in,
- getrennte Research Zone,
- minimaler Datenumfang pro Studie.

---

# 30. 1:1-first validation boundary

Der Parser und die strukturelle Datenarchitektur dürfen Gruppenchats verarbeiten.

Frühe behaviorale und psychologische Evaluation fokussiert jedoch 1:1-Chats.

## Gruppenchats früh erlaubt

- importieren,
- Messages erhalten,
- Turns bilden,
- Sessions bilden,
- mehrere mögliche Targets darstellen,
- unresolved Response Links speichern.

## Früh nicht als gleichwertig validiert

- Personality Insights aus Gruppen,
- Relationship Insights aus Gruppen,
- Partner-Effect Claims,
- vollständiges Thread Disentanglement.

Diese Scope-Grenze reduziert Komplexität, ohne das Datenmodell später zu blockieren.

---

# 31. Time Model

Die Zeitregeln aus v0.1 bleiben bestehen.

Abgeleitete Schichten ergänzen:

- Turn time ranges,
- Session time ranges,
- Episode time ranges,
- Event time ranges,
- Pattern observation windows,
- Model evaluation time.

Prospektive und retrospektive Pragmatik bleiben als Forschungsoption erhalten.

Die Architektur muss spätere Analysemodi unterscheiden können, beispielsweise über:

```ts
interface AnalysisContext {
  mode:
    | 'standard'
    | 'prospective'
    | 'retrospective'
    | 'context_aware';
  knowledgeCutoff?: string;
  allowedContextSources: string[];
}
```

Die V0.3-Spezifikation entscheidet, ob und wann beide Zeitmodi tatsächlich implementiert werden.

---

# 32. Storage Architecture

## 32.1 Primary local store

SQLite bleibt die Zielpersistenz für V0.x.

Gründe bleiben:

- offlinefähig,
- transaktional,
- portabel,
- für relationale Daten und explizite Edges ausreichend,
- geringe Infrastrukturkosten.

---

## 32.2 Keine Graphdatenbank vor Bedarf

Graphartige Queries rechtfertigen noch keine separate Graph-Infrastruktur.

SQLite + stabile IDs + explizite Relations-/Evidence-Records bleiben Standard.

Eine Graph-Engine wird nur bei realem Query- oder Performancebedarf neu bewertet.

---

## 32.3 Storage Ports

Domainlogik greift weiterhin über Interfaces auf Persistenz zu.

Konzeptionell:

```text
ImportRepository
ConversationRepository
MessageRepository
InteractionRepository
AnnotationRepository
BehaviorRepository
PatternRepository
EvidenceRepository
CorrectionRepository
EvaluationRepository
```

Tests dürfen In-Memory-Adapter verwenden.

---

## 32.4 Encryption

Produktive private Kommunikationsdaten müssen lokal verschlüsselt gespeichert werden.

Key Management bleibt eine spätere Produktionsentscheidung und ist nicht Voraussetzung für Parser V0.1 oder die frühe V0.2-Engine.

Reale private Chats dürfen niemals in Git gelangen.

---

# 33. Package Architecture v0.2

Empfohlene Monorepo-Struktur:

```text
/
├── docs/
│   ├── PROJECT_CHARTER_v0.1.md
│   ├── ARCHITECTURE_v0.2.md
│   ├── RESEARCH_AUDIT_v0.1.md
│   ├── FOUNDATION_AUDIT_v0.1.md
│   ├── PRIVACY_v0.1.md                 # später
│   ├── RESEARCH_v0.1.md                # später
│   ├── DECISIONS.md
│   └── specs/
│       ├── V0.1_WHATSAPP_PARSER_SPEC.md
│       └── V0.2_INTERACTION_STRUCTURE_SPEC.md   # nächster möglicher Spec
│
├── apps/
│   ├── prototype/
│   └── mobile/                         # später
│
├── packages/
│   ├── core-schema/
│   ├── whatsapp-parser/
│   ├── interaction-structure/          # ab V0.2
│   ├── local-store/
│   ├── evidence-graph/
│   ├── pragmatic-engine/               # später
│   ├── behavioral-model/               # später; kann Semantic Events enthalten
│   ├── pattern-engine/                  # später
│   ├── psychometrics/                   # später
│   └── personal-model/                  # später
│
├── tests/
│   └── synthetic-fixtures/
│
├── eval/
│   ├── schemas/
│   └── synthetic/                       # keine privaten Goldsets
│
├── local-data/                          # vollständig gitignored
└── README.md
```

Wichtig:

- Beim ersten Repository-Commit müssen zukünftige Packages nicht leer angelegt werden.
- `interaction-structure` wird erst benötigt, wenn V0.2 implementiert wird.
- Ein separates `semantic-event-engine`-Package ist aktuell nicht erforderlich; die Package-Grenze wird vor V0.4 erneut geprüft.

---

# 34. Package Dependency Rules

Erlaubte Abhängigkeitsrichtung konzeptionell:

```text
core-schema
   ↑
whatsapp-parser
   ↑
interaction-structure
   ↑
pragmatic-engine
   ↑
behavioral-model
   ↑
pattern-engine
   ↑
psychometrics / relational-model
   ↑
personal-model / integration
   ↑
apps
```

Querschnittspakete wie `local-store` und `evidence-graph` implementieren Ports beziehungsweise Relationsspeicherung, dürfen aber keine fachlich höhere Interpretation in niedrigere Module drücken.

Verbote:

- `whatsapp-parser` kennt keine Turns oder Events.
- `interaction-structure` kennt keine Self-Reports, Questionnaires oder Trait-Scores.
- `pragmatic-engine` kennt keine integrierten Trait-Ergebnisse.
- `behavioral-model` darf nicht von Self-Report abhängen.
- `pattern-engine` aggregiert Communication-derived Data unabhängig vom Questionnaire-Kanal.
- `integration` ist die erste Ebene, die alle drei Datenkanäle zusammenführen darf.
- zyklische Package-Abhängigkeiten sind unzulässig.

---

# 35. Technology Base

Die Technologiebasis aus v0.1 bleibt:

- TypeScript für V0.x,
- Strict Mode,
- Node-basierte lokale Entwicklung/Testumgebung,
- Workspace-Paketmanager,
- Runtime-Schema-Validierung an Package-Grenzen,
- Unit-/Fixture-/Evaluation-Tests,
- SQLite als lokale Zielpersistenz,
- keine ML-/LLM-Pflicht für Parser V0.1.

Python darf später für Forschungs- und Modellierungsworkflows ergänzt werden, ohne das kanonische Datenmodell zu ersetzen.

Konkrete Library- und Versionsentscheidungen gehören in `DECISIONS.md` beziehungsweise ADRs.

---

# 36. LLM / ML Boundary

LLMs sind keine Architekturzentren.

Prinzip:

```text
Domain Engine
    ↓
Model Interface
    ↓
Local Model Adapter
Platform Model Adapter
Optional Cloud Adapter
Test Stub
```

Ein Modul kann auch ohne generatives LLM implementiert werden.

Für einzelne Tasks können kleinere Klassifikatoren, Embeddings oder deterministische Heuristiken sinnvoller sein.

Cloud darf nie stiller Fallback für private Rohkommunikation sein.

---

# 37. Query Architecture

Die Evidence Query API bleibt das kontrollierte Interface für UI und `Ask My Data`.

Sie soll später strukturierte Queries unterstützen wie:

- Welche Evidenz stützt Pattern X?
- Welche Gegenbeispiele existieren?
- Welche Opportunities lagen zugrunde?
- Wie unterscheidet sich Verhalten zwischen A und B?
- Was ist focal-general und was dyad-specific?
- Wie hat sich Pattern X über Zeit verändert?
- Welche Aussagen sind wegen geringer Evidenz unsicher?
- Welche Aussagen sind innerhalb WhatsApp robust, aber offline nicht generalisierbar?
- Welche User Corrections beeinflussen dieses Resultat?

Natürliche Sprache ist eine Darstellung über strukturierten Query-Ergebnissen.

---

# 38. User-facing explanation contract

Insights müssen inhaltlich zwischen Beobachtung und Generalisierung unterscheiden.

Bevorzugte Form:

> In den beobachteten WhatsApp-Episoden, die als Kritik/Disagreement klassifiziert wurden, folgte bei dir häufiger Rückzug beziehungsweise Gesprächsunterbrechung als direkte Antwort.

Dazu getrennt:

```text
Evidence within observed data: strong
Evidence scope: WhatsApp, 2021–2026
Offline relationship coverage: unknown
```

Nicht:

> Du reagierst generell auf Kritik mit Rückzug.

Diese Semantik ist Teil des Daten- und Query-Contracts, nicht nur ein Disclaimer.

---

# 39. Third-party analysis boundary

Private Chats enthalten zwangsläufig Verhalten anderer Personen.

Produktiv wird primär analysiert:

> Wie verhält sich der Nutzer mit Person X und wie funktioniert die beobachtete Dyade?

Zulässig sind deskriptive Partnerbeobachtungen wie:

- beobachtete Antwortlatenzen,
- beobachtete Gesprächsinitiierung,
- beobachtete Reaktionen in konkreten Events.

Nicht Default:

- Trait-Profilierung anderer Personen,
- Attachment-Diagnosen anderer Personen,
- klinische oder pathologisierende Labels.

Diese Grenze ist Produkt-, Datenschutz- und Validitätsentscheidung zugleich.

---

# 40. Privacy Boundaries

Die Zonierung aus v0.1 bleibt.

## Local Private Zone

- Raw Chats,
- Source Files,
- Participants,
- Interaction Structure,
- Pragmatic Annotations,
- Behavioral Models,
- User Corrections,
- Personal Model.

## Optional Research Export Zone

Nur nach getrenntem Opt-in und minimal nach Studienzweck:

- technische Telemetrie,
- Feature-Vektoren,
- Fragebogenergebnisse,
- ausgewählte Annotationen,
- explizit ausgewählte Gesprächsausschnitte.

Kein automatischer Datenfluss zwischen den Zonen.

---

# 41. Observability-safe telemetry

Standardlogs und technische Telemetrie sollen bevorzugt enthalten:

- Import-/Run-IDs,
- Modul-/Modellversion,
- Record-/Turn-/Event-Anzahlen,
- Issue Codes,
- Laufzeiten,
- Abstention-/Ambiguity-Raten,
- technische Fehlerzustände.

Standardmäßig nicht enthalten:

- vollständige Nachrichtentexte,
- Teilnehmernamen,
- komplette Eventtexte,
- persönliche Self-Reports.

Content Debugging muss explizit lokal aktiviert werden.

---

# 42. Updated Roadmap

## V0.1 — WhatsApp Parser

Unverändert:

- Import,
- Canonical Messages/SystemEvents,
- Source provenance,
- Timestamps,
- ParseIssues,
- deterministische IDs.

Keine psychologische Analyse.

---

## V0.2 — Interaction Structure Reconstruction

In Scope:

- Turns,
- konfigurierbare Temporal Sessions,
- ResponseLinks,
- InteractionEpisodes,
- Provenienz / Evidence Relations,
- strukturelle Unsicherheit,
- 1:1 Goldset,
- struktureller Group-Chat-Support.

Out of Scope:

- Conflict Detection,
- Support Detection,
- Sarkasmus als notwendige Segmentierungsannahme,
- Behavioral Patterns,
- Personality,
- Attachment,
- vollständiges Group Thread Disentanglement.

---

## V0.3 — Pragmatic + Communicative Annotation

In Scope:

- communicative acts,
- mehrere Acts pro Turn/Span,
- non-literal interpretation candidates,
- seriousness/playfulness,
- mitigation/directness candidate annotations,
- addressee / target inference,
- Ambiguität,
- Human Correction Support,
- eigenes Goldset.

---

## V0.4 — Semantic Events + Behavioral Observations

In Scope:

- semantische Event Families,
- Actor/Target Behavior Observations,
- Opportunity Contexts,
- Evidence links,
- layer-specific uncertainty,
- eigenes Goldset.

---

## V0.5 — Pattern Engine

In Scope:

- distributions,
- opportunity-aware rates,
- context stratification,
- dyad comparisons,
- temporal stability/change,
- counterevidence,
- alternative hypotheses,
- evidence sufficiency.

---

## V0.6–V0.9 — Measurement / Psychological Modeling

Grundrichtung:

- Questionnaire Layer,
- Self-Report Layer,
- Integration Engine,
- facet-level psychometric bridge,
- initial Big Five model.

Questionnaire-Rollen werden später unterschieden in:

- independent measurement,
- calibration/training target,
- held-out validation criterion.

---

# 43. Parser compatibility

`V0.1_WHATSAPP_PARSER_SPEC v0.1` bleibt vollständig kompatibel mit dieser Architektur.

Der Parser erzeugt weiterhin ausschließlich:

```text
SourceFile
SourceSpan
RawRecord
Conversation
Participant
Message
SystemEvent
ParseIssue
ImportResult
```

Er erzeugt ausdrücklich nicht:

```text
Turn
TemporalSession
ResponseLink
InteractionEpisode
PragmaticAnnotation
SocialEvent
BehaviorObservation
BehaviorPattern
TraitEstimate
```

Diese Trennung ist durch v0.2 stärker begründet als zuvor.

---

# 44. Architekturentscheidungen v0.2

Mit dieser Version gelten folgende Entscheidungen als gesetzt:

1. Das Projekt bleibt modularer Monolith im Monorepository.
2. Local-first bleibt technische Systemgrenze.
3. Parser V0.1 bleibt unverändert.
4. Zwischen Canonical Communication und Semantik existiert eine eigene Interaction Structure Layer.
5. `Message`, `Turn`, `TemporalSession`, `ResponseLink`, `InteractionEpisode` und `SocialEvent` sind unterschiedliche Objekttypen.
6. V0.2 heißt `Interaction Structure Reconstruction`, nicht mehr pauschal Event Segmentation.
7. `ResponseLink` ist many-to-many-fähig und keine native WhatsApp-Reply-Behauptung.
8. Temporal Sessions sind konfigurierbare technische Partitionen, keine Social Events.
9. InteractionEpisodes sind strukturell und zunächst semantisch unlabeled.
10. V0.3 wird `Pragmatic + Communicative Annotation`.
11. Communicative Acts sind multi-label- und span-addressable-fähig.
12. Semantic Social Events entstehen erst nach struktureller und pragmatischer Analyse.
13. Behavioral Ontology ist mehrstufig: Structure → Acts/Pragmatics → Events → Observations → Patterns.
14. `Conflict avoidance`, `reassurance seeking`, `reciprocity` und ähnliche Konstrukte sind Pattern-Level-Tendenzen.
15. Behavior Observations sind gerichtet als `actor → target` und dyadisch kontextualisiert.
16. Früh werden focal-general, relationship-type und dyad-specific Unterschiede deskriptiv modelliert.
17. Die Architektur behauptet kein vollständiges Social Relations Model ohne geeignetes Datendesign.
18. Relationship Type beeinflusst die Baseline-Strukturanalyse nicht und muss bei kontextsensitiver Inferenz provenance-tragend sein.
19. Pattern Aggregation wird opportunity-aware.
20. Absence of evidence und evidence of absence werden getrennt.
21. Patterns speichern Verteilungen und Kontextvariation, nicht nur einzelne Durchschnittsscores.
22. `EvidenceScope` und `CoverageAssessment` sind von Modellunsicherheit getrennt.
23. Offline-/Cross-platform-Coverage wird nicht ohne identifizierbaren Nenner numerisch erfunden.
24. Unsicherheit ist layer-spezifisch; ein universeller Confidence-Wert ist nicht ausreichend.
25. Numerische Model-Support-Werte sind keine Wahrscheinlichkeiten ohne Calibration.
26. Abstention ist gültiger Output jeder intelligenten Schicht.
27. Validation beginnt kontinuierlich ab V0.2.
28. Validation Annotation ist blind-first; Consumer Correction ist ein eigener Datenmodus.
29. Goldsets dürfen Ambiguität, Mehrfachlabels und Annotator-Disagreement erhalten.
30. Frühe behaviorale/psychologische Validierung fokussiert 1:1-Chats.
31. Gruppenchats bleiben strukturell importierbar und später erweiterbar.
32. SQLite + logischer Evidence Graph bleiben für V0.x ausreichend.
33. Foundation Models bleiben austauschbare Adapter.
34. Ask My Data greift über Evidence Query APIs und nicht als unkontrolliertes Orakel auf Rohdaten zu.
35. User-facing Insights müssen ihren Beobachtungsscope sichtbar machen.
36. Die Primäranalyse richtet sich auf den Nutzer in Beziehungen und nicht auf psychologische Profilierung Dritter.

---

# 45. Bewusst offene Entscheidungen

`ARCHITECTURE v0.2` entscheidet noch nicht:

- konkrete Turn-Gruppierungsheuristik,
- finalen Session Gap Threshold,
- endgültigen ResponseLink-Inferenzalgorithmus,
- endgültige InteractionEpisode-Segmentierung,
- finale Communicative-Act-Taxonomie,
- finale SocialEvent-Taxonomie,
- konkrete BehaviorOpportunity-Taxonomie,
- finale Behavioral Ontology,
- konkrete Agency/Communion-Nutzung,
- LLM-Auswahl,
- Embedding-Modell,
- konkrete lokale Mobile-AI-Runtime,
- finalen Big-Five-Fragebogen,
- genaue facet-level Mapping-Strategie,
- endgültige psychometrische Calibration,
- vollständige Group-Chat-Disentanglement-Strategie,
- Produktions-Key-Management,
- Research Consent UX.

Diese Punkte werden nur dann festgelegt, wenn die jeweilige Version oder Forschung sie tatsächlich benötigt.

---

# 46. Definition of Done für ARCHITECTURE v0.2

Die Architekturphase v0.2 ist ausreichend abgeschlossen, wenn eine `V0.2_INTERACTION_STRUCTURE_SPEC` geschrieben werden kann, ohne erneut grundsätzlich entscheiden zu müssen:

- ob Message und Turn dasselbe sind,
- ob Session und SocialEvent dasselbe sind,
- ob Response Links single-parent sein müssen,
- ob V0.2 bereits Konflikt/Support erkennen soll,
- ob Behavioral Ontology flach oder hierarchisch ist,
- ob Actor/Target/Dyad explizit modelliert werden,
- ob Opportunities für Patterns relevant sind,
- ob Coverage mit Confidence gleichgesetzt wird,
- ob jedes Modell einen Score liefern muss,
- wann Validation beginnt,
- ob Group Chats früh gleichwertiger psychologischer Scope sind,
- ob der Parser angepasst werden muss.

Diese Fragen sind mit v0.2 beantwortet.

---

# 47. Konsequenz für die nächsten Schritte

Es bestehen zwei technisch sinnvolle Wege, ohne Architekturwiderspruch:

## Weg A — V0.1 sofort implementieren

```text
Repository Setup
        ↓
V0.1 WhatsApp Parser
        ↓
V0.2 Interaction Structure Spec
        ↓
V0.2 Implementation
```

Vorteil:

- schnellster Weg zu ausführbarem Code,
- Parser-Spec ist bereits stabil,
- Research Audit hat V0.1 nicht verändert.

## Weg B — V0.2 zuerst spezifizieren

```text
V0.2 Interaction Structure Spec
        ↓
Repository Setup
        ↓
V0.1 Parser
        ↓
V0.2 Interaction Structure
```

Vorteil:

- Repository-Grenzen und Evaluation-Struktur können direkt mit V0.2 im Blick gesetzt werden.

Architektonisch sind beide Wege zulässig.

Für einen Solo-Entwickler ist **Weg A der bevorzugte Default**, weil die vorhandene Parser-Spezifikation bereits implementierbar und durch beide Audits bestätigt ist.

---

# 48. Status nach ARCHITECTURE v0.2

Kanonische Dokumentlage:

```text
PROJECT_CHARTER v0.1
        ↓
ARCHITECTURE v0.2
        ↓
V0.1_WHATSAPP_PARSER_SPEC v0.1
        ↓
Repository Setup / V0.1 Implementation
```

Research-Dokumente bleiben begründende, aber nicht übergeordnete Referenzen:

```text
RESEARCH_AUDIT v0.1
FOUNDATION_AUDIT v0.1
```

`ARCHITECTURE v0.1` wird durch diese Version **superseded**, bleibt aber als historische Entscheidungsgrundlage erhalten.

---

# 49. Leitmotiv der Architektur v0.2

> **Structure before semantics. Opportunity before tendency. Evidence within scope.**

Das System soll nicht möglichst schnell psychologische Aussagen produzieren.

Es soll die kleinste belastbare Kette bauen, über die solche Aussagen später überhaupt sinnvoll geprüft, korrigiert und validiert werden können.
