# PROJECT_CHARTER v0.1

**Projekt:** Longitudinal Behavioral Modeling from Private Communication  
**Arbeitstitel Consumer Product:** TBD  
**Version:** 0.1  
**Stand:** 18. August 2026  
**Status:** Makro-Konzept / kanonische Projektgrundlage

---

# 1. Vision

Wir entwickeln eine **local-first Anwendung zur langfristigen Analyse menschlicher Kommunikations- und Beziehungsmuster**.

Das System kombiniert drei voneinander zunächst unabhängige Informationsquellen:

1. **Private Communication**  
   tatsächliches beobachtbares Kommunikationsverhalten aus langfristigen privaten Textnachrichten

2. **Self-Report**  
   freie Selbsteinschätzungen, Nutzerfeedback und subjektive Beschreibungen eigener Erfahrungen

3. **Standardized Questionnaires**  
   etablierte psychometrische Fragebögen, insbesondere zu Big Five und später ausgewählten Beziehungsdimensionen

Aus diesen Ebenen entsteht ein **transparentes, zeit-, personen- und kontextsensitives persönliches Verhaltensmodell**.

Die Anwendung soll nicht behaupten, aus einzelnen Nachrichten die „wahre Persönlichkeit“ eines Menschen erkennen zu können.

Sie soll vielmehr große Mengen longitudinaler Kommunikation strukturieren, wiederkehrende Muster identifizieren, Gegenbeispiele berücksichtigen, Veränderungen über Zeit sichtbar machen und psychologische Interpretationen mit expliziter Unsicherheit anbieten.

---

# 2. Kernfrage des Projekts

> Wie lassen sich Jahre natürlicher privater Kommunikation so analysieren, dass daraus nachvollziehbare und empirisch prüfbare Aussagen über Kommunikationsverhalten, stabile Persönlichkeitsmerkmale und beziehungsspezifische Muster entstehen?

Das langfristige Produkt ist daher **kein WhatsApp-Persönlichkeitstest**.

Das eigentliche Produkt ist ein:

> **Personal Behavioral Model**

Big Five, Relationship Analysis, Self-Report-Vergleich und Chatbot sind unterschiedliche Zugänge zu diesem Modell.

---

# 3. Produktversprechen

Der Nutzer soll nicht nur erfahren:

> „Deine Agreeableness beträgt 71.“

Sondern verstehen können:

> Warum kommt das System zu dieser Einschätzung?

Jede relevante Interpretation muss rückwärts nachvollziehbar sein:

**Psychometric inference  
→ behavioral pattern  
→ recurring situations  
→ individual events  
→ original messages**

Das Produkt soll deshalb stärker einem **persönlichen Analyseinstrument** als einem klassischen Persönlichkeitstest ähneln.

---

# 4. Grundprinzipien

## 4.1 Evidence before interpretation

Das System beobachtet zunächst Verhalten.

Psychologische Interpretation erfolgt erst auf höheren Ebenen.

Keine Personality-Kategorie soll bereits bestimmen, wonach in den Rohdaten gesucht wird.

---

## 4.2 Blind analysis before self-report integration

Private Communication, Self-Report und standardisierte Fragebögen werden zunächst voneinander getrennt verarbeitet.

Insbesondere darf die Chat-Analyse nicht wissen, dass ein Nutzer sich beispielsweise als:

- konfliktscheu,
- hoch neurotisch,
- introvertiert,
- bindungsängstlich

beschrieben hat.

Erst nach unabhängiger Analyse werden die Ergebnisse verglichen.

Damit soll Confirmation Bias systematisch reduziert werden.

---

## 4.3 Observation ≠ interpretation

Die Architektur unterscheidet mindestens:

1. Rohdaten
2. beobachtbare Merkmale
3. pragmatische Interpretation
4. kommunikatives Ereignis
5. wiederkehrendes Verhalten
6. psychologische Interpretation

