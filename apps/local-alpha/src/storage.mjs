import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

function nowIso() {
  return new Date().toISOString();
}

function json(value) {
  return JSON.stringify(value);
}

function parseJson(value, fallback = null) {
  if (typeof value !== "string" || !value.length) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function safeSlug(value) {
  return value.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 96) || "source.txt";
}

function ensureInside(root, target) {
  const rel = relative(resolve(root), resolve(target));
  if (rel.startsWith("..") || rel === "") {
    if (rel === "") return;
    throw new Error("Refusing to write outside local alpha data directory");
  }
}

export class LocalAlphaStore {
  constructor(dataDir) {
    this.dataDir = resolve(dataDir);
    mkdirSync(this.dataDir, { recursive: true });
    this.dbPath = join(this.dataDir, "pbm-alpha.sqlite");
    this.db = new DatabaseSync(this.dbPath);
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.#migrate();
  }

  #migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS chat_imports (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        source_file_id TEXT NOT NULL,
        source_sha256 TEXT NOT NULL,
        source_file_name TEXT,
        source_rel_path TEXT NOT NULL,
        artifact_rel_path TEXT NOT NULL,
        focal_participant_id TEXT NOT NULL,
        counterpart_participant_ids_json TEXT NOT NULL,
        relationship_type TEXT NOT NULL,
        parser_status TEXT NOT NULL,
        parser_version TEXT NOT NULL,
        message_count INTEGER NOT NULL,
        system_event_count INTEGER NOT NULL,
        participant_count INTEGER NOT NULL,
        first_at TEXT,
        last_at TEXT,
        imported_at TEXT NOT NULL,
        UNIQUE(project_id, source_sha256)
      );

      CREATE TABLE IF NOT EXISTS import_participants (
        import_id TEXT NOT NULL REFERENCES chat_imports(id) ON DELETE CASCADE,
        participant_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        participant_key TEXT NOT NULL,
        is_focal INTEGER NOT NULL CHECK (is_focal IN (0, 1)),
        PRIMARY KEY (import_id, participant_id)
      );

      CREATE TABLE IF NOT EXISTS analysis_runs (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        pipeline_version TEXT NOT NULL,
        status TEXT NOT NULL,
        current_stage TEXT,
        blocker_code TEXT,
        blocker_message TEXT,
        error_text TEXT,
        created_at TEXT NOT NULL,
        started_at TEXT,
        completed_at TEXT
      );

      CREATE TABLE IF NOT EXISTS analysis_stages (
        run_id TEXT NOT NULL REFERENCES analysis_runs(id) ON DELETE CASCADE,
        import_id TEXT NOT NULL REFERENCES chat_imports(id) ON DELETE CASCADE,
        stage TEXT NOT NULL,
        status TEXT NOT NULL,
        summary_json TEXT,
        artifact_rel_path TEXT,
        blocker_code TEXT,
        blocker_message TEXT,
        started_at TEXT,
        completed_at TEXT,
        PRIMARY KEY (run_id, import_id, stage)
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS evidence_review_feedback (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        run_id TEXT NOT NULL REFERENCES analysis_runs(id) ON DELETE CASCADE,
        pattern_id TEXT NOT NULL,
        evidence_item_id TEXT NOT NULL,
        feedback_kind TEXT NOT NULL,
        note TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_analysis_runs_project_created
      ON analysis_runs(project_id, created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_evidence_feedback_lookup
      ON evidence_review_feedback(project_id, run_id, pattern_id, evidence_item_id, created_at DESC);
    `);
  }

  close() {
    this.db.close();
  }

  listProjects() {
    const rows = this.db
      .prepare(`
        SELECT
          p.id,
          p.title,
          p.created_at AS createdAt,
          p.updated_at AS updatedAt,
          COUNT(DISTINCT i.id) AS chatCount,
          COALESCE(SUM(i.message_count), 0) AS messageCount,
          MIN(i.first_at) AS firstObservedAt,
          MAX(i.last_at) AS lastObservedAt,
          (
            SELECT ar.status FROM analysis_runs ar
            WHERE ar.project_id = p.id
            ORDER BY ar.created_at DESC LIMIT 1
          ) AS analysisStatus,
          (
            SELECT ar.current_stage FROM analysis_runs ar
            WHERE ar.project_id = p.id
            ORDER BY ar.created_at DESC LIMIT 1
          ) AS analysisStage
        FROM projects p
        LEFT JOIN chat_imports i ON i.project_id = p.id
        GROUP BY p.id
        ORDER BY p.updated_at DESC
      `)
      .all();
    return rows.map((row) => ({
      ...row,
      chatCount: Number(row.chatCount),
      messageCount: Number(row.messageCount),
    }));
  }

  getProject(projectId) {
    const project = this.db
      .prepare("SELECT id, title, created_at AS createdAt, updated_at AS updatedAt FROM projects WHERE id = ?")
      .get(projectId);
    if (!project) return null;
    const imports = this.db
      .prepare(`
        SELECT
          id,
          source_file_name AS fileName,
          relationship_type AS relationshipType,
          parser_status AS parserStatus,
          parser_version AS parserVersion,
          message_count AS messageCount,
          system_event_count AS systemEventCount,
          participant_count AS participantCount,
          first_at AS firstObservedAt,
          last_at AS lastObservedAt,
          imported_at AS importedAt
        FROM chat_imports
        WHERE project_id = ?
        ORDER BY imported_at DESC
      `)
      .all(projectId)
      .map((row) => ({
        ...row,
        messageCount: Number(row.messageCount),
        systemEventCount: Number(row.systemEventCount),
        participantCount: Number(row.participantCount),
      }));
    return { ...project, imports, latestAnalysis: this.getLatestAnalysisForProject(projectId) };
  }

  listImportsForAnalysis(projectId) {
    return this.db
      .prepare(`
        SELECT
          id,
          project_id AS projectId,
          artifact_rel_path AS artifactRelPath,
          parser_status AS parserStatus,
          parser_version AS parserVersion,
          source_file_name AS fileName,
          relationship_type AS relationshipType,
          focal_participant_id AS focalParticipantId,
          counterpart_participant_ids_json AS counterpartParticipantIdsJson,
          participant_count AS participantCount,
          message_count AS messageCount
        FROM chat_imports
        WHERE project_id = ?
        ORDER BY imported_at ASC
      `)
      .all(projectId)
      .map((row) => ({
        ...row,
        messageCount: Number(row.messageCount),
        participantCount: Number(row.participantCount),
        counterpartParticipantIds: parseJson(row.counterpartParticipantIdsJson, []),
      }));
  }

  getImportParticipants(importId) {
    return this.db
      .prepare("SELECT participant_id AS participantId, display_name AS displayName, participant_key AS participantKey, is_focal AS isFocal FROM import_participants WHERE import_id = ? ORDER BY display_name")
      .all(importId)
      .map((row) => ({ ...row, isFocal: Boolean(row.isFocal) }));
  }

  getSetting(key, fallback = null) {
    const row = this.db.prepare("SELECT value_json AS valueJson FROM app_settings WHERE key = ?").get(key);
    return row ? parseJson(row.valueJson, fallback) : fallback;
  }

  setSetting(key, value) {
    this.db.prepare(`
      INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
    `).run(key, json(value), nowIso());
    return value;
  }

  getLocalModelConfig() {
    return this.getSetting("local_model", {
      provider: "ollama",
      baseUrl: "http://127.0.0.1:11434",
      model: null,
      modelDigest: null,
    });
  }

  saveLocalModelConfig(value) {
    return this.setSetting("local_model", value);
  }

  loadParserArtifact(importId) {
    const row = this.db
      .prepare("SELECT artifact_rel_path AS artifactRelPath FROM chat_imports WHERE id = ?")
      .get(importId);
    if (!row) throw new Error("Import not found");
    const path = join(this.dataDir, row.artifactRelPath);
    ensureInside(this.dataDir, path);
    return JSON.parse(readFileSync(path, "utf8"));
  }

  saveParsedImport({ projectId = null, projectTitle, focalParticipantId, relationshipType, bytes, fileName, result }) {
    const focal = result.participants.find((participant) => participant.id === focalParticipantId);
    if (!focal) throw new Error("Selected focal participant does not exist in parser result");
    if (result.status === "failed" || !result.conversation) throw new Error("Failed imports cannot be saved as projects");

    const validRelationships = new Set(["friend", "romantic", "family", "professional", "other"]);
    if (!validRelationships.has(relationshipType)) throw new Error("Invalid relationship type");

    const timestamp = nowIso();
    const id = projectId ?? `project_${randomUUID()}`;
    const importId = `import_${randomUUID()}`;
    const existingProject = projectId
      ? this.db.prepare("SELECT id FROM projects WHERE id = ?").get(projectId)
      : null;
    if (projectId && !existingProject) throw new Error("Project not found");

    const duplicate = this.db
      .prepare("SELECT id FROM chat_imports WHERE project_id = ? AND source_sha256 = ?")
      .get(id, result.sourceFile.sha256);
    if (duplicate) return { projectId: id, importId: duplicate.id, duplicate: true };

    const projectDir = join(this.dataDir, "projects", id);
    const sourceDir = join(projectDir, "sources");
    const importDir = join(projectDir, "imports");
    mkdirSync(sourceDir, { recursive: true });
    mkdirSync(importDir, { recursive: true });

    const sourceName = `${result.sourceFile.sha256}-${safeSlug(fileName ?? "whatsapp.txt")}`;
    const sourcePath = join(sourceDir, sourceName);
    const artifactPath = join(importDir, `${importId}.json`);
    ensureInside(this.dataDir, sourcePath);
    ensureInside(this.dataDir, artifactPath);

    const artifact = {
      schemaVersion: "1.0.0-alpha.4",
      projectId: id,
      importId,
      productMetadata: {
        focalParticipantId,
        relationshipType,
        importedAt: timestamp,
      },
      parserResult: result,
    };

    this.db.exec("BEGIN IMMEDIATE;");
    try {
      if (!projectId) {
        this.db
          .prepare("INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)")
          .run(id, projectTitle.trim() || "Personal Model", timestamp, timestamp);
      } else {
        this.db.prepare("UPDATE projects SET updated_at = ? WHERE id = ?").run(timestamp, id);
      }

      const counterpartIds = result.participants
        .filter((participant) => participant.id !== focalParticipantId)
        .map((participant) => participant.id);

      this.db
        .prepare(`
          INSERT INTO chat_imports (
            id, project_id, source_file_id, source_sha256, source_file_name,
            source_rel_path, artifact_rel_path, focal_participant_id,
            counterpart_participant_ids_json, relationship_type, parser_status,
            parser_version, message_count, system_event_count, participant_count,
            first_at, last_at, imported_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          importId,
          id,
          result.sourceFile.id,
          result.sourceFile.sha256,
          fileName ?? null,
          relative(this.dataDir, sourcePath),
          relative(this.dataDir, artifactPath),
          focalParticipantId,
          json(counterpartIds),
          relationshipType,
          result.status,
          result.parserVersion,
          result.summary.messageCount,
          result.summary.systemEventCount,
          result.summary.participantCount,
          result.summary.firstResolvedLocalDateTime,
          result.summary.lastResolvedLocalDateTime,
          timestamp,
        );

      const insertParticipant = this.db.prepare(`
        INSERT INTO import_participants (import_id, participant_id, display_name, participant_key, is_focal)
        VALUES (?, ?, ?, ?, ?)
      `);
      for (const participant of result.participants) {
        insertParticipant.run(
          importId,
          participant.id,
          participant.displayName,
          participant.participantKey,
          participant.id === focalParticipantId ? 1 : 0,
        );
      }

      writeFileSync(sourcePath, bytes, { flag: "wx" });
      writeFileSync(artifactPath, `${JSON.stringify(artifact, null, 2)}\n`, { flag: "wx" });
      this.db.exec("COMMIT;");
    } catch (error) {
      this.db.exec("ROLLBACK;");
      throw error;
    }

    return { projectId: id, importId, duplicate: false };
  }

  createAnalysisRun({ runId, projectId, pipelineVersion }) {
    const timestamp = nowIso();
    this.db
      .prepare(`
        INSERT INTO analysis_runs (id, project_id, pipeline_version, status, current_stage, created_at)
        VALUES (?, ?, ?, 'queued', 'v0_2_interaction', ?)
      `)
      .run(runId, projectId, pipelineVersion, timestamp);
    return this.getAnalysisRun(runId);
  }

  markAnalysisRunRunning(runId, stage) {
    this.db
      .prepare("UPDATE analysis_runs SET status = 'running', current_stage = ?, blocker_code = NULL, blocker_message = NULL, error_text = NULL, started_at = COALESCE(started_at, ?) WHERE id = ?")
      .run(stage, nowIso(), runId);
  }

  finishAnalysisRun(runId, status = "completed") {
    if (!["completed", "partial"].includes(status)) throw new Error("Invalid completed analysis status");
    this.db
      .prepare("UPDATE analysis_runs SET status = ?, current_stage = 'v0_5_patterns', blocker_code = NULL, blocker_message = NULL, completed_at = ? WHERE id = ?")
      .run(status, nowIso(), runId);
  }

  blockAnalysisRun(runId, stage, blocker) {
    this.db
      .prepare(`
        UPDATE analysis_runs SET status = 'blocked', current_stage = ?, blocker_code = ?, blocker_message = ?, completed_at = ?
        WHERE id = ?
      `)
      .run(stage, blocker.code, blocker.message, nowIso(), runId);
  }

  failAnalysisRun(runId, error) {
    this.db
      .prepare("UPDATE analysis_runs SET status = 'failed', error_text = ?, completed_at = ? WHERE id = ?")
      .run(error instanceof Error ? error.message : String(error), nowIso(), runId);
  }

  recoverOrphanedAnalysisRuns(message = "Recovered an orphaned analysis run after the Local Alpha process restarted.") {
    const timestamp = nowIso();
    const result = this.db
      .prepare("UPDATE analysis_runs SET status = 'failed', error_text = ?, completed_at = ? WHERE status IN ('queued', 'running')")
      .run(message, timestamp);
    return Number(result.changes ?? 0);
  }

  upsertAnalysisStage({ runId, importId, stage, status, summary = null, artifactRelPath = null, blocker = null }) {
    const current = this.db
      .prepare("SELECT started_at AS startedAt FROM analysis_stages WHERE run_id = ? AND import_id = ? AND stage = ?")
      .get(runId, importId, stage);
    const timestamp = nowIso();
    const startedAt = current?.startedAt ?? (status === "running" ? timestamp : null);
    const completedAt = ["completed", "blocked", "waiting_upstream", "failed"].includes(status) ? timestamp : null;
    this.db
      .prepare(`
        INSERT INTO analysis_stages (
          run_id, import_id, stage, status, summary_json, artifact_rel_path,
          blocker_code, blocker_message, started_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(run_id, import_id, stage) DO UPDATE SET
          status = excluded.status,
          summary_json = COALESCE(excluded.summary_json, analysis_stages.summary_json),
          artifact_rel_path = COALESCE(excluded.artifact_rel_path, analysis_stages.artifact_rel_path),
          blocker_code = excluded.blocker_code,
          blocker_message = excluded.blocker_message,
          started_at = COALESCE(analysis_stages.started_at, excluded.started_at),
          completed_at = excluded.completed_at
      `)
      .run(
        runId,
        importId,
        stage,
        status,
        summary ? json(summary) : null,
        artifactRelPath,
        blocker?.code ?? null,
        blocker?.message ?? null,
        startedAt,
        completedAt,
      );
  }

  writeAnalysisArtifact({ projectId, runId, importId, fileName, value }) {
    const dir = join(this.dataDir, "projects", projectId, "analysis", runId, importId);
    mkdirSync(dir, { recursive: true });
    const path = join(dir, safeSlug(fileName));
    ensureInside(this.dataDir, path);
    writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, { flag: "wx" });
    return relative(this.dataDir, path);
  }

  writeProjectAnalysisArtifact({ projectId, runId, fileName, value }) {
    const dir = join(this.dataDir, "projects", projectId, "analysis", runId, "project");
    mkdirSync(dir, { recursive: true });
    const path = join(dir, safeSlug(fileName));
    ensureInside(this.dataDir, path);
    writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, { flag: "wx" });
    return relative(this.dataDir, path);
  }


  readArtifactRelative(relPath) {
    if (typeof relPath !== "string" || !relPath.length) throw new Error("Artifact path is required");
    const path = join(this.dataDir, relPath);
    ensureInside(this.dataDir, path);
    return JSON.parse(readFileSync(path, "utf8"));
  }

  getStageArtifactRef({ runId, importId = null, stage }) {
    const row = importId
      ? this.db.prepare("SELECT artifact_rel_path AS artifactRelPath FROM analysis_stages WHERE run_id = ? AND import_id = ? AND stage = ? AND status = 'completed'").get(runId, importId, stage)
      : this.db.prepare("SELECT artifact_rel_path AS artifactRelPath FROM analysis_stages WHERE run_id = ? AND stage = ? AND status = 'completed' AND artifact_rel_path IS NOT NULL ORDER BY import_id LIMIT 1").get(runId, stage);
    return row?.artifactRelPath ?? null;
  }


  getLatestCompletedStageArtifactRef({ projectId, importId, stage }) {
    const row = this.db.prepare(`
      SELECT ar.id AS runId, s.artifact_rel_path AS artifactRelPath
      FROM analysis_runs ar
      JOIN analysis_stages s ON s.run_id = ar.id
      WHERE ar.project_id = ?
        AND s.import_id = ?
        AND s.stage = ?
        AND s.status = 'completed'
        AND s.artifact_rel_path IS NOT NULL
      ORDER BY ar.created_at DESC
      LIMIT 1
    `).get(projectId, importId, stage);
    return row ?? null;
  }

  getLatestPatternArtifactRef(projectId) {
    const row = this.db.prepare(`
      SELECT ar.id AS runId, s.artifact_rel_path AS artifactRelPath
      FROM analysis_runs ar
      JOIN analysis_stages s ON s.run_id = ar.id
      WHERE ar.project_id = ?
        AND ar.status IN ('completed', 'partial')
        AND s.stage = 'v0_5_patterns'
        AND s.status = 'completed'
        AND s.artifact_rel_path IS NOT NULL
      ORDER BY ar.created_at DESC
      LIMIT 1
    `).get(projectId);
    return row ?? null;
  }

  saveEvidenceReviewFeedback({ projectId, runId, patternId, evidenceItemId, feedbackKind, note }) {
    const kinds = new Set([
      "incorrect_interpretation",
      "sarcasm_or_irony",
      "not_relevant_event",
      "missing_offline_context",
      "relationship_context",
      "other",
    ]);
    if (!kinds.has(feedbackKind)) throw new Error("Invalid evidence feedback kind");
    const cleanNote = typeof note === "string" ? note.trim() : "";
    if (cleanNote.length > 2000) throw new Error("Evidence feedback note is too long");
    const run = this.db.prepare("SELECT id FROM analysis_runs WHERE id = ? AND project_id = ?").get(runId, projectId);
    if (!run) throw new Error("Analysis run not found for project");
    const id = `feedback_${randomUUID()}`;
    const createdAt = nowIso();
    this.db.prepare(`
      INSERT INTO evidence_review_feedback
        (id, project_id, run_id, pattern_id, evidence_item_id, feedback_kind, note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, projectId, runId, patternId, evidenceItemId, feedbackKind, cleanNote, createdAt);
    return { id, projectId, runId, patternId, evidenceItemId, feedbackKind, note: cleanNote, createdAt, affectsAnalysis: false };
  }

  listEvidenceReviewFeedback({ projectId, runId, patternId, evidenceItemId = null }) {
    const rows = evidenceItemId
      ? this.db.prepare(`SELECT id, project_id AS projectId, run_id AS runId, pattern_id AS patternId, evidence_item_id AS evidenceItemId, feedback_kind AS feedbackKind, note, created_at AS createdAt FROM evidence_review_feedback WHERE project_id = ? AND run_id = ? AND pattern_id = ? AND evidence_item_id = ? ORDER BY created_at DESC`).all(projectId, runId, patternId, evidenceItemId)
      : this.db.prepare(`SELECT id, project_id AS projectId, run_id AS runId, pattern_id AS patternId, evidence_item_id AS evidenceItemId, feedback_kind AS feedbackKind, note, created_at AS createdAt FROM evidence_review_feedback WHERE project_id = ? AND run_id = ? AND pattern_id = ? ORDER BY created_at DESC`).all(projectId, runId, patternId);
    return rows.map((row) => ({ ...row, affectsAnalysis: false }));
  }

  getLatestAnalysisForProject(projectId) {
    const row = this.db
      .prepare("SELECT id FROM analysis_runs WHERE project_id = ? ORDER BY created_at DESC LIMIT 1")
      .get(projectId);
    return row ? this.getAnalysisRun(row.id) : null;
  }

  getAnalysisRun(runId) {
    const run = this.db
      .prepare(`
        SELECT id, project_id AS projectId, pipeline_version AS pipelineVersion, status,
          current_stage AS currentStage, blocker_code AS blockerCode, blocker_message AS blockerMessage,
          error_text AS errorText, created_at AS createdAt, started_at AS startedAt, completed_at AS completedAt
        FROM analysis_runs WHERE id = ?
      `)
      .get(runId);
    if (!run) return null;

    const stages = this.db
      .prepare(`
        SELECT s.import_id AS importId, i.source_file_name AS fileName, i.relationship_type AS relationshipType,
          s.stage, s.status, s.summary_json AS summaryJson, s.blocker_code AS blockerCode,
          s.blocker_message AS blockerMessage, s.started_at AS startedAt, s.completed_at AS completedAt
        FROM analysis_stages s
        JOIN chat_imports i ON i.id = s.import_id
        WHERE s.run_id = ?
        ORDER BY i.imported_at ASC,
          CASE s.stage
            WHEN 'v0_1_import' THEN 1
            WHEN 'v0_2_interaction' THEN 2
            WHEN 'v0_3_pragmatic' THEN 3
            WHEN 'v0_4_semantic_behavior' THEN 4
            WHEN 'v0_5_patterns' THEN 5
            ELSE 99 END
      `)
      .all(runId)
      .map((stage) => ({
        importId: stage.importId,
        fileName: stage.fileName,
        relationshipType: stage.relationshipType,
        stage: stage.stage,
        status: stage.status,
        summary: parseJson(stage.summaryJson, null),
        blockerCode: stage.blockerCode,
        blockerMessage: stage.blockerMessage,
        startedAt: stage.startedAt,
        completedAt: stage.completedAt,
      }));

    return { ...run, stages };
  }

  dataFingerprint() {
    return createHash("sha256").update(this.dbPath).digest("hex").slice(0, 12);
  }
}
