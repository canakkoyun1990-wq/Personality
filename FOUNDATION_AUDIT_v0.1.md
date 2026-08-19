# FOUNDATION_AUDIT v0.1

**Projekt:** Longitudinal Behavioral Modeling from Private Communication  
**Version:** 0.1  
**Stand:** 18. August 2026  
**Status:** Abgeschlossener Foundation Research Sprint / Grundlage für `ARCHITECTURE_v0.2`  
**Übergeordnete Referenzen:**  
- `PROJECT_CHARTER v0.1`
- `ARCHITECTURE v0.1`
- `RESEARCH_AUDIT v0.1`
- `V0.1_WHATSAPP_PARSER_SPEC v0.1`

---

# 1. Zweck

Dieser Foundation Audit vertieft die vier Forschungsblöcke, die im `RESEARCH_AUDIT v0.1` als architektonisch entscheidend identifiziert wurden:

1. **Event / Turn Structure**
2. **Behavioral Ontology**
3. **Dyadic / Context Modeling**
4. **Uncertainty / Observability**

Die Frage lautet nicht:

> Welche theoretisch vollständigste Architektur könnte man bauen?

Sondern:

> Welche kleinsten strukturellen Änderungen brauchen wir jetzt, damit spätere empirische Validierung möglich bleibt, ohne das Projekt für einen Solo-Entwickler unnötig aufzublähen?

Der Audit unterscheidet deshalb konsequent zwischen:

- **[RESEARCH]** — was die Literatur tatsächlich stützt,
- **[INFERENCE]** — was wir daraus für unser Problem ableiten,
- **[DECISION]** — welche Produkt-/Architekturentscheidung wir daraus für dieses Projekt treffen.

---

# 2. Executive Result

Sprint A bestätigt den Kern der bisherigen Architektur, verändert aber die **Grenzen zwischen V0.2, V0.3, V0.4 und V0.5** deutlich.

Die wichtigste Korrektur lautet:

```text
BISHER
Messages
   ↓
Social Events
   ↓
Pragmatics
   ↓
Behavior
```

ist zu grob und teilweise zirkulär.

Der stärkere Aufbau ist:

```text
Canonical Messages
        ↓
INTERACTION STRUCTURE
        ├── Turn
        ├── Temporal Session
        ├── Response / Responsivity Links
        └── Interaction Episode
        ↓
PRAGMATIC + COMMUNICATIVE ANNOTATION
        ↓
SEMANTIC SOCIAL EVENTS
        ↓
BEHAVIORAL OBSERVATIONS
        ↓
PATTERNS
```

Zusätzlich gelten nach diesem Audit folgende strukturelle Änderungen als begründet:

1. **Message ≠ Turn.**
2. **Temporal Session ≠ Social Event.**
3. **Response-Link ≠ eindeutiger Reply Parent.**
4. **Interaction Episode und semantisches Social Event werden getrennt.**
5. Behavioral Ontology wird **mehrstufig**, nicht als flache Label-Liste gebaut.
6. `Conflict avoidance`, `reciprocity`, `reassurance seeking` etc. sind **Pattern-Level-Tendenzen**, keine primitiven Behavioral Labels.
7. Verhaltensmuster brauchen, soweit möglich, einen **Opportunity-Denominator**.
8. `actor → target → relationship` wird explizit gespeichert.
9. Die Architektur darf diese Struktur **nicht als vollständiges Social Relations Model** ausgeben.
10. Der frühe validierte Scope für psychologische/behaviorale Auswertung sollte **1:1-Chats** sein.
11. Gruppenchats werden strukturell importierbar gehalten, aber höherstufige gruppendynamische Inferenz wird zunächst aufgeschoben.
12. `Observability / Coverage` wird **von Modellunsicherheit getrennt**.
13. Es wird keine fiktive numerische „Coverage“ erzeugt, wenn die nicht beobachtete Offline-Welt unbekannt ist.
14. Goldsets beginnen ab V0.2 und erlauben **Ambiguität / Mehrfachlabels / Annotator-Uneinigkeit**.
15. `V0.1_WHATSAPP_PARSER_SPEC` benötigt aufgrund dieses Audits **keine Änderung**.
16. `ARCHITECTURE_v0.2` ist nach diesem Sprint gerechtfertigt.

---

# 3. Audit Matrix — Foundation Sprint

| ID | Frage | Ergebnis | Architekturfolge | Solo-Kosten |
|---|---|---|---|---|
| F01 | Ist Message die richtige Gesprächseinheit? | Nein | `Turn` ergänzen | S/M |
| F02 | Kann ein Turn mehrere Messages enthalten? | Ja | Same-speaker Burst gruppierbar | S/M |
| F03 | Reicht lineare Nachbarschaft für Antwortbezüge? | Nein | `ResponseLink` | M |
| F04 | Hat jede Äußerung genau einen Parent? | Nein | mehrere Kandidaten/Links zulassen | S |
| F05 | Ist eine Zeitsession bereits ein semantisches Event? | Nein | `TemporalSession` separat | S |
| F06 | Kann V0.2 semantische Konflikt-/Supportevents zuverlässig vor Pragmatik erkennen? | methodisch riskant | `InteractionEpisode` zunächst unlabeled | S/M |
| F07 | Reicht eine flache Behavioral-Label-Liste? | Nein | mehrstufige Ontologie | S |
| F08 | Sollte ISO 24617-2 komplett implementiert werden? | Nein | kompakte inspirierte Act-Schicht | S/M |
| F09 | Reichen Agency/Communion als Ontologie? | Nein | nur optionale Interpersonal-Achsen | M/defer |
| F10 | Ist „kein Verhalten“ automatisch Gegenbeweis? | Nein | Opportunity Context | M |
| F11 | Sind Actor/Target/Dyad-Felder sinnvoll? | Ja | Schema behalten/konkretisieren | S |
| F12 | Können wir damit SRM Partner Effects schätzen? | meistens nein | keine SRM-Claims | S |
| F13 | Passt One-with-Many besser zu Ein-Nutzer-viele-Partner? | Ja, strukturell | deskriptive focal/dyad Ebenen | S/M |
| F14 | Soll Relationship Type frühe Labels beeinflussen? | standardmäßig nein | downstream/context-aware getrennt | S |
| F15 | Ist ein globaler Confidence-Wert ausreichend? | Nein | Layer-spezifische Unsicherheit | S |
| F16 | Ist Observability eine Form von Model Confidence? | Nein | `EvidenceScope` / `CoverageAssessment` separat | S |
| F17 | Können wir Offline-Coverage numerisch schätzen? | meist nein | qualitative/known-unknown states | S |
| F18 | Brauchen subjektive Goldsets genau einen „wahren“ Labelwert? | Nein | Ambiguität + disagreement erhalten | M |
| F19 | Ist LLM-first Annotation für Validation neutral? | Nein | blind-first menschliche Annotation | S/M |
| F20 | Muss Parser V0.1 geändert werden? | Nein | bleibt v0.1 | S |

---

# 4. BLOCK I — Event / Turn Structure

## 4.1 Problem der bisherigen Architektur

`ARCHITECTURE v0.1` enthält:

```text
Canonical Communication
        ↓
Event Engine
        ↓
Pragmatic Engine
```

