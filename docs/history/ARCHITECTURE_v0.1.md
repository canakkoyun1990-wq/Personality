# ARCHITECTURE v0.1

**Projekt:** Longitudinal Behavioral Modeling from Private Communication  
**Version:** 0.1  
**Stand:** 18. August 2026  
**Status:** Kanonische technische Architekturgrundlage  
**Übergeordnete Referenz:** `PROJECT_CHARTER v0.1`

---

# 1. Zweck dieses Dokuments

Dieses Dokument übersetzt die Produkt- und Forschungsprinzipien der `PROJECT_CHARTER v0.1` in technische Architekturentscheidungen.

Es legt fest:

- welche Systemschichten existieren,
- welche Schicht welche Verantwortung besitzt,
- welche Daten eine Schicht konsumieren und erzeugen darf,
- wie Provenienz und Evidenz erhalten bleiben,
- wie Local-first technisch durchgesetzt wird,
- wie Blindheit zwischen Private Communication, Self-Report und Questionnaires erhalten bleibt,
- wie Korrekturen und Modellversionen behandelt werden,
- welche Teile für V0.1 tatsächlich implementiert werden,
- welche Entscheidungen ausdrücklich auf spätere Spezifikationen verschoben werden.

Dieses Dokument definiert **noch nicht** die genaue WhatsApp-Grammatik. Diese folgt in `V0.1_WHATSAPP_PARSER_SPEC.md`.

---

# 2. Architekturziel

Das System wird als **local-first, modularer Analyse-Stack mit nachvollziehbarer Evidenzkette** gebaut.

Die grundlegende Richtung ist strikt aufwärts:

```text
Source data
   ↓
Canonical records
   ↓
Conversational events
   ↓
Pragmatic interpretations
   ↓
Behavioral observations
   ↓
Patterns
   ↓
Psychological / relational models
   ↓
Integrated personal model
   ↓
User-facing explanations
```

Eine höhere Schicht darf ihre eigenen Annahmen nicht in eine niedrigere Schicht zurückschreiben.

---

# 3. Leitende Architekturprinzipien

## 3.1 Local-first by default

Private Kommunikation wird im normalen Produktmodus lokal importiert, gespeichert und analysiert.

Kein Kernmodul darf voraussetzen, dass Rohkommunikation an einen Server übertragen wird.

Cloud-Funktionen müssen später additive Adapter bleiben.

---

## 3.2 Lossless before intelligent

Die erste technische Pflicht besteht darin, Kommunikationsdaten möglichst verlustarm und nachvollziehbar zu rekonstruieren.

Der Parser interpretiert keine Persönlichkeit und möglichst wenig Pragmatik.

Wenn Daten nicht sicher verstanden werden, wird Unsicherheit strukturiert gespeichert statt stillschweigend geraten.

---

## 3.3 Provenance everywhere

Jedes abgeleitete Objekt muss auf seine Eingabedaten und die erzeugende Version zurückgeführt werden können.

Mindestens werden langfristig gespeichert:

- Quellobjekt(e),
- Erzeugungszeitpunkt,
- erzeugendes Modul,
- Modul-/Modellversion,
- Schema-Version,
- Confidence bzw. Unsicherheitsstatus, sofern anwendbar.

---

## 3.4 Immutable evidence, versioned derivations

Importierte Evidenz wird nicht durch spätere Interpretationen überschrieben.

Automatische Ableitungen werden versioniert.

Nutzerkorrekturen werden als zusätzliche Korrektur-/Override-Objekte gespeichert und verändern nicht rückwirkend die ursprüngliche Rohrepräsentation.

---

## 3.5 One-way dependencies

Die Verarbeitungsschichten besitzen gerichtete Abhängigkeiten.

Insbesondere dürfen Private-Communication-Module keinen Zugriff auf Self-Report- oder Questionnaire-Ergebnisse erhalten, solange die Integrationsebene nicht erreicht ist.

Blindheit ist damit keine UI-Konvention, sondern eine Modulgrenze.