Diese Ebenen dürfen nicht miteinander vermischt werden.

---

## 4.4 Uncertainty is information

Unsicherheit wird nicht versteckt.

Analysen dürfen Ergebnisse liefern wie:

- hohe Sicherheit,
- moderate Evidenz,
- widersprüchliche Evidenz,
- stark kontextabhängig,
- nicht genügend Daten,
- keine robuste Aussage möglich.

Eine unsichere Analyse ist einem selbstsicheren falschen Urteil vorzuziehen.

---

## 4.5 Search for counterevidence

Für erkannte Muster muss aktiv nach Gegenbeispielen und konkurrierenden Erklärungen gesucht werden.

Beispiel:

**Hypothese A:** Konfliktvermeidung

wird parallel geprüft gegen:

**Hypothese B:** direkte Konfrontation

und:

**Hypothese C:** stark kontextabhängiges Verhalten

Das System soll Hypothesen falsifizieren können.

---

## 4.6 Context matters

Persönliches Verhalten wird nicht als vollständig situationsunabhängig behandelt.

Das System unterscheidet unter anderem:

- Person
- Beziehung
- Beziehungstyp
- Kommunikationssituation
- Zeitraum
- Konflikttyp
- soziale Rolle

Zentrale Frage:

> **Wer bin ich mit wem – und unter welchen Bedingungen?**

---

## 4.7 Longitudinal by design

Zeit ist eine primäre Analysedimension.

Das System soll Veränderungen über:

- Monate,
- Jahre,
- Beziehungen,
- Lebensphasen

abbilden können.

Dabei wird zwischen stabilen Persönlichkeitsmerkmalen und veränderlichem beobachtetem Verhalten unterschieden.

---

## 4.8 User correction without score manipulation

Nutzer dürfen Fehlinterpretationen korrigieren.

Beispielsweise:

> „Das war ironisch.“

Diese Korrektur verändert die zugrunde liegende Ereignisinterpretation.

Sie darf nicht unmittelbar bedeuten:

> „Big-Five-Wert manuell verändern.“

Höhere Scores werden stattdessen aus den korrigierten unteren Ebenen neu berechnet.

---

## 4.9 No clinical diagnosis

Das Produkt ist ausdrücklich nicht klinisch.

Keine Diagnosen.

Keine Pathologisierung.

Keine Aussagen wie:

- „Du hast eine Persönlichkeitsstörung.“
- „Du bist toxisch.“
- „Du hast Bindungsstörung X.“

Beziehungsmerkmale werden zunächst bevorzugt dimensional beschrieben.

---

# 5. Die drei Datenquellen

## 5.1 Private Communication

Initiale Quelle:

**WhatsApp `.txt`-Exporte ohne Medien.**

Analysierbare Informationen umfassen unter anderem:

- Nachrichtentext
- Absender
- Zeitstempel
- zeitliche Sequenzen
- Gesprächsinitiierung
- Antworten
- Antwortlatenzen
- Gesprächsabbrüche
- Reparaturversuche
- Fragen
- Selbstoffenbarung
- emotionale Kommunikation
- Konflikte
- Unterstützung
- Humor
- Ironie/Sarkasmus
- Grenzsetzung
- Planung
- kommunikative Reziprozität

Medieninhalte sind zunächst ausdrücklich **out of scope**.

---

## 5.2 Self-Report

Self-Report umfasst freie Angaben des Nutzers.

Beispiele:

- „Ich halte mich für konfliktscheu.“
- „Ich fühle mich in Beziehungen schnell zurückgewiesen.“
- „Mit meiner Familie bin ich anders.“
- Nutzerkommentare zu erkannten Patterns
- Bewertung einzelner Situationen
- persönliche Kontextinformationen

Self-Reports sind subjektive Daten und werden als solche gespeichert.

Sie gelten nicht automatisch als Ground Truth für beobachtbares Verhalten.

---

## 5.3 Standardized Questionnaires