und die Charter beschreibt Social / Conversational Events als grundlegende Analyseeinheit.

Das ist als Makromodell weiterhin sinnvoll.

Für die Implementierung fehlt aber eine **strukturelle Zwischenschicht**.

Eine WhatsApp-Nachricht ist zunächst nur eine technische Sendeeinheit.

Beispiel:

```text
A: ey
A: hast du morgen
A: so gegen 18 uhr
A: zeit?
```

Vier Messages können kommunikativ einen einzigen Turn bilden.

Umgekehrt kann eine einzelne lange Message mehrere kommunikative Funktionen enthalten.

---

# 5. Was Gesprächsforschung dafür hergibt

## 5.1 Turns und Response Relations

**[RESEARCH]**

Hughes et al. (EMNLP 2025) operationalisieren `responsivity` explizit als Beziehung zwischen einem aktuellen Turn und einem oder mehreren vorausgehenden Turns. Sie vergleichen semantische Ähnlichkeit mit LLM-basierter Relationserkennung und evaluieren die Links gegen menschlich annotierte Gespräche.

Wichtig für uns:

- Gespräch ist nicht nur eine lineare Sequenz.
- Response Relations sind selbst relevante Struktur.
- Ein Turn kann auf **mehr als einen** früheren Turn reagieren.
- Auch menschliche Annotatoren können bei Response Links voneinander abweichen.
- Die Autoren argumentieren in ihren Fehler-/Disagreement-Beispielen explizit, dass mehrere Links gleichzeitig sinnvoll sein können.

**[INFERENCE]**

Unsere Struktur sollte daher nicht annehmen:

```text
Message N respondsTo exactly Message N-1
```

oder:

```text
Turn has exactly one parent
```

**[DECISION]**

`ResponseLink` wird:

- gerichtet,
- many-to-many-fähig,
- unsicherheitsfähig,
- nicht als WhatsApp-native Reply-Metadaten ausgegeben.

---

## 5.2 Dialogue Acts und funktionale Segmente

**[RESEARCH]**

ISO 24617-2 ist ein etablierter Standard für multidimensionale Dialogue-Act-Annotation. Die zweite Edition verbessert unter anderem Abhängigkeits- und rhetorische Relationen und bietet Erweiterungsmechanismen für semantischen Inhalt, Emotionen und anwendungsspezifische Acts.

Die zentrale Lehre für unser Projekt ist nicht:

> ISO komplett implementieren.

Sondern:

> Ein einzelner Gesprächsbeitrag kann mehrere kommunikative Funktionen besitzen und diese Funktionen sollten nicht mit einem einzigen monolithischen Eventlabel verwechselt werden.

**[DECISION]**

Wir übernehmen die **Prinzipien**, nicht den kompletten Standard.

---

# 6. Vier strukturelle Einheiten

## 6.1 `Message`

Besteht bereits aus Parser V0.1.

Definition:

> technische Sendeeinheit aus dem Export.

Keine Änderung.

---

## 6.2 `Turn`

Neue Derived Unit.

Definition für unseren Messengerkontext:

> Eine zusammenhängende Folge von einer oder mehreren Nachrichten desselben Speakers, die vor einem relevanten Turn-Wechsel als gemeinsame Gesprächsproduktion behandelt werden kann.

Wichtig:

- Ein Turn ist **abgeleitet**, nicht Rohdaten.
- Messages bleiben die Evidenz.
- Turn-Grenzen können später korrigiert/versioniert werden.
- Same-speaker Messages müssen nicht immer automatisch zusammenfallen.

### Beispiel

```text
A: ey
A: kommst du später?
B: ja
```

wahrscheinlich:

```text
Turn A1 = [msg1, msg2]
Turn B1 = [msg3]
```

Aber:

```text
A: gute nacht
[8 hours]
A: übrigens wegen morgen ...
```

soll trotz identischem Speaker nicht zwangsläufig ein Turn sein.

---

## 6.3 `TemporalSession`

Definition:

> technische zeitliche Partition eines Chatverlaufs nach Gesprächspausen.

Die Session ist **kein semantisches Ereignis**.

Sie soll primär:

- Kontextfenster begrenzen,
- Antwortlatenzen sinnvoller berechnen,
- lokale Interaktionsdynamik organisieren,
- V0.2 skalierbar halten.

### Keine feste Wahrheitsschwelle

Wir sollten keinen Wert wie:

```text
30 min = neue Session
```

als ontologische Wahrheit kodieren.

Stattdessen:

```ts
SessionizationConfig {
  gapThresholdMinutes: number
  version: string
}
```

und später mehrere plausible Schwellen gegen ein kleines Goldset testen.

Mögliche erste Engineering-Benchmarks:

- 30 Minuten
- 2 Stunden
- 8 Stunden

Diese Werte sind **Testparameter**, keine psychologischen Behauptungen.

---

## 6.4 `InteractionEpisode`

Definition:

> strukturell zusammengehöriger lokaler Gesprächsabschnitt ohne psychologisches oder semantisches Label.

Dies ist die wichtigste neue Trennung.

Ein `InteractionEpisode` kann beispielsweise einen zusammenhängenden Austausch über eine Verabredung enthalten, ohne dass V0.2 schon behauptet:

```text
eventType = planning
```

Er dient als Context Container.

---

# 7. Warum `InteractionEpisode` und `SocialEvent` getrennt werden sollten

Die bisherige Event-Idee enthält Begriffe wie:

- Konflikt
- Unterstützung
- Rückzug
- Reparatur
- Versöhnung
- Selbstoffenbarung
- Grenzsetzung

Diese Begriffe sind **bereits semantisch und teilweise pragmatisch**.

Beispiel:

```text
A: ja klar, super gemacht 🙃
```

Ob dies:

- Lob,
- Sarkasmus,
- Kritik,
- spielerisches Teasing

ist, beeinflusst massiv, welchem Event es zugeordnet werden sollte.

Wenn V0.2 zuerst semantische Events erkennt und V0.3 erst danach Pragmatik bestimmt, entsteht potentiell ein Kreis:

```text
Event label needs pragmatics
Pragmatics needs event context
```

## Entscheidung

V0.2 erzeugt:

```text
structural context
```

V0.3 erzeugt:

```text
pragmatic + communicative annotations
```

Danach kann ein semantischer Event-Layer sinnvoller arbeiten.

---

# 8. Vorgeschlagene Pipeline nach Foundation Audit

```text
V0.1
Canonical Message / SystemEvent
        ↓

V0.2
Interaction Structure
        ├── Turn
        ├── TemporalSession
        ├── ResponseLink
        └── InteractionEpisode
        ↓

V0.3
Pragmatic / Communicative Annotation
        ├── interpretation candidates
        ├── communicative acts
        ├── ambiguity
        └── local response function
        ↓

V0.3.x / V0.4 boundary
Semantic SocialEvent
        ├── coordination
        ├── support
        ├── conflict
        ├── repair
        ├── disclosure
        └── ...
        ↓

V0.4
BehaviorObservation
        ↓

V0.5
Pattern
```

Die genaue Versionsnummer für `SocialEvent` kann bei `ARCHITECTURE_v0.2` festgelegt werden.

---