---

## 3.6 Determinism where possible

Deterministische Komponenten, insbesondere Parsing und Normalisierung, sollen bei gleicher Eingabe, gleicher Konfiguration und gleicher Version dasselbe Ergebnis erzeugen.

Nichtdeterministische Modellkomponenten müssen ihre Version und relevanten Inferenzparameter protokollieren.

---

## 3.7 Replaceable model components

Foundation Models, Embedding-Modelle und Klassifikatoren werden über klar definierte Schnittstellen angesprochen.

Kein Kern-Datenmodell darf an einen bestimmten Modellanbieter gebunden sein.

---

## 3.8 Structured uncertainty

Unsicherheit ist Bestandteil des Schemas.

Nicht verstanden, mehrdeutig, teilweise rekonstruiert und widersprüchlich sind gültige Zustände und keine Fehler, die verborgen werden sollen.

---

# 4. Systemkontext

```text
                         ┌──────────────────────┐
                         │  Standardized        │
                         │  Questionnaires      │
                         └──────────┬───────────┘
                                    │
                                    ▼
┌──────────────┐          ┌──────────────────────┐
│ WhatsApp TXT │          │ Questionnaire Store  │
└──────┬───────┘          └──────────┬───────────┘
       │                             │
       ▼                             │
┌──────────────────┐                │
│ Import / Parser  │                │
└────────┬─────────┘                │
         ▼                          │
┌──────────────────┐      ┌────────▼─────────────┐
│ Canonical Comm.  │      │ Self-Report Store   │
│ Records          │      └────────┬─────────────┘
└────────┬─────────┘               │
         ▼                         │
┌──────────────────┐               │
│ Event Engine     │               │
└────────┬─────────┘               │
         ▼                         │
┌──────────────────┐               │
│ Pragmatic Engine │               │
└────────┬─────────┘               │
         ▼                         │
┌──────────────────┐               │
│ Behavioral Model │               │
└────────┬─────────┘               │
         ▼                         │
┌──────────────────┐               │
│ Pattern Engine   │               │
└────────┬─────────┘               │
         ├───────────────┐         │
         ▼               ▼         │
┌───────────────┐ ┌──────────────┐ │
│ Trait Model   │ │ Relational   │ │
│               │ │ Model        │ │
└───────┬───────┘ └──────┬───────┘ │
        └──────────┬──────┘         │
                   ▼                ▼
             ┌─────────────────────────┐
             │ Integration Engine      │
             └────────────┬────────────┘
                          ▼
             ┌─────────────────────────┐
             │ Personal Model          │
             └────────────┬────────────┘
                          ▼
             ┌─────────────────────────┐
             │ Evidence Query API      │
             └────────────┬────────────┘
                          ▼
             ┌─────────────────────────┐
             │ UI / Ask My Data        │
             └─────────────────────────┘
```

---

# 5. Architekturform

Das Projekt startet als **modularer Monolith in einem Monorepository**.

Das bedeutet:

- ein Repository,
- getrennte Packages mit expliziten Verantwortlichkeiten,
- gemeinsame Schemas und Tests,
- keine Microservices in V0.x,
- keine verteilte Infrastruktur als Voraussetzung,
- lokale In-Process-Kommunikation zwischen Modulen, solange keine technische Notwendigkeit für Prozessgrenzen entsteht.

Diese Form minimiert frühen Infrastrukturaufwand und erhält dennoch klare Modulgrenzen.

---

# 6. Primäre Systemschichten

## 6.1 Source / Import Layer

Verantwortung:

- lokale Quelldateien entgegennehmen,
- Import-Metadaten erfassen,
- Dateiformat erkennen,
- Daten an den passenden Adapter weitergeben.

V0.1 enthält ausschließlich den WhatsApp-TXT-Adapter.

Diese Schicht interpretiert keine psychologischen Inhalte.

---

## 6.2 Canonical Communication Layer

Verantwortung:

- Messenger-spezifische Formate in ein internes kanonisches Kommunikationsschema überführen,
- Nachrichten, Teilnehmer, Zeitstempel und Systemereignisse trennen,
- Rohrepräsentation und Normalisierung miteinander verknüpfen,
- Parse-Probleme explizit ausgeben.

Diese Schicht ist der **Output von V0.1**.

---

## 6.3 Event Layer

Verantwortung ab V0.2:

- Nachrichten zu Conversational / Social Events gruppieren,
- Event-Grenzen und mögliche Unterereignisse modellieren,
- zeitliche und sequenzielle Zusammenhänge abbilden.

Keine Personality-Inferenz.

---

## 6.4 Pragmatic Layer

Verantwortung ab V0.3:

- mehrere mögliche kommunikative Bedeutungen repräsentieren,
- Ironie, Sarkasmus, Teasing, Ambiguität etc. probabilistisch modellieren,
- prospektive und retrospektive Interpretation unterscheiden.

---

## 6.5 Behavioral Observation Layer

Verantwortung ab V0.4:

- beobachtbare kommunikative Dimensionen aus Events ableiten,
- Verhalten beschreiben, nicht Persönlichkeit etikettieren,
- Beobachtungen mit Evidenz und Unsicherheit verknüpfen.

---

## 6.6 Pattern Layer

Verantwortung ab V0.5:

- Wiederholung,
- zeitliche Stabilität,
- Kontextabhängigkeit,
- Personenabhängigkeit,
- Gegenbeispiele,
- konkurrierende Hypothesen

über viele Behavioral Observations aggregieren.

---

## 6.7 Psychological / Relational Modeling Layer

Verantwortung ab V0.9 beziehungsweise V1.x:

- Patterns vorsichtig auf psychometrische oder relationale Dimensionen abbilden,
- Unsicherheit und Evidenzbreite berücksichtigen,
- keine direkte Rohtext-zu-Trait-Abkürzung zulassen.

---

## 6.8 Integration Layer

Verantwortung:

Erst hier werden die drei unabhängigen Datenkanäle zusammengeführt:

1. observed communication behavior,
2. self-report,
3. standardized questionnaires.

Die Integration erzeugt Übereinstimmung, partielle Übereinstimmung, Diskrepanzen und fehlende Evidenz als explizite Resultate.

---

## 6.9 Personal Model / Query Layer

Verantwortung:

- General Self,
- relationship-type profiles,
- person-specific profiles,
- longitudinal states,
- Evidenzpfade

in einem abfragbaren Modell zusammenführen.

`Ask My Data` greift ausschließlich über diese Query-Schicht auf das Modell zu und erhält keinen unkontrollierten Direktzugriff auf alle Rohdaten.

---

# 7. Canonical Data Model

Die Architektur unterscheidet zwischen **Source Records**, **Canonical Records** und **Derived Records**.

## 7.1 Source Records

Beschreiben die konkrete Importquelle.

Beispiele:

- `SourceFile`
- `ImportRun`
- `SourceSpan`
- `RawRecord`

Sie dienen Provenienz, Reproduzierbarkeit und Debugging.

---

## 7.2 Canonical Records

Messenger-unabhängige Kommunikationsobjekte.

Mindestens vorgesehen:

- `Conversation`
- `Participant`
- `Message`
- `SystemEvent`
- `ParseIssue`

V0.1 darf WhatsApp-spezifische Informationen zusätzlich in namespaced metadata erhalten, solange das kanonische Kernschema davon unabhängig bleibt.

---

## 7.3 Derived Records

Spätere Analyseobjekte.

Vorgesehen:

- `ConversationEvent`
- `PragmaticAnnotation`
- `BehaviorObservation`
- `BehaviorPattern`
- `TraitEstimate`
- `RelationalEstimate`
- `SelfReportEntry`
- `QuestionnaireResult`
- `IntegrationResult`
- `UserCorrection`
- `EvidenceEdge`

---

# 8. Identität und stabile IDs

Alle persistierten Kernobjekte erhalten stabile interne IDs.