Standardisierte Fragebögen bilden einen separaten psychometrischen Messkanal.

Initialer Schwerpunkt:

**Big Five**

Später mögliche zusätzliche Dimensionen:

- Bindungsangst
- Bindungsvermeidung
- Interpersonal Style
- Rejection Sensitivity
- weitere wissenschaftlich begründbare Konstrukte

Die konkrete Wahl der Instrumente wird Teil der Research-Phase.

---

# 6. Kernarchitektur

```text
PRIVATE COMMUNICATION
        │
        ▼
RAW MESSAGE LAYER
        │
        ▼
EVENT / CONTEXT ENGINE
        │
        ▼
PRAGMATIC INTERPRETATION
        │
        ▼
BEHAVIORAL GRAPH
        │
        ▼
PATTERN ENGINE
        │
        ├───────────────┐
        │               │
        ▼               ▼
 TRAIT MODEL      RELATIONAL MODEL
        │               │
        └───────┬───────┘
                │
                ▼
        INTEGRATION ENGINE
          ▲             ▲
          │             │
     SELF-REPORT    QUESTIONNAIRES
                │
                ▼
          PERSONAL MODEL
                │
                ▼
         USER EXPERIENCE
```

---

# 7. Evidence Graph

Das Herzstück des Produkts ist nicht das LLM.

Das Herzstück ist der **Evidence / Behavioral Graph**.

Er verbindet:

- Nachrichten
- Situationen
- Personen
- Beziehungen
- Zeit
- kommunikative Ereignisse
- Verhaltensmuster
- psychometrische Interpretationen

Beispiel:

```text
Agreeableness estimate
        ↓
Conflict de-escalation
        ↓
Recurring behavioral pattern
        ↓
73 relevant situations
        ↓
Specific conversations
        ↓
Original messages
```

Jede höhere Interpretation muss auf darunterliegende Evidenz verweisen können.

---

# 8. Situationsmodell

Die grundlegende Analyseeinheit ist nicht die einzelne Nachricht.

Sie ist eine:

> **Social / Conversational Event**

Beispiele:

- Verabredung
- Konflikt
- Kritik
- Unterstützung
- Rückzug
- Reparaturversuch
- Versöhnung
- spielerisches Necken
- Selbstoffenbarung
- Grenzsetzung
- Bitte
- Zurückweisung

Situationen dürfen:

- mehrere Nachrichten enthalten,
- über längere Zeiträume reichen,
- Unterereignisse besitzen,
- auf frühere Situationen verweisen,
- später wieder aufgenommen werden.

Daraus entsteht keine bloße Timeline, sondern ein **Event Graph**.

---

# 9. Pragmatic Interpretation

Das System darf Sprache nicht ausschließlich wörtlich interpretieren.

Für Äußerungen werden gegebenenfalls mehrere Interpretationen gespeichert.

Beispiel:

```text
literal                  0.06
sarcastic                0.67
playful teasing          0.19
ambiguous                0.08
```

Berücksichtigt werden können:

- Gesprächskontext
- vorherige Nachrichten
- spätere Reaktionen
- Emojis
- individueller Sprachgebrauch
- Beziehung zwischen den Beteiligten
- ähnliche historische Situationen

Ironie und Sarkasmus werden grundsätzlich probabilistisch behandelt.

---

# 10. Zwei zeitliche Analysemodi

Langfristig sollen zwei Interpretationsmodi unterschieden werden.

## Prospektive Interpretation

Welche Bedeutung war zu diesem Zeitpunkt aufgrund der bis dahin vorhandenen Kommunikation wahrscheinlich?

## Retrospektive Interpretation

Wie verändert späterer Gesprächskontext die Interpretation?

Dadurch soll verhindert werden, dass spätere Informationen unbemerkt in frühere Zustände hineininterpretiert werden.

---

# 11. Behavioral Model

Aus Ereignissen entstehen messbare Verhaltensdimensionen.

