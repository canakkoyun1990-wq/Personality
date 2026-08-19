# RESEARCH_AUDIT v0.1

**Projekt:** Longitudinal Behavioral Modeling from Private Communication  
**Arbeitstitel Consumer Product:** TBD  
**Version:** 0.1  
**Stand:** 18. August 2026  
**Status:** Aktiver Research Audit / erste vollständige Kontrastierung  
**Übergeordnete Referenzen:**  
- `PROJECT_CHARTER v0.1`
- `ARCHITECTURE v0.1`
- `V0.1_WHATSAPP_PARSER_SPEC`

---

# 1. Zweck dieses Dokuments

Dieses Dokument prüft die bisherigen Produkt-, Forschungs- und Architekturannahmen gegen den aktuellen Stand von Forschung und Technik.

Der Audit verfolgt ausdrücklich **nicht** das Ziel, möglichst viele neue Features zu erzeugen.

Er soll stattdessen beantworten:

1. Welche bisherigen Entscheidungen sind empirisch und technisch gut begründet?
2. Welche Entscheidungen sollten präzisiert oder geändert werden?
3. Welche Blindspots bestehen?
4. Welche Risiken können wir bereits architektonisch reduzieren?
5. Welche Fragen müssen offenbleiben, bis wir eigene Daten haben?
6. Welche Änderungen sind für einen Solo-Entwickler realistisch?
7. Welche Forschungsansprüche wären aktuell nicht vertretbar?
8. Welche Komponenten dürfen wir guten Gewissens zunächst einfach halten?

Das zentrale Entscheidungskriterium lautet:

> **Research rigor under solo-developer constraints.**

Eine theoretisch optimale Lösung ist für dieses Projekt nicht optimal, wenn sie die Wahrscheinlichkeit stark senkt, überhaupt ein testbares Produkt zu bauen.

---

# 2. Ausgangslage

Die bisherige Architektur basiert auf folgenden Kernannahmen:

```text
Private Communication
        ↓
Canonical Messages
        ↓
Conversational Events
        ↓
Pragmatic Interpretation
        ↓
Behavioral Observations
        ↓
Patterns
        ↓
Psychological / Relational Interpretation
```

Parallel existieren:

```text
Self-Report
Questionnaires
```

Diese Kanäle werden zunächst unabhängig verarbeitet und erst später integriert.

Weitere gesetzte Prinzipien:

- Evidence before interpretation
- Local-first
- Blind analysis before Self-Report integration
- Provenance everywhere
- Explicit uncertainty
- Counterevidence
- Context sensitivity
- Longitudinal modeling
- No clinical diagnosis
- User correction without direct score manipulation
- Logical Evidence Graph
- Modular monolith
- TypeScript for V0.x
- SQLite as local target persistence
- No LLM dependency in parser V0.1
- No real private chats in Git

Der Audit behandelt diese Annahmen nicht als zu verteidigende Positionen, sondern als **Hypothesen**.

---

# 3. Audit-Methodik

## 3.1 Statusklassen

Jede zentrale Annahme erhält einen Status.

### `CONFIRMED`

Aktueller Forschungs- oder Technikstand stützt die Entscheidung ausreichend.  
Keine relevante Änderung notwendig.

### `CONFIRMED_WITH_GUARDRAILS`

Grundentscheidung bleibt richtig, benötigt aber explizite Grenzen oder Zusatzbedingungen.

### `MODIFY`

Die Grundidee ist brauchbar, sollte aber strukturell verändert oder ergänzt werden.

### `OPEN`

Forschungslage reicht nicht für eine belastbare Entscheidung.  
Architektur muss Unsicherheit erhalten und spätere Evaluation ermöglichen.

### `DEFER`

Relevant, aber aktuell nicht implementierungswürdig.

### `REJECT`

Annahme sollte aufgegeben werden.

---

## 3.2 Solo-Developer-Kosten

Jeder Änderungsvorschlag wird zusätzlich grob eingestuft.

- **S — Small:** Schema-/Dokumentationsänderung, geringe zusätzliche Logik
- **M — Medium:** neues Subsystem oder relevante Evaluationsarbeit
- **L — Large:** erheblicher ML-/Research-/Produktaufwand
- **XL — Nicht für frühe Solo-Phase geeignet**

---

## 3.3 Evidenzhierarchie

Bevorzugt werden:

1. peer-reviewte psychologische / methodische Forschung,
2. peer-reviewte NLP-/HCI-Forschung,
3. aktuelle Preprints für sehr neue technische Entwicklungen,
4. offizielle Plattformdokumentation,
5. offizielle regulatorische Quellen,
6. Produktseiten/App-Stores nur für Marktbeobachtung.

Preprints werden nicht wie etablierte Befunde behandelt.

---

# 4. Executive Result

Die erste Audit-Runde ergibt **kein Redesign des Projekts**.

Mehrere zentrale Entscheidungen werden durch den aktuellen Forschungsstand eher gestützt als geschwächt:

- Behavioral-first statt direkter Personality-Inferenz
- Kontext- und Beziehungssensitivität
- longitudinale Betrachtung
- getrennte Messkanäle
- explizite Unsicherheit
- Provenienz / Evidence Graph
- Local-first
- modularer Monolith
- austauschbare Modellkomponenten
- konservativer Parser

Die wichtigsten Blindspots liegen **nicht im WhatsApp-Parser**, sondern in den späteren Schichten zwischen Message und Pattern.

Die stärksten Änderungsbedarfe sind derzeit:

1. eine explizite **Interaction Structure** zwischen Messages und Social Events,
2. gerichtete **Actor → Target / Dyad**-Repräsentation,
3. Trennung verschiedener Arten von Unsicherheit,
4. Modellierung von Verhalten als **Verteilungen über Situationen**, nicht nur Mittelwerte,
5. frühere modulare Validierung statt erst in Phase 3,
6. Facet-Level als mögliche Brücke zwischen Behavior und Big Five,
7. methodisch saubere Trennung von Questionnaire-Rollen,
8. Schutz vor LLM-Anchoring bei User Correction / Human Annotation,
9. vorsichtige Behandlung von Response-Time-Metriken,
10. klare Produktgrenze: primär Analyse des Nutzers **in Beziehungen**, nicht psychologische Profilierung Dritter.