Architekturregel:

- IDs sind keine UI-Namen,
- IDs enthalten keine personenbezogenen Klartextdaten,
- IDs müssen lokal eindeutig sein,
- Reimport und Deduplizierung werden explizit behandelt,
- ein Objekt verweist zusätzlich auf seine Provenienz statt seine Herkunft in die ID zu kodieren.

Die genaue Strategie für Message-Fingerprints, Reimport und Deduplizierung wird in `V0.1_WHATSAPP_PARSER_SPEC.md` festgelegt.

---

# 9. Provenienzmodell

Jedes relevante Objekt kann auf seine Entstehung zurückgeführt werden.

Konzeptionell:

```text
Derived object
    │
    ├── produced_by: module + version
    ├── schema_version
    ├── created_at
    ├── confidence / status
    │
    └── evidence_edges[]
             ↓
        lower-level objects
```

Für V0.1 bedeutet dies mindestens:

```text
Message
  → RawRecord
  → SourceSpan
  → SourceFile
  → ImportRun
```

Ein späterer Nutzer muss eine Interpretation bis zur ursprünglichen Nachricht zurückverfolgen können.

---

# 10. Evidence Graph

Der Evidence Graph ist zunächst **ein logisches Datenmodell, keine Festlegung auf eine Graphdatenbank**.

V0.x verwendet bevorzugt lokale relationale Speicherung mit expliziten Kanten.

Beispiel:

```text
EvidenceEdge
- from_id
- from_type
- relation
- to_id
- to_type
- weight? / confidence?
- metadata?
```

Dadurch können später Pfade wie

```text
TraitEstimate
→ BehaviorPattern
→ BehaviorObservation
→ ConversationEvent
→ Message
```

abgefragt werden, ohne früh eine separate Graph-Infrastruktur einzuführen.

Eine Migration zu oder Ergänzung durch eine Graph-Engine bleibt möglich, falls reale Query-Last dies später rechtfertigt.

---

# 11. Speicherung

## 11.1 Primärer lokaler Store

Für V0.x wird ein **lokaler SQLite-basierter Store** als Zielarchitektur verwendet.

Gründe:

- offlinefähig,
- transaktional,
- portabel,
- lokal gut prüfbar,
- geeignet für mobile und Desktop-nahe Architekturen,
- ausreichend für relationale Daten plus explizite Evidence-Edges.

Der Parser selbst bleibt von SQLite entkoppelt und erzeugt strukturierte Objekte über eine definierte Schnittstelle.

---

## 11.2 Storage Ports

Kernlogik spricht nicht direkt mit einer konkreten Datenbankbibliothek.

Stattdessen existieren Interfaces wie konzeptionell:

```text
ConversationRepository
MessageRepository
ImportRepository
EvidenceRepository
CorrectionRepository
```

So können Tests In-Memory-Stores verwenden und spätere Produkte verschlüsselte SQLite-Adapter einsetzen.

---

## 11.3 Verschlüsselung

Produktiv verwendete private Kommunikationsdaten müssen lokal verschlüsselt gespeichert werden.

Die genaue Schlüsselverwaltung ist **nicht Teil von Parser V0.1**, wird aber durch die Storage-Abstraktion vorbereitet.

Ein früher Entwickler-Prototyp darf nur unter klarer Kennzeichnung unverschlüsselte lokale Testdaten verwenden. Reale Chats dürfen niemals in Git oder Test-Fixtures gelangen.

---

# 12. Rohdaten und Normalisierung

Der Parser muss zwei Anforderungen gleichzeitig erfüllen:

1. normalisierte Daten für nachgelagerte Verarbeitung,
2. genügend Rohkontext für Debugging und Evidenzrückführung.

Deshalb wird zwischen mindestens folgenden Repräsentationen unterschieden:

```text
raw source text
      ↓
raw record / source span
      ↓
canonical message or system event
```

Normalisierung darf die Rohrepräsentation nicht zerstören.

Beispiele für mögliche Normalisierung:

- vereinheitlichte Timestamp-Repräsentation,
- Unicode-Normalisierung,
- Trennung von Sender und Body,
- kanonische Zeilenumbrüche.

Was exakt normalisiert wird, entscheidet die Parser-Spezifikation.

---

# 13. Parse Issues als First-Class Data

Fehlerhafte oder unbekannte Eingabe wird nicht still verworfen.

V0.1 führt ein strukturiertes `ParseIssue`-Konzept ein.

Beispiele:

- unbekanntes Datumsformat,
- unklare Record-Grenze,
- fehlender Sender,
- nicht interpretierbare Systemzeile,
- ungültiger Timestamp,
- potenziell kollidierende Records.

Ein Import kann damit erfolgreich sein und gleichzeitig dokumentierte Unsicherheiten enthalten.

---

# 14. Korrekturmodell

Nutzerkorrekturen werden nie durch direktes Editieren automatisch erzeugter höherer Scores implementiert.

Stattdessen:

```text
Original evidence
      ↓
Automatic annotation v1
      ↓
UserCorrection
      ↓
Effective annotation
      ↓
Recomputation of dependent layers
```

Eine Korrektur besitzt mindestens:

- Zielobjekt,
- vorherigen Zustand bzw. Referenz,
- korrigierten Wert,
- Zeitpunkt,
- optionalen Nutzerkommentar,
- Status der nachgelagerten Neuberechnung.

---

# 15. Blindness zwischen Datenkanälen

Die Trennung von Private Communication, Self-Report und Questionnaires wird technisch durch Package- und API-Grenzen erzwungen.

## Communication pipeline darf lesen:

- Communication Source Data,
- Communication-derived records,
- für Pragmatik erlaubten historischen Kommunikationskontext.

## Communication pipeline darf nicht lesen:

- Self-Report-Aussagen,
- Questionnaire-Scores,
- integrierte Trait-Ergebnisse.

## Integration Engine darf lesen:

- Kommunikationsbasierte Ergebnisse,
- Self-Report,
- Questionnaire-Ergebnisse.

Dies verhindert, dass Selbstaussagen unbemerkt die Chat-Analyse vorstrukturieren.

---

# 16. Zeitmodell

Zeit wird ab V0.1 als strukturierte Primärinformation behandelt.

Das System speichert, soweit aus der Quelle rekonstruierbar:

- Original-Timestamp,
- normalisierten Timestamp,
- Zeitzonen-/Lokalinformationsstatus,
- Reihenfolge innerhalb des Exports,
- Importzeitpunkt.

Spätere Analyseobjekte erhalten zusätzlich gültige Zeitbereiche und Modellzeitpunkte.

Prospektive und retrospektive Interpretation werden ab der Pragmatic Layer getrennt repräsentiert und nicht durch Überschreiben derselben Annotation.

---

# 17. Modellversionierung und Reproduzierbarkeit

Jede abgeleitete Analyse wird einer Version zugeordnet.

Mindestens:

```text
schema_version
producer_name
producer_version
model_id?        // falls ML/LLM beteiligt
model_version?   // falls ML/LLM beteiligt
created_at
config_hash?     // falls relevant
```

Damit kann ein späteres Modell dieselben Rohdaten neu analysieren, ohne alte Resultate zu verlieren.

---

# 18. LLM- und ML-Grenze

V0.1 benötigt kein LLM.

Spätere Modellkomponenten werden über Adapter angebunden.

Prinzip:

```text
Domain Engine
    ↓
Model Interface
    ↓
Local Model Adapter | Optional Cloud Adapter | Test Stub
```

Die Domainlogik darf nicht von einem bestimmten Promptformat, Anbieter oder Foundation Model abhängen.

Cloud-Adapter müssen privacy-seitig separat freigeschaltet und dürfen nie stiller Fallback für private Rohkommunikation sein.

---

# 19. Query Architecture

UI und `Ask My Data` sollen langfristig nicht frei über Datenbanktabellen operieren.