Der endgültige Katalog ist noch offen.

Mögliche erste Bereiche:

### Interaction

- Gesprächsinitiierung
- Responsivität
- Gesprächserhaltung
- Reziprozität

### Conflict

- Konfliktinitiierung
- direkte Konfrontation
- Konfliktvermeidung
- Deeskalation
- Rückzug
- Reparaturinitiierung

### Emotional communication

- Selbstoffenbarung
- emotionale Intensität
- Unterstützung
- Perspektivübernahme
- Reassurance Seeking

### Boundaries

- direkte Grenzsetzung
- indirekte Grenzsetzung
- Nachgeben
- Forderungen
- Zurückweisung

### Communication style

- Direktheit
- sprachliche Abschwächung
- Humor
- Sarkasmus
- Fragen
- Erklärungen
- Rechtfertigungen

Der initiale Katalog soll überschaubar bleiben und wissenschaftlich beziehungsweise operational nachvollziehbar definiert werden.

---

# 12. Pattern Engine

Ein einzelnes Ereignis ist kein Persönlichkeitsmerkmal.

Patterns entstehen durch Wiederholung.

Die Pattern Engine untersucht unter anderem:

### Frequency

Wie häufig tritt ein Verhalten auf?

### Replication

Tritt es in mehreren unabhängigen Situationen auf?

### Cross-person consistency

Tritt es gegenüber mehreren Personen auf?

### Relationship specificity

Ist es auf bestimmte Beziehungen beschränkt?

### Context specificity

Tritt es nur in bestimmten Situationen auf?

### Temporal stability

Bleibt es über längere Zeit stabil?

### Change

Verändert es sich systematisch?

### Counterevidence

Wie viele relevante Situationen widersprechen der Hypothese?

---

# 13. Personality Model

Big Five bildet eine höhere Interpretationsschicht.

Ziel ist nicht:

> LLM liest Text → Big-Five-Wert.

Stattdessen:

```text
Communication
    ↓
Events
    ↓
Behavioral dimensions
    ↓
Repeated patterns
    ↓
Psychometric model
    ↓
Big Five estimate
```

Der Score muss abhängig sein von:

- Evidenzmenge
- Evidenzqualität
- Kontextbreite
- zeitlicher Stabilität
- konkurrierender Evidenz
- Modellunsicherheit

---

# 14. Relationship Model

Beziehungsmuster werden zunächst dimensional beschrieben.

Beispiele:

- Nähe-Suche
- Autonomie
- Reassurance Seeking
- Konfliktvermeidung
- Konfliktreparatur
- Selbstoffenbarung
- Direktheit
- Grenzsetzung
- Responsivität

Klassische Attachment-Kategorien können später höchstens als vorsichtige interpretative Referenz dienen.

Sie bilden nicht die primäre Datenstruktur.

---

# 15. Integration Layer

Die drei Datenquellen werden erst nach unabhängiger Verarbeitung miteinander verglichen.

Mögliche Ergebnisse:

### Agreement

Self-Report, Fragebogen und Kommunikation zeigen dasselbe Muster.

### Partial agreement

Muster zeigt sich nur in bestimmten Beziehungen.

### Discrepancy

Self-Report und Kommunikation widersprechen sich.

### Missing evidence

Eine Dimension kann aus Kommunikationsdaten nicht sinnvoll beurteilt werden.

Diese Diskrepanzen sind selbst Teil des Produkts.

---

# 16. Personal Model

Langfristig entsteht ein Modell, das unterscheidet zwischen:

```text
GENERAL SELF
     │
     ├── Romantic relationships
     ├── Friendships
     ├── Family
     ├── Professional communication
     │
     └── Individual relationships
```

Das Modell umfasst zusätzlich eine Zeitdimension:

```text
Past
  ↓
Development
  ↓
Current behavioral profile
```

---

# 17. Chatbot / Ask My Data