---

# 5. Audit Matrix v0.1

| ID | Annahme | Status | Änderung | Kosten | Zeitpunkt |
|---|---|---|---|---|---|
| A01 | Behavioral-first statt Chat → Trait | CONFIRMED | keine | S | jetzt dokumentieren |
| A02 | Big Five aus natürlicher Kommunikation ableitbar | OPEN / GUARDRAILS | nur probabilistisch + Validierung | M–L | V0.9 |
| A03 | Big Five als höhere Interpretationsschicht | CONFIRMED | Facet-Brücke prüfen | S/M | vor V0.9 |
| A04 | Person + Beziehung + Kontext + Zeit reichen | MODIFY | Actor/Target/Dyad explizit | S | vor V0.2 |
| A05 | Social Event ist erste sinnvolle Einheit über Messages | MODIFY | Turns/Sessions/ReplyLinks davor | M | V0.2 |
| A06 | Personality Pattern = Aggregat wiederholten Verhaltens | CONFIRMED_WITH_GUARDRAILS | Distributionen statt nur Mittelwerte | M | V0.5 |
| A07 | Pragmatik als Wahrscheinlichkeitsverteilung | MODIFY | Scores ≠ kalibrierte Wahrscheinlichkeit | S/M | V0.3 |
| A08 | Ein Confidence-Wert reicht | REJECT | Uncertainty-Typen trennen | S | Schema vor V0.3 |
| A09 | Counterevidence ist notwendig | CONFIRMED | Vergleichs-/Nullhypothesen operationalisieren | M | V0.5 |
| A10 | Validation kann als spätere Phase beginnen | MODIFY | Mini-Goldsets ab V0.2 | M | V0.2 |
| A11 | Self-Report und Questionnaire zuerst blind trennen | CONFIRMED | Rollen weiter präzisieren | S | Phase 1 |
| A12 | Questionnaire = ein einheitlicher Ground-Truth-Kanal | MODIFY | measurement / calibration / held-out validation trennen | S/M | vor Research Training |
| A13 | User Correction verbessert Modell ohne neue Biasrisiken | MODIFY | Blind-first Correction UX | M | V1.x |
| A14 | Local-first ist technisch realistisch | CONFIRMED | Runtime-Auswahl aufschieben | S | keine frühe Änderung |
| A15 | SQLite + logischer Evidence Graph genügt | CONFIRMED | keine Graph-DB vor realem Bedarf | S | V0.x |
| A16 | Parser V0.1 benötigt grundlegende Änderung | REJECT | Parser weitgehend behalten | S | jetzt |
| A17 | Response Latency ist sinnvolles Behavioral Feature | CONFIRMED_WITH_GUARDRAILS | Verteilungen + Reziprozität + Sessions | M | V0.4/0.5 |
| A18 | WhatsApp bildet Beziehung ausreichend ab | REJECT als Generalannahme | Observability Scope hinzufügen | S/M | vor Insights |
| A19 | Analyse Dritter kann symmetrisch erfolgen | MODIFY | Nutzer-zentrierte Produktgrenze | S | Produkt/Privacy |
| A20 | „Local WhatsApp Analyzer“ ist relevante Differenzierung | REJECT | Moat = Evidence/Validation/Integration | S | Strategie |

---

# 6. A01 — Behavioral-first statt direkter Personality-Inferenz

**Status:** `CONFIRMED`

Unsere Architektur verhindert bewusst:

```text
Chat
  ↓
LLM
  ↓
Big Five score
```

und verlangt stattdessen:

```text
Communication
  ↓
Events
  ↓
Behavior
  ↓
Patterns
  ↓
Psychological interpretation
```

Das ist mit der aktuellen Forschung kompatibler als eine direkte Trait-Pipeline.

Peters, Cerf & Matz (2024) zeigen, dass LLMs aus freien Interaktionen Big-Five-Information extrahieren können, die Güte aber stark vom Gesprächskontext abhängt. In personality-eliciting Gesprächen lag die mittlere Korrelation mit Self-Report deutlich höher als in naturalistischeren oder allgemeinen Assistant-Interaktionen.

Zhu et al. (2025) berichten für reale semi-strukturierte Interviews trotz hoher Test-Retest-Stabilität nur schwache Konstruktvalidität gegenüber Big-Five-Scores; die maximalen Korrelationen lagen ungefähr im Bereich `r ≈ .27`, bei zusätzlichen Verteilungsbiases.

## Konsequenz

Keine Architekturänderung.

Direkte LLM-Trait-Inferenz kann später als **Baseline** dienen:

> Kann unsere mehrstufige Architektur nachweislich besser, stabiler oder erklärbarer arbeiten als `LLM → Trait`?

Das wäre eine sinnvolle wissenschaftliche Vergleichsbedingung.

---

# 7. A02 — Lässt sich Big Five aus natürlicher Kommunikation valide ableiten?

**Status:** `OPEN / CONFIRMED_WITH_GUARDRAILS`

Die Forschung zeigt:

- Persönlichkeit hinterlässt sprachliche Signale.
- LLMs können einen Teil davon extrahieren.
- Die Güte variiert stark nach Kontext und Datensatz.
- Reliabilität eines Modells ist nicht dasselbe wie Konstruktvalidität.
- Plausible Outputs können psychometrisch trotzdem schwach sein.

## Konsequenz

Die App darf technisch ermöglichen:

```text
no estimate
low-evidence estimate
context-limited estimate
relationship-specific estimate
provisional estimate
```

und nicht erzwingen, dass jede Person automatisch fünf hübsche Scores erhält.

**Kein Score ist ein legitimes Ergebnis.**

---

# 8. A03 — Big Five als höhere Schicht / Facet-Level

**Status:** `CONFIRMED_WITH_GUARDRAILS`