Dafür wird eine Evidence Query API vorgesehen.

Beispiele späterer Queries:

- Welche Evidenz stützt Pattern X?
- Welche Gegenbeispiele existieren?
- Wie unterscheidet sich Verhalten gegenüber Person A und B?
- Wie hat sich Pattern X über Zeit verändert?
- Welche Messages liegen einem bestimmten Event zugrunde?
- Welche Aussagen sind wegen geringer Datenmenge unsicher?

Die Query-Schicht liefert strukturierte Ergebnisse plus Evidenzpfade; natürliche Sprache ist lediglich eine Darstellungsform darüber.

---

# 20. Repository-Architektur

Das Monorepository folgt funktionalen Grenzen.

Zielstruktur über mehrere Phasen:

```text
/
├── docs/
│   ├── PROJECT_CHARTER_v0.1.md
│   ├── ARCHITECTURE_v0.1.md
│   ├── PRIVACY_v0.1.md
│   ├── RESEARCH_v0.1.md
│   ├── DECISIONS.md
│   └── specs/
│       └── V0.1_WHATSAPP_PARSER_SPEC.md
│
├── apps/
│   ├── prototype/
│   └── mobile/                 # später
│
├── packages/
│   ├── core-schema/
│   ├── whatsapp-parser/
│   ├── local-store/
│   ├── evidence-graph/
│   ├── event-engine/           # später
│   ├── pragmatic-engine/       # später
│   ├── behavioral-model/       # später
│   ├── pattern-engine/         # später
│   ├── psychometrics/          # später
│   └── personal-model/         # später
│
├── tests/
│   └── synthetic-fixtures/
│
├── local-data/                 # gitignored
├── package.json
├── workspace config
└── README.md
```

Für den ersten Repository-Commit müssen nicht alle späteren Packages als leere Verzeichnisse angelegt werden. Es genügt, die aktive V0.1-Struktur anzulegen und zukünftige Module dokumentiert zu halten.

---

# 21. Technologiebasis für V0.x

Für die erste Implementierungsphase wird eine **TypeScript-basierte Monorepo-Architektur** vorgesehen.

V0.1-Ziele:

- TypeScript im Strict Mode,
- Node-basierte lokale Entwicklungs- und Testumgebung,
- Workspace-Paketmanager,
- Runtime-Schema-Validierung an Package-Grenzen,
- Unit- und Fixture-Tests,
- strukturierte Serialisierung für Debug-/Exportzwecke,
- SQLite-Adapter als lokale Persistenzschicht, sobald Persistenz in den Prototyp integriert wird.

Die konkrete Auswahl und Versionierung einzelner Libraries wird beim Repository-Setup festgelegt und in `DECISIONS.md` dokumentiert.

Warum zunächst TypeScript:

- schneller V0.x-Entwicklungszyklus,
- gemeinsamer Typraum zwischen Parser, Prototyp und späterer UI,
- gute Testbarkeit textbasierter Parser,
- geringer Infrastrukturbedarf,
- keine frühe Bindung an einen ML-Stack.

Python kann später für Forschungs- oder Modellierungsworkflows ergänzt werden, ohne das kanonische Datenmodell zu ersetzen.

---

# 22. Package Dependency Rules

Erlaubte Richtung:

```text
core-schema
   ↑
whatsapp-parser
   ↑
local-store / evidence-graph
   ↑
event-engine
   ↑
pragmatic-engine
   ↑
behavioral-model
   ↑
pattern-engine
   ↑
trait / relational models
   ↑
integration / personal-model
   ↑
apps
```

Wichtige Verbote:

- `core-schema` kennt keine App.
- `whatsapp-parser` kennt keine Personality- oder Questionnaire-Module.
- `event-engine` kennt keine Trait-Scores.
- `behavioral-model` darf nicht von Self-Report abhängen.
- `integration` ist die erste Ebene, die Kommunikationsanalyse und Self-Report/Questionnaires zusammenführt.

Zyklische Package-Abhängigkeiten sind unzulässig.