Ein Chatbot gehört ausdrücklich zur langfristigen Produktvision.

Er soll jedoch **nicht selbstständig Persönlichkeit interpretieren**, sondern als Conversational Interface auf das bestehende Personal Model zugreifen.

Beispiel:

> „Wie reagiere ich normalerweise auf Kritik?“

Der Ablauf:

```text
Question
   ↓
Intent
   ↓
Behavioral Graph Query
   ↓
Relevant patterns
   ↓
Relevant events
   ↓
Evidence
   ↓
Generated answer
```

Der Chatbot soll:

- Evidenz nennen,
- Unsicherheit ausdrücken,
- widersprechen können,
- alternative Interpretationen nennen,
- auf konkrete Situationen verweisen,
- „weiß ich nicht“ sagen können.

Er ist **Query Interface**, nicht Orakel.

---

# 18. Local-first Architecture

Private Kommunikation wird grundsätzlich lokal verarbeitet.

Ziel:

> **Raw private communication does not need to leave the user's device.**

Kernfunktionen sollen ohne Cloud-Verarbeitung funktionieren.

Dazu gehören langfristig:

- Import
- Parsing
- lokale Datenbank
- Embeddings
- Event Detection
- Pattern Detection
- Personal Model
- Chatbot Retrieval
- soweit technisch sinnvoll lokale LLM-Inferenz

Cloud-Komponenten dürfen später ergänzt werden, dürfen aber nicht Voraussetzung für die Kernanalyse sein.

---

# 19. Datenschutzprinzip

Private Kommunikation enthält Daten:

- des Nutzers,
- seiner Gesprächspartner,
- eventuell weiterer erwähnter Personen.

Deshalb gilt:

> Die Einwilligung des Nutzers zur App-Nutzung ist nicht automatisch eine Einwilligung aller Gesprächspartner zur Weiterverarbeitung ihrer Daten durch den Anbieter.

Local-first dient daher nicht nur Marketing, sondern der strukturellen Datenminimierung.

---

# 20. Research Mode

Produktnutzung und Forschungsbeteiligung sind strikt getrennt.

Normale Nutzung:

```text
Private chats
    ↓
Device
    ↓
Local analysis
    ↓
Result

Provider receives no raw conversation.
```

Forschung ist optional.

Mögliche getrennte Opt-ins:

### A. Technical telemetry

Beispielsweise:

- Geräteklasse
- Parser-Erfolgsrate
- Analysezeit
- Fehler
- Modellversion
- Confidence-Verteilungen

Keine Nachrichteninhalte.

### B. Behavioral research donation

Beispielsweise:

- Behavioral Feature Vectors
- Modell-Confidence
- Fragebogenergebnisse
- Nutzerbewertungen

ohne komplette Chatverläufe.

### C. Explicit conversation donation

Ein Nutzer kann gezielt einzelne ausgewählte Gesprächssituationen für Forschungszwecke freigeben.

Keine automatische Übertragung vollständiger Chatarchive.

### D. Validation studies

Separate freiwillige Teilnahme an wissenschaftlicher Evaluation.

---

# 21. Forschungsziel

Langfristig soll ein eigener empirischer Datensatz entstehen, mit dem untersucht werden kann:

- Welche Kommunikationsmerkmale sagen Big-Five-Dimensionen vorher?
- Welche Merkmale sind situationsübergreifend stabil?
- Welche Muster sind stark beziehungsspezifisch?
- Wie zuverlässig ist Event Segmentation?
- Wie zuverlässig funktioniert Pragmatic Interpretation?
- Wie gut wird Sarkasmus erkannt?
- Wie verändert Nutzerfeedback die Genauigkeit?
- Wo liegen systematische Modellfehler?
- Welche psychologischen Konstrukte lassen sich aus privaten Chats überhaupt nicht zuverlässig ableiten?

Das Projekt soll ausdrücklich auch negative Ergebnisse zulassen.

---

# 22. Validierungsprinzip