# 9. ResponseLink Contract — konzeptionell

Noch keine finale Spezifikation, aber die Architektur sollte mindestens erlauben:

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

  support?: number;          // Model score, NOT automatically probability
  calibrationStatus:
    | 'uncalibrated'
    | 'calibrated';

  producer: ProducerRef;
  evidence: EvidenceRef[];
}
```

## Mehrere Targets

Erlaubt:

```text
Turn 14 → Turn 13
Turn 14 → Turn 9
```

Kein Datenbankschema darf `UNIQUE(fromTurnId)` auf Response Links erzwingen.

---

# 10. Group Chats

Gruppenchats erzeugen zusätzliche Probleme:

- mehrere potentielle Adressaten,
- interleavte Threads,
- unklare Response Targets,
- mehrere gleichzeitige Themen,
- Gruppen- statt Dyadendynamik.

**[RESEARCH]**

Conversation-disentanglement ist ein eigenes NLP-Problemfeld; daraus folgt, dass Gruppenchats strukturell deutlich schwieriger sind als dyadische Chats.

**[DECISION]**

Für Solo-Umsetzbarkeit:

### Unterstützt früh

- Parser importiert Gruppenexporte weiter.
- Turns/Sessions können auch in Gruppen funktionieren.
- ResponseLink darf mehrere Target Turns besitzen.
- `targetIds` kann Gruppe / Subset / unknown darstellen.

### Nicht früh validieren

- Personality-/Relationship-Insights aus Gruppenchats,
- gruppendynamische Partner-/Relationship Effects,
- vollständiges Thread Disentanglement.

### Initialer Behavioral Validation Scope

> **1:1 chats first.**

Das ist keine permanente Produktgrenze.

Es ist eine Forschungs- und Scope-Grenze für V0.2–V0.5.

---

# 11. BLOCK II — Behavioral Ontology

## 11.1 Größter Ontologie-Blindspot

Die Charter nennt aktuell nebeneinander:

- Fragen
- Unterstützung
- Konfliktvermeidung
- Selbstoffenbarung
- Humor
- Grenzsetzung
- Reziprozität
- Reparaturinitiierung
- Reassurance Seeking
- Direktheit

Diese Begriffe liegen nicht auf derselben Ebene.

Wenn wir daraus eine einzige Klassifikationsliste bauen, mischen wir:

- Sprachakte,
- pragmatische Modi,
- Eventtypen,
- Verhaltenseigenschaften,
- relationale Aggregationen,
- longitudinale Tendenzen.

Das würde spätere Validierung unnötig schwer machen.

---

# 12. Empfohlene mehrstufige Ontologie

## LEVEL 0 — Structural Interaction

Keine Psychologie.

```text
Message
Turn
Session
ResponseLink
InteractionEpisode
```

---

## LEVEL 1 — Communicative Acts

Relativ nahe am beobachtbaren Beitrag.

Ein kompakter ISO-inspirierter MVP könnte enthalten:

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

### Warum kompakt?

ISO 24617-2 ist wesentlich reichhaltiger und multidimensional.

Für uns wäre eine Vollimplementierung:

- annotationstechnisch teuer,
- datenhungrig,
- für Consumer Insights überwiegend unnötig.

Wir benötigen zunächst eine robuste **funktionale Grundschicht**.

---

# 13. Multi-label statt One-message-one-label

Eine Message:

```text
„Sorry, ich war komplett fertig. Können wir morgen reden?“
```

enthält mindestens plausibel:

```text
apologize
inform / explain
request
```

Deshalb darf ein Annotation Contract nicht voraussetzen:

```text
message.act = one enum
```

Sinnvoller:

```ts
interface CommunicativeActAnnotation {
  id: string;
  sourceTurnId: string;

  span?: {
    messageId: string;
    charStart: number;
    charEnd: number;
  };