---

# 23. Testarchitektur

Tests werden schichtenspezifisch aufgebaut.

## V0.1 Parser

- Unit Tests für einzelne Formatregeln,
- Golden Tests für vollständige synthetische Exporte,
- Property-/Invariant-Tests, wo sinnvoll,
- Fehler- und Ambiguitäts-Fixtures,
- Locale-/Formatvarianten,
- Multi-line messages,
- System messages,
- Unicode/Emoji,
- identische oder ungewöhnliche Timestamps,
- bewusst beschädigte Inputs.

## Spätere Schichten

Jede Schicht erhält eigene Evaluation statt nur End-to-End-Bewertung.

Damit kann beispielsweise ein falscher Trait-Output auf Parser-, Event-, Pragmatik-, Behavior- oder Aggregationsebene lokalisiert werden.

---

# 24. Synthetic Fixtures

Repository-Tests verwenden ausschließlich synthetische oder explizit freigegebene künstliche Kommunikationsdaten.

Fixtures sollen absichtlich schwierige Fälle enthalten und nicht nur „schöne“ Beispielchats.

Keine echten privaten Chatverläufe werden in Git committed.

`local-data/` wird vollständig ignoriert.

---

# 25. Observability ohne Content Leakage

Für lokale Entwicklung und spätere Telemetrie werden Logs nach Datenklassen getrennt.

Standardlogs sollen bevorzugt enthalten:

- Import-ID,
- Modulversion,
- Record-Anzahlen,
- Fehlercodes,
- Laufzeiten,
- Confidence-Verteilungen,
- technische Zustände.

Sie sollen standardmäßig **keine vollständigen Nachrichtentexte** enthalten.

Explizites lokales Debug-Logging von Inhalten muss separat aktiviert werden.

---

# 26. Privacy Boundaries

Die Architektur unterscheidet mindestens:

## Local Private Zone

- Rohchats,
- Nachrichten,
- Teilnehmer,
- lokale Analyse,
- persönliche Korrekturen,
- Personal Model.

## Optional Research Export Zone

Nur nach getrenntem Opt-in:

- technische Telemetrie,
- Feature-Vektoren,
- Fragebogendaten,
- ausgewählte Annotationen,
- explizit ausgewählte Gesprächsausschnitte.

Zwischen beiden Zonen existiert kein automatischer Datenfluss.

---

# 27. V0.1 Runtime Flow

Für den ersten funktionsfähigen Parser gilt:

```text
User selects WhatsApp .txt
        ↓
SourceFile metadata + fingerprint
        ↓
Format detection
        ↓
Record boundary reconstruction
        ↓
Record classification
   ┌────┴─────────┐
   ▼              ▼
Message      SystemEvent
   │              │
   └──────┬───────┘
          ▼
Canonical validation
          ↓
ParseIssue collection
          ↓
ImportResult
          ↓
Structured local output / store adapter
```

Kein Schritt in V0.1 erzeugt:

- Conversation Events,
- Pragmatic Labels,
- Behavioral Patterns,
- Big-Five-Scores,
- Relationship Scores.

---

# 28. V0.1 Public Contract

Der WhatsApp-Parser soll als eigenständiges Package verwendbar sein.

Konzeptionelle Schnittstelle:

```text
parseWhatsAppExport(input, options) -> ImportResult
```

`ImportResult` enthält mindestens logisch:

```text
ImportResult
- import metadata
- detected format
- conversation metadata
- participants
- ordered canonical records
- parse issues
- summary statistics
- schema version
- parser version
```

Die genaue Typdefinition folgt in der Parser-Spezifikation.

---

# 29. Nicht-Ziele von ARCHITECTURE v0.1

Dieses Dokument entscheidet noch nicht:

- jede WhatsApp-Datums-/Locale-Grammatik,
- exakte Message-Fingerprint-Algorithmen,
- genaue Systemmessage-Taxonomie,
- Event-Segmentation-Heuristiken,
- LLM-Auswahl,
- Embedding-Modell,
- endgültige Behavioral Ontology,
- konkrete Big-Five-Instrumente,
- Research Consent UX,
- mobile Framework-Entscheidung,
- Produktions-Key-Management.

