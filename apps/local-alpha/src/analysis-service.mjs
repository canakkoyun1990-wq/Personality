import { createHash, randomUUID } from "node:crypto";

const PIPELINE = [
  { key: "v0_1_import", label: "Canonical import", version: "0.1" },
  { key: "v0_2_interaction", label: "Interaction structure", version: "0.2" },
  { key: "v0_3_pragmatic", label: "Pragmatics", version: "0.3" },
  { key: "v0_4_semantic_behavior", label: "Semantic behavior", version: "0.4.1" },
  { key: "v0_5_patterns", label: "Behavior patterns", version: "0.5" },
];

function subjectId(...parts) {
  return `subject_${createHash("sha256").update(parts.join("\0")).digest("hex").slice(0, 24)}`;
}

function relationshipType(value) {
  return ({ friend: "friendship", romantic: "romantic", family: "family", professional: "professional", other: "other" })[value] ?? "unknown";
}

function modelSummary(model) {
  return {
    adapterId: model.adapterId,
    adapterVersion: model.adapterVersion,
    modelId: model.modelId,
    modelVersion: model.modelVersion ?? null,
    execution: model.execution,
  };
}

export class AnalysisOrchestrator {
  constructor({
    store,
    reconstructInteractionStructure,
    annotatePragmaticCommunication = null,
    annotateSemanticBehavior = null,
    aggregateBehaviorPatterns = null,
    modelService = null,
  }) {
    if (!store) throw new Error("AnalysisOrchestrator requires a store");
    if (typeof reconstructInteractionStructure !== "function") throw new Error("AnalysisOrchestrator requires reconstructInteractionStructure");
    this.store = store;
    this.reconstructInteractionStructure = reconstructInteractionStructure;
    this.annotatePragmaticCommunication = annotatePragmaticCommunication;
    this.annotateSemanticBehavior = annotateSemanticBehavior;
    this.aggregateBehaviorPatterns = aggregateBehaviorPatterns;
    this.modelService = modelService;
    this.activeRuns = new Set();
  }

  startProject(projectId) {
    const project = this.store.getProject(projectId);
    if (!project) throw new Error("Project not found");
    if (!project.imports.length) throw new Error("Project has no imported chats");
    if (project.latestAnalysis && ["queued", "running"].includes(project.latestAnalysis.status)) {
      if (this.activeRuns.has(project.latestAnalysis.id)) return project.latestAnalysis;
      this.store.failAnalysisRun(project.latestAnalysis.id, new Error("Recovered an orphaned analysis run after the Local Alpha process restarted."));
    }

    const runId = `analysis_${randomUUID()}`;
    this.store.createAnalysisRun({ runId, projectId, pipelineVersion: "1.0.0-alpha.4" });
    this.activeRuns.add(runId);
    setImmediate(() => {
      this.#execute(runId, projectId)
        .catch((error) => this.store.failAnalysisRun(runId, error))
        .finally(() => this.activeRuns.delete(runId));
    });
    return this.store.getAnalysisRun(runId);
  }

  async #execute(runId, projectId) {
    const imports = this.store.listImportsForAnalysis(projectId);
    const interactionByImport = new Map();

    this.store.markAnalysisRunRunning(runId, "v0_2_interaction");
    for (const item of imports) {
      this.store.upsertAnalysisStage({
        runId,
        importId: item.id,
        stage: "v0_1_import",
        status: "completed",
        summary: { parserStatus: item.parserStatus, parserVersion: item.parserVersion, messageCount: item.messageCount },
      });
      this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_2_interaction", status: "running" });
      try {
        const parsed = this.store.loadParserArtifact(item.id);
        const parserResult = parsed.parserResult;
        if (!parserResult?.conversation) throw new Error(`Import ${item.id} has no canonical conversation`);
        const interaction = this.reconstructInteractionStructure({
          conversation: parserResult.conversation,
          participants: parserResult.participants,
          records: parserResult.records,
        });
        interactionByImport.set(item.id, interaction);
        const artifactRelPath = this.store.writeAnalysisArtifact({
          projectId,
          runId,
          importId: item.id,
          fileName: "interaction-structure.json",
          value: { schemaVersion: "1.0.0-alpha.4", runId, importId: item.id, sourceImportArtifact: item.artifactRelPath, interaction },
        });
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_2_interaction", status: "completed", artifactRelPath, summary: interaction.summary });
      } catch (error) {
        this.store.upsertAnalysisStage({
          runId, importId: item.id, stage: "v0_2_interaction", status: "failed",
          blocker: { code: "V0_2_EXECUTION_FAILED", message: error instanceof Error ? error.message : String(error) },
        });
      }
    }