  acts: CommunicativeActCandidate[];
}
```

## Solo-Regel

Wir führen in V0.2 **noch kein komplexes Functional-Segment-Objekt** ein.

Wir sorgen nur dafür, dass spätere Annotationen optional auf Textspans verweisen können.

---

# 14. LEVEL 2 — Pragmatic / Interpersonal Modifiers

Diese Dimensionen beschreiben **wie** etwas kommuniziert wird, nicht primär **welche Funktion** es hat.

Beispiele:

```text
direct ↔ indirect
mitigated ↔ intensified
literal ↔ non-literal
serious ↔ playful
certain ↔ tentative
```

Einige davon sind kategorial, andere dimensional.

## Agency / Communion

**[RESEARCH]**

Interpersonal-Circumplex-Forschung organisiert beobachtbares interpersonales Verhalten breit entlang:

- Agency / Dominance–Submission
- Communion / Warmth–Coldness

Diese Achsen sind theoretisch interessant und werden auch longitudinal in beobachteten Interaktionen verwendet.

**[INFERENCE]**

Sie können später eine kompakte gemeinsame Beschreibungsebene für zwischenmenschlichen Stil liefern.

**[DECISION]**

Agency/Communion **ersetzen nicht** unsere Behavioral Ontology.

Warum?

Sie sagen wenig darüber aus, ob ein Beitrag:

- eine Bitte,
- eine Entschuldigung,
- eine Selbstoffenbarung,
- eine Reparatur,
- eine Reassurance-Anfrage

ist.

Agency/Communion bleiben vorerst:

> optionale spätere Interpersonal Axes, die separat validiert werden müssen.

---

# 15. LEVEL 3 — Semantic Social Events

Events werden aus mehreren Turns, Acts und pragmatischen Informationen zusammengesetzt.

Erste **Event Families**, noch nicht finale Ontologie:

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

Wichtig:

- Multi-label möglich.
- Hierarchie möglich.
- Event kann Sub-Events enthalten.
- `disagreement` als Act ist nicht automatisch `conflict` als Event.
- `apology` als Act ist nicht automatisch erfolgreiche `repair`.

---

# 16. LEVEL 4 — Behavior Observations

Behavior Observations sind bereits interpretierte, evidenzgebundene Aussagen über Verhalten innerhalb eines Events.

Beispiele:

```text
actor initiated repair
actor directly rejected request
actor provided emotional support
actor disclosed personal concern
actor softened disagreement
actor did not respond within observed session
```

Sie brauchen:

```text
actor
target
event
time
evidence
uncertainty
scope
```

---

# 17. LEVEL 5 — Pattern Tendencies

Hier gehören Dinge hin, die aktuell teilweise zu früh im Behavioral-Katalog stehen:

```text
responsivity
reciprocity
conversation initiation tendency
repair initiation tendency
conflict avoidance
reassurance seeking
self-disclosure tendency
directness tendency
boundary-setting tendency
withdrawal tendency
```

Diese sind keine einzelne Beobachtung.

Sie entstehen aus **wiederholten Gelegenheiten**.

---

# 18. Opportunity-Aware Patterns

Dies ist eine wichtige Ergänzung zum bisherigen Pattern-Konzept.

## Problem

Angenommen:

```text
Person hatte in 2 Jahren 0 Repair-Initiierungen.
```

Das bedeutet wenig, wenn im beobachteten Chat:

```text
0 erkennbare Rupturen / Konflikte
```

vorliegen.

Ebenso ist:

```text
wenige direkte Grenzsetzungen
```

nicht automatisch:

```text
boundary avoidance
```

wenn kaum Situationen auftraten, in denen eine Grenze relevant war.

## Neue Regel

Für viele Tendenzen brauchen wir:

```text
behavior count
/
relevant opportunities
```

oder, wenn Opportunity nicht zuverlässig bestimmbar ist:

```text
opportunity = unknown
```

---

# 19. OpportunityContext — konzeptionell

Noch kein finaler Typ.

```ts
interface OpportunityContext {
  id: string;
  eventId: string;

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
}
```

## Beispiel Konfliktvermeidung

Nicht:

```text
direct confrontation occurred 3 times in 2,000 events
→ very conflict avoidant
```

Sondern:

```text
relevant confrontation opportunities = 18
direct confrontation = 3
withdrawal / deferral = 9
ambiguous = 6
```

und erst daraus entsteht vorsichtig eine Pattern-Hypothese.

---

# 20. Negative Evidence

`absence of evidence` und `evidence of absence` müssen getrennt bleiben.

Beispiele:

### Evidence of absence

Eine direkte Frage wird gestellt, der Chat läuft weiter, der Actor weicht erkennbar aus.

### Mere absence

Es existiert in sechs Monaten keine Bitte um emotionale Unterstützung.

Das kann heißen:

- kein Bedarf,
- offline Support,
- anderer Messenger,
- Beobachtungslücke,
- tatsächliche geringe Support-Kommunikation.

## Entscheidung

Counterevidence darf nicht allein aus nicht auftretenden Labels entstehen.

---

# 21. BLOCK III — Dyadic / Context Modeling

## 21.1 Was am bisherigen Actor/Target-Vorschlag richtig ist

Eine BehaviorObservation sollte gerichtet sein:

```text
actor → target
```

und zusätzlich eine Beziehung referenzieren.

Beispiel:

```text
Can → Partner A
Can → Friend B
Can → Family C
```

Dadurch können wir später fragen:

```text
Was ist über Beziehungen hinweg stabil?
Was ist dyadenspezifisch?
Was ist Beziehungstyp-spezifisch?
```

Diese Struktur bleibt.

---

# 22. Korrektur: Nicht vorschnell „Social Relations Model“

Der erste `RESEARCH_AUDIT v0.1` stützte sich auf das Social Relations Model als theoretische Inspiration.

Das war auf Schemaebene sinnvoll, muss aber methodisch präzisiert werden.

## 22.1 Klassisches SRM

**[RESEARCH]**

Klassische Social-Relations-Model-Designs nutzen typischerweise Round-Robin-Strukturen:

```text
A interacts with B, C, D
B interacts with A, C, D
C interacts with A, B, D
...
```

Dadurch können Varianzkomponenten wie:

- Actor Effect,
- Partner Effect,
- Relationship Effect

statistisch voneinander getrennt werden.

## 22.2 Unser typischer Datensatz

Ein einzelner App-Nutzer bringt eher:

```text
USER ↔ A
USER ↔ B
USER ↔ C
USER ↔ D
```

mit.

Aber wir besitzen normalerweise nicht:

```text
A ↔ B
A ↔ C
B ↔ C
```

und auch nicht dieselben Partner beobachtet mit vielen unterschiedlichen Focal Users.

## Konsequenz

Wir dürfen später nicht einfach sagen:

> „Das ist der statistische Partner Effect von Person A.“

Dafür fehlt typischerweise das Design.

---

# 23. One-with-Many als näher liegende Forschungsgeometrie

**[RESEARCH]**

Das Reciprocal One-with-Many Model wurde für Designs entwickelt, bei denen eine focal person Beziehungen zu mehreren Partnern besitzt, während die Partner nicht untereinander in derselben Struktur interagieren.

Das passt **strukturell** deutlich besser zu:

```text
one user
many relationship partners
```

als ein vollständiges Round-Robin-SRM.

## Aber

Auch daraus folgt für V0.x nicht:

> Wir implementieren jetzt ein OWM-Statistikpaket.

## Entscheidung für unser Produkt

Wir übernehmen zunächst nur die **Ebenentrennung**.

---

# 24. Drei deskriptive Ebenen für einen einzelnen Nutzer

## 24.1 Focal-general

Was zeigt sich über mehrere Beziehungen hinweg?

```text
USER across A, B, C, D
```

Beispiel:

> In 4 von 5 ausreichend beobachteten Beziehungen initiiert der Nutzer häufig Reparaturen.

---

## 24.2 Relationship-type

Was zeigt sich in mehreren Beziehungen ähnlichen Typs?

```text
friendships
romantic
family
professional
```

Nur sinnvoll, wenn mehrere Beziehungen des Typs vorhanden sind.

---

## 24.3 Dyad-specific deviation

Wie unterscheidet sich das Verhalten in genau dieser Dyade vom persönlichen Muster?

```text
USER ↔ A
vs
USER general
```

Beispiel:

> Gegenüber A ist direkte Ablehnung deutlich seltener als im übrigen beobachteten Datensatz.

Das ist ein **deskriptiver dyadenspezifischer Unterschied**, kein kausal identifizierter Partner Effect.

---

# 25. Partner-observed Behavior

Die andere Person ist zwangsläufig im Chat sichtbar.

Wir dürfen deskriptiv sagen:

```text
Partner A sent X
Partner A responded in Y% of observed response opportunities
Partner A initiated Z observed repair sequences
```

Aber die Produktgrenze aus dem Research Audit bleibt:

> Keine standardmäßige Persönlichkeitsdiagnose des Partners.

---

# 26. Relationship Type als Kontextvariable

Ein subtiler Confirmation-Bias-Blindspot:

Wenn die App vor der Kommunikationsanalyse weiß:

```text
„Das ist meine Ex-Partnerin.“
```

kann ein LLM später dieselbe Nachricht anders interpretieren als bei:

```text
„Das ist ein Arbeitskollege.“
```

Manchmal ist das nützlicher Kontext.

Für unsere Blindness-Prinzipien ist es aber methodisch relevant.

## Entscheidung

### Structural Layer

Relationship type darf nicht nötig sein für:

- Parsing,
- Turn grouping,
- Sessionization,
- basic ResponseLink inference.

### Base Communication Analysis

Standardmäßig soll die erste Verhaltens-/Pragmatikschicht möglichst ohne wertende Relationship Labels funktionieren.

### Context-aware pass

Später kann optional ein explizit versionierter:

```text
context-aware interpretation
```

existieren.

Dann muss der Evidence Graph sichtbar machen:

```text
which context influenced this interpretation
```

### Integration

User-supplied Relationship Type ist auf jeden Fall zulässig für:

- Aggregation,
- Vergleich,
- UI,
- Personal Model.

---

# 27. Context Model — minimale Felder

```ts
interface BehavioralContext {
  relationshipId: string;

  actorId: string;
  targetIds: string[];

  interactionEpisodeId: string;
  socialEventId?: string;

  timeRange: TimeRange;