Jede Ebene wird separat evaluiert.

```text
RAW PARSING
    ↓
korrekt?

EVENT SEGMENTATION
    ↓
korrekt?

PRAGMATIC INTERPRETATION
    ↓
korrekt?

BEHAVIORAL CLASSIFICATION
    ↓
korrekt?

PATTERN AGGREGATION
    ↓
robust?

PSYCHOMETRIC INFERENCE
    ↓
valide?
```

Dadurch können Fehler lokalisiert werden.

---

# 23. Nutzerfeedback / Active Learning

Nutzer können unsichere Analysen korrigieren.

Beispiele:

> ernst  
> ironisch  
> spielerisch  
> passiv-aggressiv  
> unklar

Das System darf daraus personenspezifische Kommunikationsmuster lernen.

Dabei wird dem Nutzer nicht gezeigt, welcher Personality-Score durch die Antwort möglicherweise beeinflusst wird.

Damit soll strategisches Antworten reduziert werden.

---

# 24. Langfristige User Experience

Das Produkt soll mehrere Zugänge zum selben Personal Model bieten.

## Personality

Big Five und weitere validierte Dimensionen

## Relationships

Vergleich unterschiedlicher Beziehungen und Beziehungstypen

## Patterns

automatisch identifizierte wiederkehrende Verhaltensmuster

## Timeline

Veränderung über Jahre

## People

Vergleich des eigenen Verhaltens gegenüber unterschiedlichen Personen

## Evidence

konkrete zugrunde liegende Kommunikationsereignisse

## Ask My Data

dialogbasierte Exploration

---

# 25. Beispiel für ein finales Insight

Nicht:

> „Du bist konfliktscheu.“

Sondern:

> **Conflict avoidance appears relationship-specific.**
>
> In 23 analysierten romantischen Konflikten wurde in 18 Fällen zunächst eine direkte Konfrontation vermieden.
>
> In Freundschaften trat dasselbe Verhalten nur in 4 von 19 vergleichbaren Situationen auf.
>
> Evidenz über 6,2 Jahre.
>
> Confidence: hoch.

Der Nutzer kann anschließend die zugrunde liegenden Situationen öffnen.

---

# 26. Technische Repository-Grundsätze

Das Projekt startet als **Monorepository**.

Vorgesehene Grundstruktur:

```text
/
├── docs/
│   ├── PROJECT_CHARTER.md
│   ├── ARCHITECTURE.md
│   ├── PRIVACY.md
│   ├── RESEARCH.md
│   └── DECISIONS.md
│
├── apps/
│   ├── prototype/
│   └── mobile/
│
├── packages/
│   ├── whatsapp-parser/
│   ├── event-engine/
│   ├── pragmatic-engine/
│   ├── behavioral-model/
│   ├── pattern-engine/
│   ├── psychometrics/
│   └── personal-model/
│
├── tests/
│   └── synthetic-fixtures/
│
├── local-data/
│
└── README.md
```

`local-data/` wird vollständig aus Git ausgeschlossen.

---

# 27. Datenregel für das Repository

**Keine echten privaten Chats werden committed.**

Nicht:

- Entwicklerchats
- Nutzerchats
- Forschungsdaten
- personenbezogene Testdatensätze

Automatisierte Tests arbeiten bevorzugt mit:

- synthetischen Chats,
- kontrollierten Fixtures,
- bewusst konstruierten Grenzfällen.

---

# 28. Entwicklungsroadmap

## Phase 0 — Foundation

### V0.1 WhatsApp Parser

Zuverlässige lokale Rekonstruktion von:

- Nachrichten
- Personen
- Zeit
- Metadaten
- Systemereignissen

Keine psychologische Analyse.

### V0.2 Event Segmentation

Nachrichten werden zu sinnvollen Gesprächssituationen gruppiert.

### V0.3 Pragmatic Annotation

Kommunikative Bedeutung, mögliche Ironie, Intention und Unsicherheit werden modelliert.