Der BFI-2 modelliert die Big Five hierarchisch mit fünf Domains und 15 spezifischeren Facetten.

Das ist für unsere Architektur interessant, weil Behavioral Features häufig näher an schmaleren Konstrukten liegen als an einem ganzen Domain-Score.

Beispiel:

```text
Behavioral observations
    ↓
assertiveness-like evidence
sociability-like evidence
energy/activity-like evidence
    ↓
Extraversion domain
```

ist konzeptionell plausibler als:

```text
average message length
    ↓
Extraversion
```

## Änderungskandidat

Langfristige Pipeline:

```text
Behavioral Patterns
       ↓
Facet-level evidence
       ↓
Domain-level Big Five estimate
```

Das bedeutet **nicht**, dass jede BFI-2-Facette unmittelbar aus Chatdaten messbar sein muss.

Einige Facetten können schlicht schlechte digitale Observability besitzen.

## Kosten

S jetzt, M/L bei späterer empirischer Kalibrierung.

---

# 9. A04 — Actor / Target / Relationship explizit modellieren

**Status:** `MODIFY`

Unsere Charter enthält bereits die richtige Frage:

> Wer bin ich mit wem – und unter welchen Bedingungen?

Das sollte im Datenmodell expliziter werden.

Der Social Relations Model-Ansatz unterscheidet:

- Actor / Perceiver Effect
- Partner / Target Effect
- Relationship Effect

Longitudinale Erweiterungen modellieren zusätzlich deren Veränderung über Zeit.

## Problem im bisherigen Modell

Ein abstraktes:

```text
BehaviorObservation
- person
- relationship
- behavior
```

ist für spätere Zerlegung zu schwach.

## Änderung

Spätere Behavioral Observations sollten mindestens ausdrücken können:

```ts
actorId
targetIds
relationshipId
eventId
timeRange
context
```

Für Gruppenchats:

```text
target = participant
target = subset
target = group
target = unknown
```

## Wichtige Einschränkung

Wir müssen **jetzt keine Social-Relations-Statistik implementieren**.

Wir müssen nur verhindern, dass das Schema sie später unmöglich macht.

**Kosten: S.**

---

# 10. A05 — Interaction Structure zwischen Message und Event

**Status:** `MODIFY`

Die bisherige Architektur springt von:

```text
Messages
   ↓
Social / Conversational Events
```

Die Gesprächsforschung legt nahe, eine strukturelle Zwischenebene vorzusehen.

Hughes et al. (EMNLP 2025) modellieren beispielsweise `responsivity links` zwischen Turns und zeigen, dass solche Links Gesprächsstruktur sinnvoll charakterisieren können.

Für Messengerkommunikation ist zusätzlich relevant:

> Eine Nachricht ist nicht notwendigerweise ein conversational turn.

Beispiel:

```text
A: ey
A: hast du morgen zeit
A: gegen 18?
```

sind drei exportierte Messages, können funktional aber einen Turn bilden.

## Empfohlene V0.2-Unterstruktur

```text
Canonical Messages
      ↓
Interaction Structure
      ├── Turn grouping
      ├── Session boundaries
      └── Reply / Responsivity links
      ↓
Social Events
```

## Architekturentscheidung

Kein neues großes Package erforderlich.

`Interaction Structure` kann zunächst ein internes Submodul des `event-engine` sein.

**Kosten: M.**

---

# 11. A06 — Traits als Verteilungen von Verhalten

**Status:** `CONFIRMED_WITH_GUARDRAILS`

Whole Trait Theory und verwandte Arbeiten beschreiben Trait-Ausprägungen als Verteilungen von momentanen Personality States über Situationen.

Das ist bemerkenswert kompatibel mit unserem Behavioral-first-Modell.

## Blindspot

Die Pattern Engine darf später nicht nur rechnen:

```text
directness = 0.71
```

Sinnvoller ist konzeptionell:

```text
Behavior distribution:
- frequency
- central tendency
- variance
- context spread
- person spread
- temporal stability
- extremes
- change
```

Eine Person kann beispielsweise:

- im Mittel moderat direkt,
- in Konflikten sehr indirekt,
- beruflich sehr direkt,
- gegenüber einer bestimmten Person extrem direkt

kommunizieren.

Ein einziger Durchschnitt zerstört genau das, was unser Produkt interessant macht.

## Konsequenz

Pattern Engine langfristig als **distributional aggregation**, nicht Score Counter.

**Kosten: M.**

---

# 12. A07 — Pragmatic Scores sind keine kalibrierten Wahrscheinlichkeiten

**Status:** `MODIFY`

Die Charter verwendet illustrative Werte wie:

```text
literal          0.06
sarcastic        0.67
playful teasing  0.19
ambiguous        0.08
```

Das ist als konzeptionelle Darstellung sinnvoll, aber technisch gefährlich.

Aktuelle Forschung zu LLM uncertainty calibration zeigt, dass:

- verbalized confidence,
- Sampling-Konsistenz,
- Logit-basierte Sicherheit,
- tatsächliche empirische Fehlerwahrscheinlichkeit

nicht dasselbe sind.

Ein Modellscore `0.67` darf daher nicht automatisch als:

> 67 % Wahrscheinlichkeit, dass die Aussage sarkastisch war

angezeigt werden.

## Änderung

Bis echte Calibration vorliegt:

```ts
interpretationCandidates
primaryCandidate
modelSupport
ambiguityStatus
calibrationStatus
```

Mögliche Zustände:

```text
unresolved
weak support
moderate support
strong support
empirically calibrated
```

Numerische Modellwerte dürfen intern gespeichert werden, aber die UI-Semantik muss davon getrennt sein.

---

# 13. A08 — Ein einziger Confidence-Wert reicht nicht

**Status:** `REJECT`

Mindestens vier Unsicherheitsquellen müssen konzeptionell auseinandergehalten werden.

## 13.1 Input ambiguity

Der Text selbst ist mehrdeutig.

## 13.2 Model uncertainty

Das Modell ist unsicher oder instabil.

## 13.3 Evidence sufficiency

Es existieren zu wenige relevante Situationen.