    const missingExecutionDependencies = !this.annotatePragmaticCommunication || !this.annotateSemanticBehavior || !this.aggregateBehaviorPatterns || !this.modelService;
    if (missingExecutionDependencies) {
      const blocker = {
        code: "PRODUCTION_MODEL_PATH_NOT_WIRED",
        message: "V0.2 is complete. This runtime does not have the alpha.4 production model path wired.",
      };
      this.#blockSemanticStages(runId, imports, blocker);
      this.store.blockAnalysisRun(runId, "v0_3_pragmatic", blocker);
      return;
    }

    this.store.markAnalysisRunRunning(runId, "v0_3_pragmatic");
    const modelResolution = await this.modelService.resolveForAnalysis();
    if (!modelResolution.ready) {
      this.#blockSemanticStages(runId, imports, modelResolution.blocker);
      this.store.blockAnalysisRun(runId, "v0_3_pragmatic", modelResolution.blocker);
      return;
    }

    const datasets = [];
    const bindings = [];
    const relationships = [];
    const focalSubjectId = subjectId(projectId, "focal");
    let hadBlockedOrFailedImport = false;

    for (const item of imports) {
      const interaction = interactionByImport.get(item.id);
      if (!interaction) {
        hadBlockedOrFailedImport = true;
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_3_pragmatic", status: "waiting_upstream", blocker: { code: "UPSTREAM_V0_2_FAILED", message: "V0.3 requires a successful V0.2 result." } });
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_4_semantic_behavior", status: "waiting_upstream", blocker: { code: "UPSTREAM_V0_3_UNAVAILABLE", message: "Waiting for V0.3." } });
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_5_patterns", status: "waiting_upstream", blocker: { code: "UPSTREAM_V0_4_UNAVAILABLE", message: "Waiting for V0.4." } });
        continue;
      }
      if (item.participantCount !== 2 || item.counterpartParticipantIds.length !== 1) {
        hadBlockedOrFailedImport = true;
        const blocker = { code: "PERSONAL_ALPHA_ONE_TO_ONE_ONLY", message: "Alpha.3 semantic/behavior analysis is restricted to resolved 1:1 chats. Group chats remain structurally importable." };
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_3_pragmatic", status: "blocked", blocker });
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_4_semantic_behavior", status: "waiting_upstream", blocker: { code: "UPSTREAM_V0_3_BLOCKED", message: "Waiting for a supported 1:1 V0.3 path." } });
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_5_patterns", status: "waiting_upstream", blocker: { code: "UPSTREAM_V0_4_BLOCKED", message: "Waiting for V0.4 behavioral evidence." } });
        continue;
      }

      const parserResult = this.store.loadParserArtifact(item.id).parserResult;
      const remoteExecution = modelResolution.status?.execution === "cloud";
      try {
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_3_pragmatic", status: "running" });
        let pragmatic;
        let pragmaticArtifact;
        let reusedPragmaticRunId = null;
        if (remoteExecution) {
          const prior = this.store.getLatestCompletedStageArtifactRef({ projectId, importId: item.id, stage: "v0_3_pragmatic" });
          if (prior?.artifactRelPath) {
            try {
              const wrapper = this.store.readArtifactRelative(prior.artifactRelPath);
              if (wrapper?.model?.execution === "cloud" && wrapper?.model?.modelId === modelResolution.status?.model && wrapper?.pragmatic) {
                pragmatic = wrapper.pragmatic;
                reusedPragmaticRunId = prior.runId;
              }
            } catch { /* fall through to a fresh V0.3 run */ }
          }
        }
        if (!pragmatic) {
          pragmatic = await this.annotatePragmaticCommunication(
            { conversation: parserResult.conversation, participants: parserResult.participants, records: parserResult.records, interaction },
            modelResolution.pragmaticAdapter,
            { mode: "prospective", execution: { batchSize: remoteExecution ? 2 : 2, seed: 1701, temperature: 0, allowCloudAdapter: remoteExecution } },
          );
          pragmaticArtifact = this.store.writeAnalysisArtifact({
            projectId, runId, importId: item.id, fileName: "pragmatic-annotations.json",
            value: { schemaVersion: "1.0.0-alpha.4", runId, importId: item.id, model: modelSummary(pragmatic.run.model), pragmatic },
          });
        } else {
          pragmaticArtifact = this.store.writeAnalysisArtifact({
            projectId, runId, importId: item.id, fileName: "pragmatic-annotations.json",
            value: { schemaVersion: "1.0.0-alpha.4", runId, importId: item.id, model: modelSummary(pragmatic.run.model), pragmatic, reusedFromRunId: reusedPragmaticRunId },
          });
        }
        this.store.upsertAnalysisStage({
          runId, importId: item.id, stage: "v0_3_pragmatic", status: "completed", artifactRelPath: pragmaticArtifact,
          summary: { ...pragmatic.summary, model: modelSummary(pragmatic.run.model), ...(reusedPragmaticRunId ? { reusedFromRunId: reusedPragmaticRunId } : {}) },
        });

        this.store.markAnalysisRunRunning(runId, "v0_4_semantic_behavior");
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_4_semantic_behavior", status: "running" });
        const semanticBehavior = await this.annotateSemanticBehavior(
          { conversation: parserResult.conversation, participants: parserResult.participants, records: parserResult.records, interaction, pragmatic },
          modelResolution.semanticBehaviorAdapter,
          {
            context: { maxAdjacentEpisodes: 1, maxTurnsPerModelInput: remoteExecution ? 4 : 12, allowCrossSessionEventMerge: false },
            execution: { batchSize: 1, seed: 1701, temperature: 0, allowCloudAdapter: remoteExecution },
          },
        );
        const semanticArtifact = this.store.writeAnalysisArtifact({
          projectId, runId, importId: item.id, fileName: "semantic-behavior.json",
          value: { schemaVersion: "1.0.0-alpha.4", runId, importId: item.id, model: modelSummary(semanticBehavior.run.model), semanticBehavior },
        });
        this.store.upsertAnalysisStage({
          runId, importId: item.id, stage: "v0_4_semantic_behavior", status: "completed", artifactRelPath: semanticArtifact,
          summary: { ...semanticBehavior.summary, model: modelSummary(semanticBehavior.run.model) },
        });

        const participantSubjectIds = new Map();
        for (const participant of parserResult.participants) {
          const isFocal = participant.id === item.focalParticipantId;
          const mappedSubjectId = isFocal ? focalSubjectId : subjectId(projectId, item.id, participant.id);
          participantSubjectIds.set(participant.id, mappedSubjectId);
          bindings.push({
            conversationId: parserResult.conversation.id,
            participantId: participant.id,
            subjectId: mappedSubjectId,
            role: isFocal ? "focal" : "counterpart",
            status: "resolved",
            source: isFocal ? "explicit_user" : "import_metadata",
          });
        }
        const counterpartId = item.counterpartParticipantIds[0];
        relationships.push({
          relationshipId: `relationship_${item.id}`,
          focalSubjectId,
          counterpartSubjectId: participantSubjectIds.get(counterpartId),
          relationshipType: relationshipType(item.relationshipType),
          source: "explicit_user",
          usedForLowerInference: false,
        });
        datasets.push({ importItem: item, semanticBehavior, interaction, pragmatic });
      } catch (error) {
        hadBlockedOrFailedImport = true;
        const message = error instanceof Error ? error.message : String(error);
        const current = this.store.getAnalysisRun(runId)?.stages.find((stage) => stage.importId === item.id && stage.status === "running");
        const failedStage = current?.stage === "v0_4_semantic_behavior" ? "v0_4_semantic_behavior" : "v0_3_pragmatic";
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: failedStage, status: "failed", blocker: { code: failedStage === "v0_3_pragmatic" ? "V0_3_EXECUTION_FAILED" : "V0_4_EXECUTION_FAILED", message } });
        if (failedStage === "v0_3_pragmatic") this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_4_semantic_behavior", status: "waiting_upstream", blocker: { code: "UPSTREAM_V0_3_FAILED", message: "V0.4 requires successful pragmatic annotations." } });
        this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_5_patterns", status: "waiting_upstream", blocker: { code: "UPSTREAM_V0_4_FAILED", message: "V0.5 requires successful behavioral evidence." } });
      }
    }

    if (!datasets.length) {
      const blocker = { code: "NO_USABLE_SEMANTIC_DATASETS", message: "No imported 1:1 chat completed V0.3 and V0.4, so V0.5 cannot run." };
      this.store.blockAnalysisRun(runId, "v0_5_patterns", blocker);
      return;
    }

    this.store.markAnalysisRunRunning(runId, "v0_5_patterns");
    for (const { importItem } of datasets) this.store.upsertAnalysisStage({ runId, importId: importItem.id, stage: "v0_5_patterns", status: "running" });
    try {
      const patterns = this.aggregateBehaviorPatterns({
        datasets: datasets.map(({ semanticBehavior, interaction, pragmatic }) => ({ semanticBehavior, interaction, pragmatic })),
        identity: { focalSubjectId, bindings },
        relationships,
      });
      const patternArtifact = this.store.writeProjectAnalysisArtifact({
        projectId, runId, fileName: "behavior-patterns.json",
        value: {
          schemaVersion: "1.0.0-alpha.4",
          runId,
          projectId,
          focalSubjectId,
          sourceImportIds: datasets.map(({ importItem }) => importItem.id),
          model: modelResolution.status.selectedModel,
          modelDigest: modelResolution.status.selectedDigest,
          patterns,
        },
      });
      for (const { importItem } of datasets) {
        this.store.upsertAnalysisStage({
          runId, importId: importItem.id, stage: "v0_5_patterns", status: "completed", artifactRelPath: patternArtifact,
          summary: { ...patterns.summary, focalSubjectId, projectArtifact: true },
        });
      }
      this.store.finishAnalysisRun(runId, hadBlockedOrFailedImport ? "partial" : "completed");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      for (const { importItem } of datasets) this.store.upsertAnalysisStage({ runId, importId: importItem.id, stage: "v0_5_patterns", status: "failed", blocker: { code: "V0_5_EXECUTION_FAILED", message } });
      throw error;
    }
  }

  #blockSemanticStages(runId, imports, blocker) {
    for (const item of imports) {
      this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_3_pragmatic", status: "blocked", blocker });
      this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_4_semantic_behavior", status: "waiting_upstream", blocker: { code: "UPSTREAM_V0_3_BLOCKED", message: "Waiting for V0.3 pragmatic annotations." } });
      this.store.upsertAnalysisStage({ runId, importId: item.id, stage: "v0_5_patterns", status: "waiting_upstream", blocker: { code: "UPSTREAM_V0_4_BLOCKED", message: "Waiting for V0.4 behavioral evidence." } });
    }
  }
}

export function pipelineDefinition() {
  return PIPELINE.map((item) => ({ ...item }));
}