### V0.4 Behavioral Engine

Definition und Extraktion beobachtbarer Kommunikationsdimensionen.

### V0.5 Pattern Engine

Wiederholung, Kontext, Beziehungen, Zeit und Gegenbeweise.

---

## Phase 1 — Psychological Modeling

### V0.6 Questionnaire Layer

Standardisierte Fragebögen unabhängig integrieren.

### V0.7 Self-Report Layer

Subjektive Nutzerperspektive strukturiert hinzufügen.

### V0.8 Integration Engine

Vergleich von:

- observed behavior,
- self-report,
- psychometrics.

### V0.9 Initial Big Five Model

Erste vorsichtige psychometrische Ableitung aus Behavioral Patterns.

---

## Phase 2 — Personal Intelligence

### V1.x Relationship Model

Personen- und beziehungsspezifische Verhaltensprofile.

### V1.x Timeline

Longitudinale Entwicklung.

### V1.x User Correction / Active Learning

Persönliches Pragmatikmodell.

### V1.x Ask My Data

Chatbot-Interface über dem Evidence Graph.

---

## Phase 3 — Validation

- menschliche Annotation
- psychometrische Validierung
- Test-Retest
- Cross-Relationship Validation
- Confidence Calibration
- Fehleranalyse
- Bias Evaluation

---

## Phase 4 — Mobile Product

Native beziehungsweise plattformübergreifende mobile Anwendung.

Ziele:

- lokale Verarbeitung
- verschlüsselte lokale Speicherung
- effiziente On-Device-Inferenz
- einfache WhatsApp-Importstrecke
- Consumer UX

---

## Phase 5 — Research Platform

Freiwillige:

- Telemetrie
- Feature Donation
- Fragebogendaten
- Human Annotation
- ausgewählte Conversation Samples

Ziel ist die langfristige empirische Verbesserung des Systems.

---

# 29. Was ausdrücklich nicht Teil der ersten Entwicklungsphase ist

Nicht V0.x:

- Medienanalyse
- Audioanalyse
- Bildanalyse
- Videoanalyse
- klinische Diagnostik
- Paartherapie
- autonome Beziehungsempfehlungen
- Social Network
- öffentliche Profile
- Matchmaking
- Überwachung laufender Nachrichten
- automatische Live-Analyse fremder Messenger
- vollständiger Cloud-Upload privater Kommunikation

---

# 30. Zentrale Forschungsrisiken

Das Projekt geht ausdrücklich davon aus, dass mehrere Annahmen falsch sein könnten.

Zu prüfen sind insbesondere:

1. Wie zuverlässig lassen sich soziale Situationen aus Text rekonstruieren?
2. Wie stark zerstören fehlende Offline-Kontexte die Interpretierbarkeit?
3. Wie zuverlässig können Ironie und Sarkasmus erkannt werden?
4. Welche Behavioral Features lassen sich tatsächlich reproduzierbar messen?
5. Wie viel Persönlichkeit zeigt sich überhaupt in Messenger-Kommunikation?
6. Wie stark unterscheidet sich digitale Kommunikation vom Offline-Verhalten?
7. Wie stabil sind Ergebnisse zwischen unterschiedlichen Beziehungen?
8. Wie stark verzerren kulturelle und individuelle Sprachstile die Modelle?
9. Welche Big-Five-Dimensionen lassen sich gut beziehungsweise schlecht ableiten?
10. Welche Beziehungskonstrukte sind empirisch überhaupt vertretbar?

Diese Fragen sollen durch die Architektur untersucht und nicht durch Marketingbehauptungen übersprungen werden.

---

# 31. Produktethik

Das System soll Menschen beim Verstehen ihres Verhaltens unterstützen.

Es soll keine Autorität über ihre Identität beanspruchen.

Grundsatz:

> **Evidence, not verdicts.**