## 13.4 Observability / Coverage

WhatsApp bildet nur einen Teil des tatsächlichen Verhaltens ab.

Beispiel:

> 95 % Confidence innerhalb der beobachteten Chatereignisse

kann gleichzeitig bedeuten:

> geringe Generalisierbarkeit auf die gesamte Beziehung, weil Konflikte überwiegend offline stattfinden.

## Änderungskandidat

Später:

```ts
UncertaintyProfile {
  interpretationUncertainty
  modelUncertainty
  evidenceSufficiency
  contextCoverage
  crossRelationshipCoverage
  temporalCoverage
  observabilityScope
}
```

Noch keine finale Typdefinition.

**Kosten: S auf Schemaebene, M bei Kalibrierung.**

---

# 14. A09 — Counterevidence

**Status:** `CONFIRMED`

Das bestehende Prinzip ist stark und bleibt.

Die Pattern Engine sollte allerdings nicht nur „Gegenbeispiele zählen“.

Sie sollte konkurrierende Erklärungen vergleichen.

Beispiel:

```text
H1 Conflict avoidance
H2 Selective disengagement
H3 Relationship-specific deference
H4 Low conflict exposure
```

Ein scheinbares Pattern kann sonst entstehen, weil relevante Situationen schlicht fehlen.

## Langfristige Konsequenz

Pattern-Objekte benötigen:

- supporting evidence
- counterevidence
- alternative hypotheses
- scope conditions
- excluded / ambiguous evidence

---

# 15. A10 — Validation beginnt zu spät

**Status:** `MODIFY`

Die Charter führt wissenschaftliche Validation als spätere Phase 3.

Für vollständige psychometrische Validierung ist das richtig.

Für intelligente Zwischenmodule ist es zu spät.

## Neue Regel

Sobald ein Modul nicht mehr rein deterministisch ist, erhält es ein kleines unabhängiges Evaluationsset.

Beispiel:

### V0.2
- ca. 100–300 handgeprüfte Turn Boundaries
- ca. 100–300 Reply Links
- ca. 100 Event Boundaries

### V0.3
- kleine Pragmatik-Goldsets
- bewusst schwierige / unentscheidbare Fälle

### V0.4
- Behavior Annotation Set

### V0.5
- Pattern-level synthetic + human reviewed cases

Das Ziel ist nicht Publikationsqualität.

Das Ziel lautet:

> **Wir wissen früh, ob ein Modul überhaupt das tut, was sein Name behauptet.**

**Kosten: M, aber hoher Nutzen.**

---

# 16. A11/A12 — Self-Report und Questionnaires

## A11: Blindness

**Status:** `CONFIRMED`

Die bisherige Trennung bleibt methodisch sinnvoll.

Communication Analysis darf keine Self-Report- oder Questionnaire-Ergebnisse sehen, bevor die unabhängige Kommunikationsanalyse abgeschlossen ist.

---

## A12: Questionnaire-Rollen

**Status:** `MODIFY`

„Questionnaire Result“ darf methodisch nicht immer dieselbe Rolle spielen.

Mindestens drei Rollen müssen unterschieden werden:

### 1. Independent user measurement

Der Nutzer absolviert einen Fragebogen und erhält ein eigenständiges Ergebnis.

### 2. Calibration / training target

Fragebogendaten werden in Research Mode genutzt, um Mapping-Modelle zu entwickeln.

### 3. Held-out validation criterion

Fragebogendaten werden ausschließlich zur unabhängigen Evaluation verwendet.

Daten, die als Training Target verwendet wurden, dürfen nicht anschließend als unabhängige Bestätigung derselben Modellgeneration dargestellt werden.

## Konsequenz

Keine frühe technische Komplexität.

Aber Research-Schemas brauchen später:

```text
measurement_role
study_id
model_exposure
split / cohort
```

---

# 17. A13 — User Correction und Active Learning

**Status:** `MODIFY`

Unser Prinzip:

> Nutzer korrigiert untere Interpretationen, nicht direkt Persönlichkeitsscores

bleibt gut.

Neue Forschung zu LLM-assistierter subjektiver Annotation zeigt aber ein anderes Risiko:

> Menschen übernehmen plausible LLM-Vorschläge stärker als gedacht.

Schroeder, Roy & Kabbara (ACL 2025) fanden, dass LLM-Vorschläge die Verteilung menschlicher Labels deutlich verschieben können. Nutzer wurden nicht schneller, fühlten sich aber sicherer und übernahmen Modellvorschläge häufig.

## Produktimplikation

Bei wichtigen Korrekturen sollte man testen:

### Variante A — model-first
> „Wir denken, das war ironisch. Stimmt das?“

### Variante B — blind-first
> „Wie war das gemeint?“  
> ernst / ironisch / spielerisch / passiv-aggressiv / unklar

und erst danach die Modellinterpretation zeigen.

Für Validation ist B klar sauberer.

Für normale Consumer UX kann A komfortabler sein.

Diese beiden Modi dürfen nicht verwechselt werden.

**Kosten: M, aber erst V1.x.**

---

# 18. A14 — Local-first technische Machbarkeit

**Status:** `CONFIRMED`

Der aktuelle Technikstand macht Local-first zunehmend realistischer.

Stand August 2026:

- Apple Foundation Models bietet Apps Zugriff auf On-Device-Sprachmodelle und eine abstrahierte Language-Model-Schnittstelle.
- Googles ML Kit GenAI APIs greifen über AICore auf Gemini Nano on-device zu.
- ONNX Runtime Mobile unterstützt lokale Inferenz auf iOS und Android.
- llama.cpp zeigt weiterhin, dass lokale quantisierte LLM-Inferenz über verschiedene Hardwareklassen möglich ist.

## Wichtige Schlussfolgerung

**Wir sollten trotzdem jetzt keine konkrete Mobile-AI-Runtime festlegen.**

Warum?

- Plattform-APIs ändern sich.
- Modellgrößen ändern sich.
- Geräteunterstützung ist heterogen.
- viele Behavioral Tasks benötigen vielleicht gar kein generatives LLM.
- kleine Klassifikatoren oder Embedding-Modelle können für bestimmte Module effizienter sein.