  relationshipType?: {
    value: string;
    source: 'user' | 'inferred';
    usedDuringInference: boolean;
  };
}
```

Wichtig ist weniger der konkrete TypeScript-Typ als die Provenienz:

> Kontext darf nie unsichtbar in eine Analyse eingehen.

---

# 28. BLOCK IV — Uncertainty / Observability

## 28.1 Zentrale Korrektur

Im `RESEARCH_AUDIT v0.1` wurde `Observability` zunächst innerhalb eines möglichen `UncertaintyProfile` mitgedacht.

Nach Vertiefung sollte das **getrennt** werden.

Warum?

> Modellunsicherheit und fehlende Beobachtung sind epistemisch verschiedene Probleme.

---

# 29. Beispiel

Das System kann extrem sicher erkennen:

```text
In den beobachteten WhatsApp-Konflikten
antwortet der Nutzer häufig mit Verzögerung.
```

Das Modell kann bei dieser deskriptiven Aussage sehr stabil sein.

Gleichzeitig wissen wir nicht:

- ob Konflikte hauptsächlich persönlich stattfinden,
- wie viele Calls fehlen,
- ob gelöschte Nachrichten relevant waren,
- ob Telegram/Signal/Instagram genutzt wurden,
- ob der Export den gesamten Zeitraum enthält.

Daraus folgt:

```text
high annotation confidence
≠
high coverage of relationship
```

---

# 30. Forschung zu Digital Traces

**[RESEARCH]**

Forschung zur Qualität digitaler Verhaltensdaten warnt ausdrücklich davor, digitale Trace-Daten automatisch als objektive Ground Truth zu behandeln.

Cernat et al. untersuchen Survey- und Digital-Trace-Messungen von Smartphone-Nutzung und betonen, dass digitale Traces selbst Messfehler enthalten und nicht notwendigerweise höherwertiger sind als Self-Reports.

Total-Error-Frameworks für digitale Traces systematisieren unter anderem:

- Coverage-Probleme,
- technische Nichtbeobachtung,
- Mess-/Konstruktprobleme,
- Processing-/Linkage-Fehler,
- Selektionsprobleme.

Für unser Produkt ist besonders relevant:

> Ein WhatsApp-Export ist eine beobachtete digitale Spur innerhalb eines größeren sozialen Systems — nicht das soziale System selbst.

---

# 31. Drei getrennte Qualitätsobjekte

## 31.1 `EvidenceScope`

Beschreibt **was wir tatsächlich besitzen**.

```ts
interface EvidenceScope {
  channels: string[];             // ['whatsapp']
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

V0.1 würde beispielsweise implizieren:

```text
mediaIncluded = false
callsObserved = false
offlineInteractionsObserved = false
```

---

## 31.2 `CoverageAssessment`

Beschreibt, was wir über die **Repräsentativität dieses Ausschnitts** wissen.

```ts
interface CoverageAssessment {
  status:
    | 'unknown'
    | 'known_partial'
    | 'bounded';

  knownLimitations: CoverageLimitation[];

  contextualizedBySelfReport: boolean;
  selfReportEvidenceIds?: string[];
}
```

### Wichtig

Meistens dürfen wir **nicht** behaupten:

```text
relationship coverage = 63%
```

Denn der Nenner — alle relevanten Offline-/Online-Interaktionen — ist unbekannt.

---

## 31.3 `UncertaintyProfile`

Bezieht sich auf Unsicherheit **innerhalb der Analyse**.

Konzeptionell:

```ts
interface UncertaintyProfile {
  structuralAmbiguity?: Level;
  semanticAmbiguity?: Level;
  annotationUncertainty?: Level;
  modelUncertainty?: Level;
  evidenceSufficiency?: Level;
  constructMappingUncertainty?: Level;

  calibrationStatus:
    | 'not_applicable'
    | 'uncalibrated'
    | 'calibrated';
}
```

---

# 32. Layer-spezifische Unsicherheit statt universeller Score

Unterschiedliche Ebenen haben unterschiedliche Fehlerquellen.

## Parser

```text
date ambiguity
encoding issue
record-boundary ambiguity
```

## Interaction Structure

```text
turn-boundary uncertainty
session-boundary heuristic
response-link ambiguity
```

## Pragmatics

```text
literal vs sarcastic
serious vs playful
target ambiguity
```

## Behavioral Observation

```text
act classification
event role
actor/target interpretation
```

## Pattern

```text
evidence quantity
context diversity
opportunity count
counterevidence
temporal stability
```

## Psychometrics

```text
construct mapping
criterion validity
calibration
generalization
```

Ein einzelnes:

```text
confidence = 0.82
```

würde diese Unterschiede verschleiern.

---

# 33. LLM Confidence

**[RESEARCH]**

Aktuelle Uncertainty-Quantification-Forschung für LLMs unterscheidet mehrere Unsicherheitsquellen und zeigt, dass Modellkonfidenz nicht automatisch eine kalibrierte Fehlerwahrscheinlichkeit ist.

Daraus bleibt die Entscheidung des ersten Research Audits bestehen:

```text
modelSupport = 0.83
```

darf nicht in der UI automatisch heißen:

```text
83% probability of sarcasm
```

ohne empirische Calibration auf genau diesem Task / Modell / Setup.

---

# 34. Abstention

Jede intelligente Schicht sollte ein legitimes:

```text
unknown / unresolved / insufficient evidence
```

besitzen.

Beispiele:

```text
Response target: unresolved
Pragmatics: ambiguous
Social event: insufficient evidence
Pattern: insufficient opportunities
Trait estimate: unsupported
```

Abstention ist kein Fehlerzustand.

---

# 35. Validation Architecture

## 35.1 Goldsets ab V0.2

Der Research Audit bleibt dabei:

> Wissenschaftliche Gesamtvalidierung kann später stattfinden; Engineering Validation darf nicht warten.

### V0.2

Manuell prüfen:

- Turn boundaries
- Session boundaries
- ResponseLink candidates
- Interaction Episode boundaries

### V0.3

- Communicative Acts
- pragmatische Ambiguität
- non-literal interpretation
- target/addressee

### V0.4

- Social Event labels
- Behavior Observations

---

# 36. Subjektive Labels brauchen nicht immer eine Ground Truth

Response Links, Sarkasmus, Support oder Konfliktgrenzen können teilweise subjektiv oder mehrdeutig sein.

Hughes et al. zeigen bei Response Links konkrete Fälle, in denen mehrere menschliche Annotatoren unterschiedliche, aber plausible vorherige Turns wählen.

Deshalb soll unser Goldset nicht zwanghaft:

```text
one example = exactly one truth
```

erzwingen.

Mögliche Repräsentation:

```ts
interface HumanAnnotationSet<T> {
  annotations: T[];
  agreementStatus:
    | 'agreement'
    | 'partial_agreement'
    | 'disagreement';

  adjudicatedValue?: T;
}
```

---

# 37. LLM-assisted Annotation und Anchoring

**[RESEARCH]**

Schroeder, Roy & Kabbara (ACL Findings 2025) zeigen bei subjektiven Annotationstasks, dass LLM-Vorschläge menschliche Annotationen beeinflussen können.

Für uns folgt:

## Validation Mode

1. Mensch sieht Input.
2. Mensch annotiert **ohne Modellprediction**.
3. Annotation wird gespeichert.
4. Erst danach darf Modelloutput verglichen werden.
5. Optional zweite unabhängige Annotation.
6. Adjudication bleibt eigener Record.

## Consumer Correction Mode

Hier darf UX später anders aussehen.

Aber:

> Consumer correction data und wissenschaftliches Goldset sind nicht dasselbe.

---

# 38. Solo-tauglicher Goldset-Plan

Wir brauchen nicht sofort ein Annotationsteam.

## Engineering Stage

Pro Task:

- ca. 150–300 gezielt ausgewählte Beispiele,
- Nutzer/Entwickler annotiert blind-to-model,
- schwierige Fälle bewusst oversamplen,
- Ambiguität explizit erlauben.

## Vor wissenschaftlichen Accuracy Claims

Für mindestens eine stratifizierte Teilmenge:

- zweite unabhängige Person,
- z. B. 20–30 % des Sets,
- Inter-Annotator Agreement,
- Konflikte separat adjudizieren.

Das ist keine endgültige Studienmethodik.

Es ist der kleinste vernünftige Schritt über reine Selbstbestätigung hinaus.

---

# 39. V0.2 — neue Definition nach Foundation Audit

Die bisherige Roadmap sagt:

> V0.2 Event Segmentation.

Das sollte präzisiert werden zu:

> **V0.2 Interaction Structure Reconstruction**

## V0.2 In Scope

- `Turn`
- konfigurierbare `TemporalSession`
- `ResponseLink`
- `InteractionEpisode`
- Provenienz / EvidenceEdges
- Unsicherheit je strukturellem Derived Record
- 1:1 Goldset
- struktureller Group-Chat-Support ohne höhere Inferenz

## V0.2 Out of Scope

- Conflict Detection
- Support Detection
- Attachment
- Big Five
- Reassurance Seeking
- Conflict Avoidance
- Personality
- Relationship scoring
- Sarcasm truth labels als Voraussetzung für Segmentation
- vollständige Group Thread Disentanglement Engine

---

# 40. V0.3 — Präzisierung

Bisher:

> Pragmatic Annotation.

Nach Audit:

> **Pragmatic + Communicative Annotation**

In Scope später:

- communicative acts
- multiple acts per turn/span
- non-literal interpretation candidates
- seriousness/playfulness
- mitigation/directness candidate annotations
- addressee/target inference where possible
- explicit ambiguity
- human-correction-ready annotation model

Noch keine Trait-Inferenz.

---

# 41. V0.4 — Präzisierung

Bisher:

> Behavioral Engine.

Nach Audit sollte V0.4 mindestens zwei Arbeitsschritte unterscheiden:

```text
Semantic SocialEvent annotation
        ↓
BehaviorObservation
```

Ob beide im selben Package leben, ist eine Implementierungsfrage.

Kein neues Package ist zwingend nötig.

---

# 42. V0.5 — Präzisierung

Pattern Engine wird:

- distributional,
- opportunity-aware,
- context-stratified,
- dyad-sensitive,
- longitudinal,
- counterevidence-aware.

Nicht:

```text
count labels
→ personality score
```

---

# 43. Proposed Derived Records — noch nicht final

```text
Turn
TemporalSession
ResponseLink
InteractionEpisode

PragmaticAnnotation
CommunicativeActAnnotation

SocialEvent
BehaviorOpportunity
BehaviorObservation

BehaviorPattern
```

Querschnitt:

```text
EvidenceScope
CoverageAssessment
UncertaintyProfile
EvidenceEdge
ProducerVersion
HumanAnnotation
UserCorrection
```

Diese Liste ist ein Architekturentwurf, noch keine implementierbare Schema-Spec.

---

# 44. Architecture Deltas nach Foundation Sprint

## FND-01 — Interaction Structure

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** M

Neue strukturelle Zwischenschicht zwischen Canonical Communication und Semantik.

---

## FND-02 — InteractionEpisode ≠ SocialEvent

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** S

Strukturelle Episode ist unlabeled; Social Event ist semantische höhere Schicht.

---

## FND-03 — Turn statt Message als primäre Conversational Unit

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** S/M

Messages bleiben Roh-Evidenz; Turns sind Derived.

---

## FND-04 — ResponseLink many-to-many

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** M

Keine Single-parent-Annahme.

---

## FND-05 — Session as heuristic technical partition

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** S

Sessiongrenzen versioniert/konfigurierbar; nicht mit semantischen Events verwechseln.

---

## FND-06 — Layered Behavioral Ontology

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** S/M

```text
Act
→ Event
→ Observation
→ Pattern
```

statt flacher Label-Liste.

---

## FND-07 — Compact ISO-inspired Act Subset

**Status:** ACCEPT AS RESEARCH DIRECTION  
**Priority:** MEDIUM  
**Cost:** M

Nicht vollständigen ISO-Standard implementieren.

---

## FND-08 — Opportunity-aware Pattern Denominators

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** M

Kein „avoidance“ ohne relevante Opportunity-Evidenz.

---

## FND-09 — Actor / Target / Dyad

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** S

Schema explizit gerichtet.

---

## FND-10 — No premature SRM claims

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** S

SRM als Inspiration, nicht als vermeintlich identifizierte Varianzzerlegung im Single-user-Datensatz.

---

## FND-11 — OWM-informed descriptive levels

**Status:** ACCEPT  
**Priority:** MEDIUM  
**Cost:** S/M

```text
focal-general
relationship-type
dyad-specific
```

deskriptiv vergleichbar machen.

---

## FND-12 — 1:1 Behavioral Validation First

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** Scope reduction

Gruppenchats strukturell erhalten, aber nicht früh als gleichwertige psychologische Datenquelle behandeln.

---

## FND-13 — Relationship Type downstream by default

**Status:** ACCEPT  
**Priority:** MEDIUM  
**Cost:** S

Keine unsichtbare Beeinflussung der Baseline-Analyse durch User Labels.

---

## FND-14 — EvidenceScope separate from Uncertainty

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** S

Coverage ist keine Modellkonfidenz.

---

## FND-15 — No fake numeric coverage

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** S

Unbekannter Nenner bleibt unbekannt.

---

## FND-16 — Layer-specific uncertainty

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** S/M

Gemeinsame Semantik, aber keine erzwungene universelle 0–1-Confidence.

---

## FND-17 — Blind-first validation annotation

**Status:** ACCEPT  
**Priority:** HIGH  
**Cost:** S/M

Consumer Correction und Research Annotation werden getrennt.

---

## FND-18 — Span-addressable annotations

**Status:** ACCEPT  
**Priority:** MEDIUM  
**Cost:** S

Spätere Acts können Teile einer Message referenzieren, ohne V0.2-Segmentierungsobjekt aufzublähen.

---

# 45. Was bewusst DEFERRED wird

## Vollständige ISO-24617-2-Annotation

Zu groß für V0.x-MVP.

## Vollständiges Social Relations Model

Datendesign typischer Single-user-Archive reicht dafür nicht.

## Reciprocal OWM Statistical Engine

Interessant für spätere Research Platform, aktuell unnötig.

## Group Conversation Disentanglement

Strukturell vorbereiten, nicht früh lösen.

## Agency/Communion Scoring

Theoretisch plausibel, muss für Messengertext separat validiert werden.

## Vollständige Situationstaxonomie wie DIAMONDS

Möglicherweise später als Research-Inspiration; kein frühes Produktmodul.

## Numerische Offline-Coverage-Schätzung

Meist nicht identifizierbar.

## Vollautomatische Gold-Standard-Erzeugung durch LLMs

Methodisch ungeeignet als unabhängige Validation.

---

# 46. Was unverändert bleibt

## PROJECT_CHARTER v0.1

Kein Rewrite nötig.

Insbesondere bleiben:

- Evidence before interpretation
- Blind analysis
- Context matters
- Longitudinal by design
- Counterevidence
- No clinical diagnosis
- Personal Behavioral Model
- Ask My Data als Query Interface
- drei unabhängige Datenquellen

---

## ARCHITECTURE v0.1 — Grundentscheidungen

Bleiben:

- modularer Monolith
- Monorepository
- Local-first
- TypeScript V0.x
- SQLite target persistence
- logical Evidence Graph
- stable provenance
- immutable raw evidence
- versioned derived data
- replaceable model components

Änderungsbedarf betrifft **Schichten und Contracts oberhalb Canonical Communication**.

---

## V0.1 WhatsApp Parser

Bleibt **unverändert v0.1**.

Der Parser soll ausdrücklich nicht:

- Turns erzeugen,
- Sessions festlegen,
- Reply Links inferieren,
- semantische Events erkennen,
- Behavior labeln.

Diese Trennung wird durch den Foundation Audit gestärkt.

---

# 47. Konsequenz für `ARCHITECTURE_v0.2`

`ARCHITECTURE_v0.2` ist jetzt sinnvoll und sollte mindestens folgende Änderungen kanonisieren:

1. Interaction Structure Layer einführen.
2. `Turn`, `TemporalSession`, `ResponseLink`, `InteractionEpisode` als Derived Records ergänzen.
3. Semantic SocialEvent von structural InteractionEpisode trennen.
4. V0.2 als `Interaction Structure Reconstruction` umbenennen/präzisieren.
5. V0.3 als `Pragmatic + Communicative Annotation` präzisieren.
6. Actor/Target/Dyad in Behavioral Observations verbindlich machen.
7. Behavioral Ontology als mehrstufiges Modell definieren.
8. `BehaviorOpportunity` / Opportunity Context konzeptionell vorsehen.
9. Evidence Scope und Coverage von Uncertainty trennen.
10. Continuous Validation ab V0.2 als Architekturprinzip aufnehmen.
11. 1:1-first als frühe Validierungsgrenze dokumentieren.
12. SRM-/Partner-Effect-Terminologie methodisch begrenzen.
13. Relationship Type als explizit provenance-tragenden Kontext behandeln.
14. Abstention als gültigen Output intelligenter Schichten festlegen.

---

# 48. Konsequenz für Roadmap

Empfohlene aktualisierte Foundation Roadmap:

```text
V0.1
WhatsApp Parser
        ↓

V0.2
Interaction Structure Reconstruction
- Turns
- Sessions
- Response Links
- Interaction Episodes
- structural goldset
        ↓

V0.3
Pragmatic + Communicative Annotation
- communicative acts
- pragmatic candidates
- ambiguity
- initial human corrections / goldset
        ↓

V0.4
Semantic Events + Behavioral Observations
- event families
- actor/target observations
- opportunity contexts
        ↓

V0.5
Pattern Engine
- distributions
- contexts
- dyads
- time
- opportunities
- counterevidence
```

Phase 1 Psychological Modeling bleibt grundsätzlich danach.

---

# 49. Empfohlene V0.2 Research Acceptance Criteria

Noch keine Parser-artige Spezifikation, aber Architektur v0.2 sollte verlangen, dass eine spätere `V0.2_INTERACTION_STRUCTURE_SPEC` mindestens prüft:

## Turns

- consecutive same-speaker messages
- long same-speaker gaps
- multiline messages
- rapid burst vs new topic
- same-speaker post-session restart

## Sessions

- gap thresholds configurable
- no semantic claim attached to boundary
- deterministic with same config

## Response Links

- immediate reply
- answer to earlier question
- response to multiple earlier turns
- no-response / unresolved
- cross-session reference
- ambiguous links

## Interaction Episodes

- structural continuity
- topic resumption
- split/merge ambiguity
- no forced conflict/support label

## Groups

- multiple possible targets
- unknown target
- no forced dyadic interpretation

---

# 50. Minimal Goldset Strategy für V0.2

### Dataset A — synthetic structural fixtures

100 % committed, keine privaten Daten.

### Dataset B — local private developer validation

Kann lokal verwendet werden, niemals Git.

Zweck:

- Realismuscheck,
- keine Forschungsclaims,
- keine Modelltrainingsdatenfreigabe.

### Dataset C — hand-annotated research set

Erst später mit explizitem Consent / Donation.

Für frühe Entwicklung genügt:

```text
synthetic fixtures
+
local private validation
+
small hand-annotated examples
```

---

# 51. Neue Kernregel: „Observed within scope“

User-facing Insights sollten später semantisch grundsätzlich dieser Form entsprechen:

Nicht:

> Du reagierst auf Kritik mit Rückzug.

Sondern:

> In den beobachteten WhatsApp-Episoden, die als Kritik/Disagreement klassifiziert wurden, folgte bei dir häufiger Rückzug bzw. Gesprächsunterbrechung als direkte Antwort.

Dann separat:

```text
Evidence: strong within observed data
Coverage of offline relationship behavior: unknown
```

Diese Trennung ist nicht nur Disclaimer.

Sie ist Teil des Datenmodells.

---

# 52. Neue Kernregel: „Opportunity before tendency“

Nicht:

> Keine Repair Messages → niedrige Reparaturbereitschaft.

Sondern:

```text
Were repair opportunities observed?
        ↓
Yes / No / Uncertain
        ↓
What happened after those opportunities?
        ↓
Pattern
```

Damit wird Counterevidence methodisch wesentlich stärker.

---

# 53. Neue Kernregel: „Structure before semantics“

```text
Message
↓
Turn
↓
Response / Session / Episode structure
↓
Pragmatics / Acts
↓
Semantic Events
↓
Behavior
```

Diese Reihenfolge ist ab jetzt der empfohlene Foundation-Standard.

---

# 54. Neue Kernregel: „Dyadic description before dyadic causal attribution“

Wir können früh sehr gut beschreiben:

```text
with A
with B
across relationships
```

Wir können daraus nicht automatisch schließen:

```text
A causes your behavior
```

oder:

```text
A has a stable partner effect
```

Die App sollte deshalb in frühen Versionen deskriptiv bleiben.

---

# 55. Risiken nach Foundation Audit

## RISK-F01 — Ontology explosion

Zu viele Acts / Events / Behaviors gleichzeitig.

**Mitigation:** kleines MVP-Vokabular + versionierte Erweiterung.

## RISK-F02 — Circular annotation

Eventlabel beeinflusst Pragmatik, Pragmatik beeinflusst Eventlabel.

**Mitigation:** structural Episode vor semantic Event.

## RISK-F03 — Missing opportunity denominators

Pattern aus absoluten Häufigkeiten wirkt psychologisch, misst aber Exposition.

**Mitigation:** `BehaviorOpportunity`.

## RISK-F04 — False confidence

Stabiles Modell wird als vollständige Beziehungserkenntnis dargestellt.

**Mitigation:** EvidenceScope + CoverageAssessment.

## RISK-F05 — Pseudo-SRM claims

Deskriptive Dyadenunterschiede werden als identifizierte Partner Effects beschrieben.

**Mitigation:** klare Terminologie / OWM-informed descriptive levels only.

## RISK-F06 — Group-chat complexity

Thread disentanglement frisst Solo-Projekt.

**Mitigation:** 1:1-first validation.

## RISK-F07 — LLM-created gold standard

Modell validiert sich indirekt selbst.

**Mitigation:** blind-first human annotations.

---

# 56. Research Questions nach Sprint A

Nach diesem Foundation Sprint bleiben folgende Fragen bewusst offen:

1. Welche genaue Turn-Gruppierungsheuristik funktioniert für WhatsApp am besten?
2. Wie definieren wir InteractionEpisode-Grenzen ohne semantische Labels?
3. Welche kompakte Communicative-Act-Liste erreicht gute Inter-Annotator-Reliabilität?
4. Welche Event Families sind tatsächlich aus privaten Textchats reproduzierbar annotierbar?
5. Welche Opportunity Types sind robust genug, um Pattern-Denominatoren zu bilden?
6. Welche Behavioral Observations sind objektiv genug für V0.4?
7. Wann hilft Relationship Type bei Pragmatik genug, um den Bias-Tradeoff zu rechtfertigen?
8. Wie viel zusätzliche Leistung liefern Agency/Communion über unsere konkreteren Behavioral Features?
9. Welche Response-Link-Metriken sind in asynchronen Messengern stabil?
10. Wie stark unterscheiden sich Ergebnisse, wenn Sessionization Thresholds variieren?

Diese Fragen gehören in die jeweiligen Version-Specs und Goldsets, nicht in die Parser-Implementation.

---

# 57. Nächster sinnvoller Schritt

Mit Abschluss dieses Foundation Audit sollte **nicht** sofort der gesamte Measurement-/Computation-Audit vorgezogen werden.

Der nächste Schritt ist:

> `ARCHITECTURE_v0.2.md`

Diese Version soll ausschließlich die durch Research Audit + Foundation Audit ausreichend begründeten Architecture Deltas kanonisieren.

Danach können wir entscheiden, ob vor dem Repository-Setup noch:

```text
V0.2_INTERACTION_STRUCTURE_SPEC
```

geschrieben werden soll oder ob zunächst V0.1 implementiert wird.

Wichtig:

> `ARCHITECTURE_v0.2` verändert den WhatsApp-Parser nicht.

Das Repository für V0.1 kann daher weiterhin auf der vorhandenen Parser-Spec aufbauen.

---

# 58. Quellenbasis

## Dialogue / Interaction Structure

**Bunt, H., Petukhova, V., Gilmartin, E., Pelachaud, C., Fang, A., Keizer, S., & Prévot, L. (2020).**  
*The ISO Standard for Dialogue Act Annotation, Second Edition.*  
Proceedings of LREC 2020.  
ISO 24617-2:2020.

**ISO (2020).**  
*ISO 24617-2:2020 — Language resource management — Semantic annotation framework — Part 2: Dialogue acts.*

**Hughes, M., Roy, B., Poole-Dayan, E., Roy, D., & Kabbara, J. (2025).**  
*Computational Analysis of Conversation Dynamics through Participant Responsivity.*  
EMNLP 2025. DOI: 10.18653/v1/2025.emnlp-main.1798.

## Interpersonal Behavior

**Fleeson, W., & Jayawickreme, E. (2015).**  
*Whole Trait Theory.*  
Journal of Research in Personality, 56, 82–92.

**Interpersonal Circumplex literature**, especially work organizing interpersonal behavior along Agency / Communion (Dominance–Submission and Warmth–Coldness), used here as theoretical background rather than an implemented scoring system.

## Dyadic Modeling

**Brinberg, M. et al. (2021).**  
*Dyadic Analysis and the Reciprocal One-with-Many Model.*  
Methodological work on focal persons with multiple partners.

**Kenny and Social Relations Model literature.**  
Used to distinguish Actor, Partner, and Relationship variance under designs that permit this decomposition.

**Pillinger, R. et al. (2024).**  
*A dynamic social relations model for clustered longitudinal data.*  
Journal of the Royal Statistical Society Series A.

## Digital Trace Quality / Observability

**Bosch, O. J., Revilla, M., & colleagues (2022/2023).**  
*When Survey Science Met Web Tracking: Presenting an Error Framework for Digital Traces Collected with Meters.*  
Journal of the Royal Statistical Society Series A.

**Cernat, A., Keusch, F., Bach, R. L., & Pankowska, P. K. (2024/2025).**  
*Estimating Measurement Quality in Digital Trace Data and Surveys Using the MultiTrait MultiMethod Model.*  
Social Science Computer Review. DOI: 10.1177/08944393241254464.

## Human Annotation

**Schroeder, H., Roy, D., & Kabbara, J. (2025).**  
*Just Put a Human in the Loop? Investigating LLM-Assisted Annotation for Subjective Tasks.*  
Findings of ACL 2025.

## Uncertainty

**Liu, X., Chen, T., Da, L., Chen, C., Lin, Z., & Wei, H. (2025).**  
*Uncertainty Quantification and Confidence Calibration in Large Language Models: A Survey.*  
KDD 2025 / arXiv:2503.15850.

---

# 59. Source Quality / Interpretation Note

Dieser Audit verwendet Forschung aus unterschiedlichen Ebenen:

### Direkt relevant

- Dialogue Acts / responsivity
- dyadic statistical design
- digital trace quality
- subjective annotation methodology

### Theoretisch übertragbar, aber noch selbst zu validieren

- Agency / Communion aus beobachtetem Messengertext
- Whole-Trait-Verteilungslogik auf unsere Behavioral Patterns
- Opportunity-basierte Pattern-Normalisierung
- Sessionization für WhatsApp

Wo Forschung nicht exakt unser Produkt untersucht, werden daraus nur **Architekturspielräume und Guardrails**, keine Validitätsbehauptungen abgeleitet.

---

# 60. Final Decision

Der Foundation Audit kommt zu folgendem Ergebnis:

```text
PROJECT_CHARTER v0.1
        KEEP

V0.1_WHATSAPP_PARSER_SPEC
        KEEP

ARCHITECTURE v0.1
        SUPERSEDE WITH v0.2

NEXT ARCHITECTURE
        add Interaction Structure
        separate structural vs semantic events
        layer Behavioral Ontology
        formalize actor/target/dyad
        separate Evidence Scope from Uncertainty
        make validation continuous
        make patterns opportunity-aware
        constrain early validation to 1:1 chats
```

Die Grundidee des Projekts wird nicht größer.

Sie wird **methodisch sauberer und implementierbarer**.

Der stärkste Gewinn dieses Sprints ist, dass wir jetzt deutlich besser wissen, **welche Dinge wir noch nicht analysieren sollten**, bevor die darunterliegende Struktur zuverlässig funktioniert.