Ein Nutzer bleibt die interpretierende Instanz über sein eigenes Leben.

Das System liefert:

- Struktur,
- Muster,
- Vergleiche,
- Evidenz,
- Wahrscheinlichkeiten,
- mögliche Interpretationen.

Keine endgültigen Urteile.

---

# 32. Zentrale strategische Entscheidung

Das Projekt wird **nicht von Big Five aus rückwärts gebaut**.

Es wird von beobachtbarer Kommunikation aufwärts gebaut.

```text
Messages
   ↓
Events
   ↓
Behavior
   ↓
Patterns
   ↓
Personal Model
   ↓
Psychological Interpretation
```

Dadurch bleibt die zugrunde liegende Plattform auch dann wertvoll, wenn einzelne psychometrische Hypothesen später verworfen werden.

---

# 33. Kern-IP

Die langfristig wichtigste proprietäre Komponente ist nicht ein einzelnes Foundation Model.

Die Kern-IP soll entstehen aus:

1. Event Reconstruction
2. Pragmatic Interpretation
3. Behavioral Ontology
4. Evidence Graph
5. Pattern Detection
6. Context-sensitive aggregation
7. psychometrischer Kalibrierung
8. longitudinalen Vergleichsverfahren
9. validierten Forschungsdaten
10. personalisierter Pragmatik

Foundation Models sollen austauschbare technische Komponenten bleiben.

---

# 34. Definition of Success

Das Projekt gilt nicht als erfolgreich, wenn es lediglich überzeugende Persönlichkeitstexte erzeugt.

Eine frühe Version ist erfolgreich, wenn sie bei realen langen Chatverläufen:

1. Nachrichten zuverlässig importiert,
2. soziale Situationen plausibel rekonstruiert,
3. kommunikative Vorgänge nachvollziehbar beschreibt,
4. Unsicherheit erkennt,
5. relevante Gegenbeispiele findet,
6. wiederkehrende Muster über Zeit und Personen entdeckt,
7. ihre Aussagen auf konkrete Evidenz zurückführen kann.

Erst darauf wird psychometrische Validität aufgebaut.

---

# 35. Leitmotiv

> **Don't ask AI who you are.  
> Let your history show how you behave.**

---

# 36. Status nach PROJECT_CHARTER v0.1

Mit Version 0.1 sind folgende Makroentscheidungen festgelegt:

- Private Communication, Self-Report und Questionnaires sind separate Datenquellen.
- Chat-Analyse erfolgt vor Integration blind gegenüber Self-Report und Fragebogenergebnissen.
- Local-first ist ein Architekturprinzip.
- Rohkommunikation bleibt im normalen Produktmodus lokal.
- Nutzerforschung wird separat und freiwillig gestaltet.
- Analyse erfolgt hierarchisch von Evidenz zu Interpretation.
- Gegenbeweise werden systematisch berücksichtigt.
- Personen-, Beziehungs-, Kontext- und Zeitunterschiede sind zentrale Modellbestandteile.
- Big Five ist eine höhere Interpretationsschicht, nicht Ausgangspunkt.
- Beziehungsmuster werden zunächst dimensional modelliert.
- Nutzerkorrekturen wirken über den Evidence Graph.
- Der Chatbot ist langfristig ein „Ask My Data“-Interface.
- Der Evidence / Behavioral Graph bildet das konzeptionelle Zentrum.
- Das Projekt startet technisch mit dem WhatsApp-Parser V0.1.
- Vor der Implementierung von V0.1 folgen technische Architektur und genaue V0.1-Spezifikation.

---

## Nächste kanonische Dokumente

1. `ARCHITECTURE_v0.1.md`
2. `PRIVACY_v0.1.md`
3. `RESEARCH_v0.1.md`
4. `DECISIONS.md`
5. `V0.1_WHATSAPP_PARSER_SPEC.md`

**PROJECT_CHARTER v0.1 ist ab diesem Stand die übergeordnete Referenz.**