Die bestehende Adapterstrategie bleibt richtig:

```text
Domain Engine
    ↓
Model Interface
    ↓
Local Model / Platform Model / Optional Cloud / Test Stub
```

---

# 19. A15 — SQLite + logischer Evidence Graph

**Status:** `CONFIRMED`

Keine aktuelle Evidenz rechtfertigt für V0.x die Komplexität einer separaten Graphdatenbank.

Unsere Queries sind zwar graphartig:

```text
Trait
 → Pattern
 → Observation
 → Event
 → Message
```

aber das bedeutet nicht automatisch:

```text
must use Neo4j
```

SQLite + stabile IDs + explizite `EvidenceEdge`s bleiben für einen Solo-Prototyp sinnvoll.

Eine Graph-DB wird erst neu bewertet, wenn reale Query- oder Performanceprobleme auftreten.

---

# 20. A16 — Parser V0.1

**Status:** `CONFIRMED`

Der Research Audit ergibt derzeit **keinen Grund, die Parser-Spezifikation grundlegend umzubauen**.

Besonders sinnvoll bleiben:

- raw source preservation
- SourceSpan provenance
- deterministic IDs
- ambiguous date handling
- no invented timezone
- conservative cross-export deduplication
- ParseIssues as first-class data
- source order preservation
- no psychological analysis
- no network dependency

Der Parser sollte nicht versuchen, Reply Links, Events oder Pragmatik „praktischerweise gleich mitzumachen“.

## Mögliche spätere Erweiterung

Nur wenn WhatsApp-Exporte künftig zusätzliche strukturierte Metadaten zuverlässig enthalten, kann das Canonical Schema versioniert erweitert werden.

V0.1 bleibt ansonsten stabil.

---

# 21. A17 — Response Latency

**Status:** `CONFIRMED_WITH_GUARDRAILS`

Martin, Hakobyan & Drimalla (2026, Preprint) analysierten 3,4 Millionen Nachrichten aus 889 WhatsApp-/Instagram-Chats und fanden deutliche zeitliche Reziprozitätsmuster. Die Ähnlichkeit der Response-Speed-Verteilungen zwischen Partnern blieb über Monate relativ stabil.

Das stützt unsere Entscheidung, zeitliche Interaktionsfeatures zu berücksichtigen.

## Aber:

`average response time` ist methodisch schwach.

Response Times sind typischerweise:

- stark schief verteilt,
- sessionabhängig,
- durch Schlaf / Arbeit / Offline-Leben beeinflusst,
- von Plattformnutzung und Notification-Verhalten abhängig,
- nicht automatisch ein Maß für Interesse oder Nähe.

## Bessere spätere Features

- median latency
- latency quantiles
- within-session latency
- A→B vs. B→A distributions
- response probability in windows
- response-time balance
- Jensen-Shannon distance between distributions
- temporal change
- missing-response handling

## Produktregel

Nie:

> „Du antwortest langsamer, also bist du weniger interessiert.“

Sondern:

> „In diesem Chat ist die Antwortzeit asymmetrischer geworden.“

Interpretation ist eine höhere Schicht.

---

# 22. A18 — Observability: Was WhatsApp nicht sieht

**Status:** `REJECT` als implizite Generalannahme

Dies ist einer der wichtigsten Blindspots.

Digitale Kommunikation ist nicht identisch mit:

- gesamter Beziehung,
- gesamtem Sozialverhalten,
- Offline-Verhalten,
- Motivation,
- innerem Zustand.

Ein Paar, das zusammenlebt, kann fast keine emotionale WhatsApp-Kommunikation haben und offline extrem kommunikativ sein.

Umgekehrt kann eine Fernbeziehung fast vollständig digital stattfinden.

## Neue Architekturidee

Jede höhere Interpretation braucht später einen **Scope**.

Beispiel:

```text
Scope:
- platform: WhatsApp
- relationship: X
- period: 2021–2026
- observed events: 184
- relevant event coverage: unknown
- offline generalization: unsupported
```

Self-Report kann später helfen, Observability zu kontextualisieren:

> „Konflikte finden fast immer persönlich statt.“

Das Self-Report darf dadurch aber nicht rückwirkend die Blind Communication Analysis verändern.

Es verändert die **Interpretation der Coverage** in der Integration Layer.

**Kosten: S/M.**

---

# 23. A19 — Profilierung von Gesprächspartnern

**Status:** `MODIFY`

Private Chats enthalten zwangsläufig Verhalten anderer Personen.

Technisch könnten wir daher irgendwann versuchen:

> „Person X ist hoch neurotisch.“

Das sollte nicht unser primärer Produktmodus sein.

## Empfohlene Grenze

Primäre Frage:

> **Wie verhält sich der Nutzer mit Person X?**

Sekundär zulässig:

> Welche beobachtbaren Interaktionsmuster zeigt die Dyade?

Vorsichtiger:

> Person X antwortet in diesem Datensatz häufiger mit kurzen Turns.

Nicht als Default:

> Person X besitzt Trait / Attachment Style Y.

## Gründe

- unvollständige Perspektive,
- Third-party privacy,
- fehlender Self-Report der anderen Person,
- stärkere Gefahr von Fehlinterpretation,
- höheres Missbrauchspotential,
- unnötige Produktpositionierung Richtung „AI judges your partner“.

Diese Grenze stärkt zugleich die wissenschaftliche Glaubwürdigkeit.

---

# 24. A20 — Product Landscape / Differenzierung

**Status:** `REJECT` für die Annahme, Local-first Chat Analysis sei allein ein Moat

Im Markt existieren bereits mehrere Chat-Analyzer.

Beispiele Stand August 2026:

- **Mimoto**: lokale Analyse von WhatsApp/iMessage, Initiation, Response Speed, Dynamics over time.
- **Cirano**: lokal ausgerichtete WhatsApp-Statistik.
- **Chat Relationship Analyzer**: mehrere Messengerquellen, lokale Speicherung und AI Chat.
- **AskOwly**: Personality-Analysen aus WhatsApp/Text mit OCEAN/MBTI.
- weitere Consumer-Produkte bieten Compatibility-, Red-Flag- oder Relationship-Scoring.