Diese Punkte werden in nachgelagerten Spezifikationen bzw. ADRs entschieden.

---

# 30. Architekturentscheidungen v0.1

Mit dieser Version gelten folgende Entscheidungen als gesetzt:

1. Das Projekt startet als modularer Monolith im Monorepository.
2. Local-first ist eine technische Systemgrenze, nicht nur ein Produktversprechen.
3. V0.1 besteht ausschließlich aus Import, Parsing, Normalisierung, Provenienz und Parse-Issues.
4. Der Parser erzeugt ein messenger-unabhängiges Canonical Communication Model.
5. Rohrepräsentation und normalisierte Repräsentation bleiben miteinander verknüpft.
6. Höhere Interpretationen dürfen untere Evidenz nicht überschreiben.
7. Nutzerkorrekturen werden als versionierte Overlays gespeichert.
8. Private Communication, Self-Report und Questionnaires bleiben bis zur Integration technisch getrennt.
9. Der Evidence Graph ist zunächst logisch und wird über stabile IDs plus Evidence-Edges modelliert.
10. Für V0.x ist SQLite die lokale Zielpersistenz; die Domainlogik bleibt vom konkreten Adapter entkoppelt.
11. Graphdatenbank und Microservices sind für V0.x ausdrücklich nicht erforderlich.
12. V0.x beginnt mit TypeScript als gemeinsamer Implementierungsbasis.
13. LLMs sind austauschbare spätere Adapter und für V0.1 nicht erforderlich.
14. Jede abgeleitete Ebene wird schema- und producer-versioniert.
15. Parse-Unklarheiten werden als strukturierte Daten erhalten und nicht still verworfen.
16. Tests verwenden synthetische Fixtures; reale private Chats werden nie committed.
17. UI und Ask My Data sollen langfristig über eine kontrollierte Evidence Query API zugreifen.

---

# 31. Konsequenz für die nächste Spezifikation

`V0.1_WHATSAPP_PARSER_SPEC.md` muss nun innerhalb dieser Architektur konkret festlegen:

1. unterstützte WhatsApp-Exportvarianten,
2. Input-Annahmen und Encoding,
3. Record-Boundary-Erkennung,
4. Multi-line-Rekonstruktion,
5. Timestamp-Parsing und Locale-Erkennung,
6. Sender-/Participant-Erkennung,
7. Systemmessage-Behandlung,
8. Canonical Types,
9. RawRecord/SourceSpan-Provenienz,
10. IDs, Fingerprints, Reimport und Deduplizierung,
11. ParseIssue-Taxonomie,
12. deterministische Output-Reihenfolge,
13. ImportResult-Schema,
14. Test-Fixtures und Acceptance Criteria,
15. explizite Nicht-Ziele von V0.1.

---

# 32. Definition of Done für die Architekturphase

`ARCHITECTURE v0.1` ist ausreichend, wenn die Parser-Spezifikation geschrieben werden kann, ohne erneut entscheiden zu müssen:

- ob Rohdaten erhalten bleiben,
- wie Provenienz grundsätzlich funktioniert,
- ob der Parser psychologische Interpretation enthält,
- ob Self-Report in die Chat-Analyse einfließt,
- ob Graphdatenbank oder Cloud erforderlich sind,
- wie Korrekturen grundsätzlich behandelt werden,
- wie Module voneinander getrennt werden,
- welche technische Basis V0.x verwendet.

Diese Bedingungen sind mit Version 0.1 erfüllt.

---

# 33. Nächster Schritt

Als nächstes folgt:

`V0.1_WHATSAPP_PARSER_SPEC.md`

Danach wird das Repository mit genau den für V0.1 erforderlichen Packages, Tests, Tooling-Regeln und Git-Schutzmaßnahmen aufgesetzt.