## Konsequenz

Nicht als Kern-IP betrachten:

- WhatsApp importieren
- Message counts
- response times
- hübsche relationship stats
- „AI reads your chat“
- local processing allein

Unser möglicher Differentiator ist die Kombination aus:

1. Evidence Graph
2. explicit provenance
3. behavioral ontology
4. counterevidence
5. dyadic/context-sensitive aggregation
6. longitudinal modeling
7. uncertainty / observability
8. independent Self-Report
9. standardized psychometrics
10. empirical validation
11. user-correctable lower layers
12. Ask My Data als Query Interface statt freie Orakel-Analyse

---

# 25. Datenschutz- und Research-Audit

**Status:** Grundrichtung `CONFIRMED_WITH_GUARDRAILS`

Die Local-first-Entscheidung reduziert strukturell:

- Provider access to raw chats
- cloud retention
- third-party exposure
- unnötige Verarbeitung
- Forschungsdatenmenge

Die EDPB Opinion 28/2024 zu personenbezogenen Daten in AI Models betont unter anderem, dass die Verarbeitung von First- und Third-Party-Daten, Anonymität und Rechtsgrundlagen gesondert beurteilt werden müssen.

Die 2026 veröffentlichten EDPB-Leitlinien zur Anonymisierung verstärken zusätzlich:

> Pseudonymisierung oder Feature Extraction darf nicht automatisch als echte Anonymisierung behandelt werden.

Schaffner et al. (2024) zeigen für WhatsApp-Forschungsdatenerhebung, dass Nutzer Kontroll- und Minimierungsansätze bevorzugen und informative Analysen auch unter stärkerem User-Centered Data Sharing möglich bleiben.

## Konsequenz

Die bestehende Trennung:

```text
LOCAL PRIVATE ZONE
        │
        X no automatic flow
        │
OPTIONAL RESEARCH EXPORT
```

bleibt.

### Zusätzliche Forschungsregel

Research Donation sollte bevorzugt auf der **kleinstmöglichen für die konkrete Studie benötigten Ebene** erfolgen.

Beispiel:

Wenn nur Response-Latency-Verteilungen benötigt werden:

```text
do not donate message bodies
```

Wenn Behavior Label Validation benötigt wird:

```text
donate selected event + consented annotation
not full archive
```

---

# 26. Neue konzeptionelle Pipeline nach Audit-Runde 1

Der derzeit stärkste Architekturvorschlag lautet:

```text
SOURCE
   ↓
RAW / CANONICAL MESSAGES
   ↓
INTERACTION STRUCTURE
   ├── turns
   ├── sessions
   └── reply / responsivity links
   ↓
SOCIAL EVENTS
   ↓
PRAGMATIC INTERPRETATIONS
   ↓
BEHAVIOR OBSERVATIONS
   │    actor → target / dyad
   ↓
BEHAVIOR DISTRIBUTIONS
   │    person × relationship × context × time
   ↓
PATTERNS
   │    evidence + counterevidence + scope
   ↓
FACET-LEVEL PSYCHOLOGICAL EVIDENCE
   ↓
TRAIT / RELATIONAL ESTIMATES
```

Parallel:

```text
SELF-REPORT
QUESTIONNAIRES
```

Erst danach:

```text
INTEGRATION
     ↓
PERSONAL MODEL
```

Quer über alle Derived Layers:

```text
PROVENANCE
UNCERTAINTY
OBSERVABILITY
VERSIONING
VALIDATION
```

---

# 27. Architecture Delta Candidates

Diese Liste ist **noch keine endgültige Architecture v0.2**.

Sie ist der konkrete Output der ersten Research-Audit-Runde.

## DELTA-01 — Interaction Structure

**Priorität:** HIGH  
**Kosten:** M  
**Zeitpunkt:** V0.2

Zwischen Messages und Events:

- Turn
- Session
- ReplyLink / ResponsivityLink

---

## DELTA-02 — Directed Behavioral Observation

**Priorität:** HIGH  
**Kosten:** S  
**Zeitpunkt:** vor V0.2-Schemafreeze

BehaviorObservation muss `actor`, `target`, `dyad/relationship` ausdrücken können.

---

## DELTA-03 — Uncertainty Profile

**Priorität:** HIGH  
**Kosten:** S/M  
**Zeitpunkt:** vor V0.3

Trennen:

- ambiguity
- model uncertainty
- evidence sufficiency
- coverage
- observability

---

## DELTA-04 — Distributional Pattern Model

**Priorität:** HIGH  
**Kosten:** M  
**Zeitpunkt:** V0.5

Nicht nur Mittelwerte / Häufigkeiten.

Patterns speichern Verteilung und Kontextvariation.

---

## DELTA-05 — Continuous Module Validation

**Priorität:** HIGH  
**Kosten:** M  
**Zeitpunkt:** ab V0.2

Kleine unabhängige Goldsets pro intelligenter Schicht.

Phase 3 bleibt für wissenschaftliche Gesamtvalidierung.

---

## DELTA-06 — Psychometric Facet Bridge

**Priorität:** MEDIUM  
**Kosten:** M/L  
**Zeitpunkt:** vor V0.9

Behavior → possible facet evidence → domain.

Keine Verpflichtung, alle Facetten aus Chats zu schätzen.

---

## DELTA-07 — Questionnaire Measurement Roles

**Priorität:** MEDIUM  
**Kosten:** S  
**Zeitpunkt:** vor Research Data Collection

Unterscheiden:

- independent measurement
- calibration target
- held-out validation

---

## DELTA-08 — Blind-first Validation Corrections

**Priorität:** MEDIUM  
**Kosten:** M  
**Zeitpunkt:** V1.x / Validation UX

Nutzer bei Evaluationslabels möglichst nicht zuerst mit Modellprediction ankern.

---

## DELTA-09 — Observability Scope

**Priorität:** HIGH  
**Kosten:** S/M  
**Zeitpunkt:** spätestens vor user-facing psychological insights

Jedes höherstufige Insight besitzt Scope / Coverage.

---

## DELTA-10 — User-centered Third-party Boundary

**Priorität:** HIGH  
**Kosten:** S  
**Zeitpunkt:** Product/Privacy v0.1

Primär eigenes Verhalten und Dyadendynamik analysieren, nicht fremde Personen diagnostizieren.

---

# 28. Was NICHT geändert werden sollte

Nach Audit-Runde 1 gibt es derzeit keinen guten Grund, folgende Entscheidungen neu aufzurollen:

### PROJECT level

- Personal Behavioral Model als Produktkern
- drei getrennte Datenquellen
- Evidence before interpretation
- counterevidence
- longitudinal by design
- no clinical diagnosis
- Ask My Data als Query Interface

### Architecture

- local-first
- modular monolith
- monorepo
- TypeScript V0.x
- model adapters
- SQLite target store
- logical Evidence Graph
- immutable raw evidence
- versioned derivations
- package-level blindness

### Parser

- V0.1 scope
- conservative parsing
- deterministic IDs
- SourceSpan provenance
- ambiguity preservation
- non-destructive deduplication
- synthetic tests only

---

# 29. Fragen, die der Audit noch vertiefen muss

Die erste Runde hat die Architektur breit geprüft.

Folgende Themen benötigen noch eigene Deep Dives.

## RQ-01 Behavioral Ontology

Welche beobachtbaren Kommunikationsdimensionen sind:

- theoretisch sauber,
- annotierbar,
- aus Text tatsächlich beobachtbar,
- ausreichend voneinander unterscheidbar,
- für spätere psychologische Interpretation brauchbar?

Dies ist wahrscheinlich der wichtigste Research-Block vor V0.4.

---

## RQ-02 Event Ontology

Was ist eine reproduzierbare Einheit für:

- Konflikt,
- Unterstützung,
- Repair,
- Disclosure,
- Request,
- rejection,
- teasing,
- planning?

Event Segmentation und Event Classification müssen getrennt betrachtet werden.

---

## RQ-03 Context inference

Welche Kontexte können aus Chats zuverlässig abgeleitet werden, ohne offline facts zu halluzinieren?

---

## RQ-04 Prospective vs retrospective pragmatics

Ist unsere Trennung empirisch und technisch nützlich genug, um den zusätzlichen Aufwand zu rechtfertigen?

---

## RQ-05 Cross-language / code-switching

Deutsche WhatsApp-Chats können enthalten:

- English
- Turkish
- dialect
- slang
- emoji
- code-switching
- idiosyncratic spelling

Wie robust sind Modelle gegenüber personenspezifischer und multilingualer Kommunikation?

---

## RQ-06 Long-context strategy

Wie analysieren wir Jahre von Nachrichten effizient, ohne:

- vollständigen Kontext ständig ins LLM zu geben,
- historische Information zu verlieren,
- künstliche Summary Drift zu erzeugen?

---

## RQ-07 Personalization

Wann bringt ein personenspezifisches Pragmatikmodell tatsächlich messbaren Gewinn?

---

## RQ-08 Minimal viable psychometrics

Welcher Fragebogen ist für Consumer UX, Forschung, Lizenzierung und deutsche Sprache tatsächlich sinnvoll?

BFI-2 ist ein Kandidat, aber die konkrete Instrumentwahl bleibt offen.

---

## RQ-09 Relationship constructs

Welche dimensionalen Beziehungskonstrukte können aus Messengerkommunikation überhaupt valide beobachtet werden?

Attachment sollte ausdrücklich **nicht** vorausgesetzt werden.

---

## RQ-10 Evaluation metrics

Welche Metriken passen zu:

- segmentation,
- multi-label pragmatics,
- subjective annotation,
- calibrated uncertainty,
- behavioral consistency,
- longitudinal change?

---

## RQ-11 Selection bias

Menschen exportieren nicht zufällig Chats.

Auch innerhalb eines Chats sind vorhandene Messages kein zufälliges Sample menschlichen Verhaltens.

Wie kommunizieren wir diese Grenze?

---

## RQ-12 Missingness

Gelöschte Messages, Calls, Voice Messages, persönliche Gespräche und andere Apps erzeugen systematisch fehlende Daten.

Missingness ist nicht immer zufällig.

---

# 30. Empfohlene Reihenfolge des verbleibenden Research Audit

Um Scope Explosion zu vermeiden:

### Sprint A — Foundations
1. Event / turn structure
2. Behavioral ontology
3. dyadic/context modeling
4. uncertainty / observability

### Sprint B — Measurement
5. Big Five + facet mapping
6. questionnaires
7. Self-Report integration
8. relationship dimensions

### Sprint C — Computation
9. long-context / retrieval
10. local inference
11. personalization
12. evaluation stack

### Sprint D — Product / Research
13. privacy
14. research donation
15. competitor differentiation
16. user correction UX

Nach Sprint A sollte entschieden werden, ob `ARCHITECTURE_v0.2` notwendig ist.

---

# 31. Solo-Developer Constraint

Der Audit verwendet eine explizite Regel:

> **Keine Forschungsfrage rechtfertigt automatisch ein neues Subsystem.**

Beispiele:

Social Relations Model ist relevant.

Daraus folgt aktuell:

```text
add actor/target/dyad-capable schema
```

Nicht:

```text
implement longitudinal SR-SEM engine
```

Whole Trait Theory ist relevant.

Daraus folgt:

```text
preserve distributions/context variability
```

Nicht:

```text
build a full computational personality theory
```

LLM Calibration ist relevant.

Daraus folgt:

```text
do not lie about probabilities
store calibration status
```

Nicht:

```text
invent a calibration research lab before V0.2
```

Diese Übersetzungsregel ist zentral für die Umsetzbarkeit.

---

# 32. Vorläufige Entscheidung nach Research Audit v0.1

## PROJECT_CHARTER

**Bleibt v0.1.**

Keine bisherige Kernannahme ist so stark widerlegt, dass ein Charter Rewrite notwendig wäre.

---

## ARCHITECTURE

**Voraussichtlich v0.2 nach Abschluss der Foundation-Audit-Blöcke.**

Wahrscheinliche Änderungen:

- Interaction Structure
- Actor/Target/Dyad
- Uncertainty Profile
- Observability Scope
- Continuous Validation

---

## V0.1_WHATSAPP_PARSER_SPEC

**Bleibt v0.1.**

Derzeit keine notwendige strukturelle Änderung.

---

## REPOSITORY SETUP

Bewusst noch nicht gestartet.

Der Research Audit darf Architekturänderungen oberhalb des Parser-Packages erzeugen, ohne die Parser-Implementierung zu destabilisieren.

---

# 33. Quellenbasis — Initiale Research-Runde

## Personality / Psychometrics

- Peters, H., Cerf, M., & Matz, S. C. (2024). *Large Language Models Can Infer Personality from Free-Form User Interactions*. arXiv:2405.13052.
- Zhu, J., Jin, R., & Coifman, K. G. (2025). *Can LLMs Infer Personality from Real-World Conversations?* arXiv:2507.14355.
- Zhu, J. et al. (2025). *Evaluating LLM Alignment on Personality Inference from Real-World Interview Data*. arXiv:2509.13244.
- Soto, C. J., & John, O. P. (2017). *The Next Big Five Inventory (BFI-2): Developing and Assessing a Hierarchical Model With 15 Facets to Enhance Bandwidth, Fidelity, and Predictive Power*. Journal of Personality and Social Psychology.
- Soto, C. J., & John, O. P. (2017). *Short and Extra-Short Forms of the Big Five Inventory–2*. Journal of Research in Personality.

## Personality states / context

- Fleeson, W., & Jayawickreme, E. (2015). *Whole Trait Theory*. Journal of Research in Personality.
- Fleeson and related state-density-distribution research cited in the Whole Trait Theory literature.

## Dyadic / longitudinal modeling

- Kenny and Social Relations Model literature.
- Nestler, S., Lüdtke, O., & Robitzsch, A. (2022). *Analyzing Longitudinal Social Relations Model Data Using the Social Relations Structural Equation Model*. Journal of Educational and Behavioral Statistics.
- Pillinger, R. et al. (2024). *A dynamic social relations model for clustered longitudinal data*. Journal of the Royal Statistical Society Series A.

## Conversation structure

- Hughes, M. et al. (2025). *Computational Analysis of Conversation Dynamics through Conversational Responsivity*. EMNLP 2025.

## Human annotation / active learning

- Schroeder, H., Roy, D., & Kabbara, J. (2025). *Just Put a Human in the Loop? Investigating LLM-Assisted Annotation for Subjective Tasks*. Findings of ACL 2025.

## Uncertainty

- Liu, X. et al. (2025). *Uncertainty Quantification and Confidence Calibration in Large Language Models: A Survey*. arXiv:2503.15850.
- Additional 2025–2026 calibration research is tracked as emerging evidence and should not yet be treated as settled methodology.

## Messenger timing

- Martin, F., Hakobyan, O., & Drimalla, H. (2026). *Sorry for the late reply: Response times and reciprocity in WhatsApp and Instagram chats*. arXiv:2605.03687. **Preprint.**

## Privacy / WhatsApp research

- Schaffner, B. et al. (2024). *Designing and Testing a Mobile Application for Collecting WhatsApp Chat Data While Preserving Privacy*. arXiv:2401.15221.
- European Data Protection Board (2024). *Opinion 28/2024 on certain data protection aspects related to the processing of personal data in the context of AI models.*
- European Data Protection Board (2026). *Guidelines 02/2026 on Anonymisation.*
- Regulation (EU) 2016/679 (GDPR), especially purpose limitation and data minimisation principles.

## On-device technology

- Apple Developer Documentation (2026): Foundation Models framework.
- Google ML Kit GenAI / Gemini Nano documentation (2026).
- Microsoft ONNX Runtime Mobile documentation.
- llama.cpp project documentation as an implementation-landscape reference.

## Product landscape

- Mimoto — Chat Analyzer.
- Cirano — Stats for WhatsApp.
- Chat Relationship Analyzer.
- AskOwly.
- Other WhatsApp relationship/statistics analyzers used only for competitor observation, not scientific evidence.

---

# 34. Source Quality Notes

Nicht jede Quelle besitzt denselben Status.

### Stronger methodological anchors

- established psychometric research
- Whole Trait Theory literature
- Social Relations Model literature
- peer-reviewed ACL/EMNLP work
- official regulator / platform documentation

### Emerging evidence

- 2025–2026 personality-inference benchmarks
- 2026 response-time reciprocity study
- rapidly changing on-device GenAI APIs

Diese Bereiche werden im weiteren Audit aktualisiert, ohne dass einzelne neue Papers automatisch die Architektur bestimmen.

---

# 35. Audit Change Log

## v0.1 — 18.08.2026

Initialisiert mit:

- Audit methodology
- 20 core assumptions
- first evidence contrast
- first Architecture Delta Candidates
- source-quality framework
- open research questions
- solo-developer implementation rule

Nächste geplante Vertiefung:

> **FOUNDATION AUDIT: Event Structure + Behavioral Ontology + Dyadic Modeling + Uncertainty/Observability**

---

# 36. Leitfrage für jede weitere Audit-Runde

Für jeden neuen Forschungsbefund wird gefragt:

```text
Does this invalidate an assumption?
        │
        ├── No → document only
        │
        └── Yes
             ↓
Can a small schema / process change preserve future options?
        │
        ├── Yes → prefer small change
        │
        └── No
             ↓
Is the added complexity necessary before empirical validation?
        │
        ├── No → defer
        │
        └── Yes → architecture delta
```

Damit bleibt der Research Audit ein Werkzeug zur **Komplexitätskontrolle**, nicht zur Komplexitätserzeugung.
