import type { ProducerRef } from '@pbm/core-schema';
import type {
  AddresseeAnnotation,
  AnnotationRun,
  CommunicativeActAnnotation,
  EngineIndexes,
  ModelAnnotationOutput,
  ModelRef,
  PragmaticAnnotationBase,
  PragmaticAnnotationInput,
  PragmaticAnnotationOptions,
  PragmaticAnnotationResult,
  PragmaticEvidenceEdge,
  PragmaticIssue,
  PragmaticModelAdapter,
  PragmaticModelInput,
  PragmaticModifierAnnotation,
  PragmaticInterpretationAnnotation,
  ResponseFunctionAnnotation,
} from './types.js';
import { buildIndexes, buildModelInput } from './context.js';
import { configHash as computeConfigHash, resolveConfig } from './config.js';
import { makeId, makeRunId, sha256, stableStringify } from './utils.js';
import { validateModelOutputs, validateProspectiveInputs } from './validation.js';

const SCHEMA_VERSION = '0.3.0';
const PRODUCER: ProducerRef = { name: 'pragmatic-engine', version: '0.3.0' };

function makeModelRef(adapter: PragmaticModelAdapter): ModelRef {
  return {
    adapterId: adapter.adapterId,
    adapterVersion: adapter.adapterVersion,
    modelId: adapter.modelId,
    ...(adapter.modelVersion ? { modelVersion: adapter.modelVersion } : {}),
    execution: adapter.execution,
  };
}

function issue(runId: string, code: PragmaticIssue['code'], message: string, targetTurnId?: string): PragmaticIssue {
  return {
    id: makeId('pissue', runId, code, targetTurnId ?? '', message),
    runId,
    code,
    severity: 'error',
    ...(targetTurnId ? { targetTurnId } : {}),
    message,
  };
}

function taskCapabilityIssues(adapter: PragmaticModelAdapter, config: ReturnType<typeof resolveConfig>, runId: string): PragmaticIssue[] {
  const checks: Array<[keyof typeof config.tasks, keyof PragmaticModelAdapter['capabilities']]> = [
    ['communicativeActs', 'communicativeActs'],
    ['interpretationCandidates', 'interpretationCandidates'],
    ['pragmaticModifiers', 'pragmaticModifiers'],
    ['addressee', 'addressee'],
    ['responseFunctions', 'responseFunctions'],
  ];
  return checks
    .filter(([task, capability]) => config.tasks[task] && !adapter.capabilities[capability])
    .map(([task]) => issue(runId, 'MODEL_TASK_UNSUPPORTED', `Configured V0.3 task is unsupported by the selected adapter: ${task}.`));
}

function inputFingerprint(input: PragmaticAnnotationInput, modelInputs: PragmaticModelInput[], configHash: string, model: ModelRef): string {
  const messageHashes = input.records
    .filter((r) => r.type === 'message')
    .map((m) => [m.id, sha256(m.text)]);
  return sha256(stableStringify({
    conversationId: input.conversation.id,
    targetTurnIds: modelInputs.map((m) => m.targetTurnId),
    messageHashes,
    interactionConfigHash: input.interaction.configHash,
    pragmaticConfigHash: configHash,
    model,
    mode: modelInputs[0]?.mode ?? 'prospective',
  }));
}

function annotationBase(
  run: AnnotationRun,
  configHash: string,
  output: ModelAnnotationOutput,
  id: string,
  evidenceRefs: string[],
): PragmaticAnnotationBase {
  return {
    id,
    runId: run.id,
    conversationId: run.conversationId,
    target: output.target,
    analysisMode: run.mode,
    schemaVersion: SCHEMA_VERSION,
    producer: PRODUCER,
    configHash,
    model: run.model,
    evidenceRefs,
    uncertainty: output.uncertainty,
  };
}

function defaultEvidenceRefs(output: ModelAnnotationOutput, modelInput: PragmaticModelInput): string[] {
  const refs = new Set<string>(output.evidenceRefs ?? []);
  if (output.target.kind === 'turn') refs.add(output.target.turnId);
  if (output.target.kind === 'message') refs.add(output.target.messageId);
  if (output.target.kind === 'span') {
    refs.add(output.target.turnId);
    refs.add(output.target.span.messageId);
  }
  for (const turn of modelInput.turns) refs.add(turn.turnId);
  for (const link of modelInput.responseLinkCandidates) refs.add(link.responseLinkId);
  return [...refs];
}

function materialize(
  run: AnnotationRun,
  configHash: string,
  outputs: Array<{ targetTurnId: string; annotations: ModelAnnotationOutput[] }>,
  modelInputs: PragmaticModelInput[],
) {
  const communicativeActs: CommunicativeActAnnotation[] = [];
  const interpretations: PragmaticInterpretationAnnotation[] = [];
  const modifiers: PragmaticModifierAnnotation[] = [];
  const addressees: AddresseeAnnotation[] = [];
  const responseFunctions: ResponseFunctionAnnotation[] = [];

  let ordinal = 0;
  for (const output of outputs) {
    const modelInput = modelInputs.find((x) => x.targetTurnId === output.targetTurnId);
    if (!modelInput) continue;
    for (const ann of output.annotations) {
      ordinal += 1;
      const semanticKey = stableStringify(ann);
      const prefix = ann.type === 'communicative_act' ? 'act' : ann.type === 'pragmatic_interpretation' ? 'prg' : ann.type === 'pragmatic_modifier' ? 'mod' : ann.type === 'addressee' ? 'adr' : 'rf';
      const id = makeId(prefix, run.id, ann.type, semanticKey, String(ordinal));
      const base = annotationBase(run, configHash, ann, id, defaultEvidenceRefs(ann, modelInput));
      if (ann.type === 'communicative_act') communicativeActs.push({ ...base, type: ann.type, candidates: ann.candidates });
      else if (ann.type === 'pragmatic_interpretation') interpretations.push({ ...base, type: ann.type, candidates: ann.candidates });
      else if (ann.type === 'pragmatic_modifier') modifiers.push({ ...base, type: ann.type, modifier: ann.modifier, value: ann.value, ...(ann.support ? { support: ann.support } : {}) });
      else if (ann.type === 'addressee') addressees.push({ ...base, type: ann.type, targetType: ann.targetType, participantIds: ann.participantIds, basis: ann.basis, ...(ann.support ? { support: ann.support } : {}) });
      else responseFunctions.push({ ...base, type: ann.type, fromTurnId: ann.fromTurnId, toTurnId: ann.toTurnId, ...(ann.responseLinkId ? { responseLinkId: ann.responseLinkId } : {}), candidates: ann.candidates });
    }
  }
  return { communicativeActs, interpretations, modifiers, addressees, responseFunctions };
}

function targetTypeForAnnotation(annotation: CommunicativeActAnnotation | PragmaticInterpretationAnnotation | PragmaticModifierAnnotation | AddresseeAnnotation | ResponseFunctionAnnotation) {
  return annotation.type === 'communicative_act' ? 'communicative_act_annotation'
    : annotation.type === 'pragmatic_interpretation' ? 'pragmatic_interpretation_annotation'
    : annotation.type === 'pragmatic_modifier' ? 'pragmatic_modifier_annotation'
    : annotation.type === 'addressee' ? 'addressee_annotation'
    : 'response_function_annotation';
}

function buildEvidenceEdges(
  annotations: Array<CommunicativeActAnnotation | PragmaticInterpretationAnnotation | PragmaticModifierAnnotation | AddresseeAnnotation | ResponseFunctionAnnotation>,
  input: PragmaticAnnotationInput,
  indexes: EngineIndexes,
  runId: string,
): PragmaticEvidenceEdge[] {
  const edges: PragmaticEvidenceEdge[] = [];
  const add = (fromId: string, fromType: PragmaticEvidenceEdge['fromType'], relation: PragmaticEvidenceEdge['relation'], toId: string, toType: PragmaticEvidenceEdge['toType']) => {
    edges.push({
      id: makeId('pedge', runId, fromId, relation, toId, toType),
      fromId,
      fromType,
      relation,
      toId,
      toType,
      producer: PRODUCER,
      runId,
    });
  };

  for (const ann of annotations) {
    const fromType = targetTypeForAnnotation(ann);
    if (ann.target.kind === 'turn') add(ann.id, fromType, 'derived_from', ann.target.turnId, 'turn');
    if (ann.target.kind === 'message') add(ann.id, fromType, 'derived_from', ann.target.messageId, 'message');
    if (ann.target.kind === 'span') {
      add(ann.id, fromType, 'derived_from', ann.target.span.messageId, 'message');
      add(ann.id, fromType, 'contextualized_by', ann.target.turnId, 'turn');
    }

    let targetTurnId: string | undefined;
    if (ann.target.kind === 'turn' || ann.target.kind === 'span') targetTurnId = ann.target.turnId;
    else {
      const messageId = ann.target.messageId;
      targetTurnId = input.interaction.turns.find((t) => t.messageIds.includes(messageId))?.id;
    }
    if (targetTurnId) {
      const episode = input.interaction.episodes.find((e) => e.turnIds.includes(targetTurnId));
      if (episode) add(ann.id, fromType, 'contextualized_by', episode.id, 'interaction_episode');
    }
    for (const ref of ann.evidenceRefs) {
      if (indexes.turns.has(ref)) add(ann.id, fromType, 'contextualized_by', ref, 'turn');
      else if (indexes.responseLinks.has(ref)) add(ann.id, fromType, 'supported_by', ref, 'response_link');
      else if (indexes.messages.has(ref)) add(ann.id, fromType, 'supported_by', ref, 'message');
    }
    if (ann.type === 'addressee') {
      for (const participantId of ann.participantIds) add(ann.id, fromType, 'targets', participantId, 'participant');
    }
    if (ann.type === 'response_function') {
      add(ann.id, fromType, 'interprets_response_to', ann.toTurnId, 'turn');
      if (ann.responseLinkId) add(ann.id, fromType, 'supported_by', ann.responseLinkId, 'response_link');
    }
  }
  const seen = new Set<string>();
  return edges.filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)));
}

function summary(result: Omit<PragmaticAnnotationResult, 'summary'>): PragmaticAnnotationResult['summary'] {
  const annotations = [...result.communicativeActs, ...result.interpretations, ...result.modifiers, ...result.addressees, ...result.responseFunctions];
  return {
    targetTurnCount: result.run ? new Set(annotations.map((a) => a.target.kind === 'turn' ? a.target.turnId : a.target.kind === 'span' ? a.target.turnId : a.target.messageId)).size : 0,
    communicativeActAnnotationCount: result.communicativeActs.length,
    interpretationAnnotationCount: result.interpretations.length,
    modifierAnnotationCount: result.modifiers.length,
    addresseeAnnotationCount: result.addressees.length,
    responseFunctionAnnotationCount: result.responseFunctions.length,
    resolvedAnnotationCount: annotations.filter((a) => a.uncertainty.status === 'resolved').length,
    ambiguousAnnotationCount: annotations.filter((a) => a.uncertainty.status === 'ambiguous').length,
    unresolvedAnnotationCount: annotations.filter((a) => a.uncertainty.status === 'unresolved').length,
    spanAddressedAnnotationCount: annotations.filter((a) => a.target.kind === 'span').length,
    turnLevelAnnotationCount: annotations.filter((a) => a.target.kind === 'turn').length,
    issueCount: result.issues.length,
  };
}

export async function annotatePragmaticCommunication(
  input: PragmaticAnnotationInput,
  adapter: PragmaticModelAdapter,
  options: PragmaticAnnotationOptions = {},
): Promise<PragmaticAnnotationResult> {
  const config = resolveConfig(options);
  const cfgHash = computeConfigHash(config);
  const runId = makeRunId();
  const indexes = buildIndexes(input);
  const model = makeModelRef(adapter);

  if (adapter.execution === 'cloud' && !config.execution.allowCloudAdapter) {
    throw new Error('Cloud pragmatic adapters are disabled by default and require explicit allowCloudAdapter=true.');
  }

  const modelInputs = input.interaction.turns.map((turn) => buildModelInput(turn, input, config, indexes));
  const run: AnnotationRun = {
    id: runId,
    conversationId: input.conversation.id,
    inputFingerprint: inputFingerprint(input, modelInputs, cfgHash, model),
    configHash: cfgHash,
    mode: config.mode,
    producer: PRODUCER,
    model,
    nondeterminism: adapter.nondeterminism ?? (adapter.execution === 'stub' ? 'deterministic' : 'nondeterministic'),
    allowedContextSources: ['canonical_message','turn','response_link','interaction_episode'],
  };

  const issues: PragmaticIssue[] = [...taskCapabilityIssues(adapter, config, runId)];
  if (config.mode === 'prospective') issues.push(...validateProspectiveInputs(modelInputs, input, runId));
  if (issues.some((i) => i.code === 'MODEL_TASK_UNSUPPORTED' || i.code === 'FUTURE_CONTEXT_IN_PROSPECTIVE_MODE')) {
    const empty = {
      schemaVersion: SCHEMA_VERSION,
      producerVersion: PRODUCER.version,
      conversationId: input.conversation.id,
      run,
      config,
      configHash: cfgHash,
      communicativeActs: [], interpretations: [], modifiers: [], addressees: [], responseFunctions: [],
      evidenceEdges: [],
      issues,
    } satisfies Omit<PragmaticAnnotationResult, 'summary'>;
    return { ...empty, summary: summary(empty) };
  }

  let rawOutputs;
  try {
    rawOutputs = await adapter.annotate(modelInputs, {
      batchSize: config.execution.batchSize,
      ...(config.execution.seed !== undefined ? { seed: config.execution.seed } : {}),
      ...(config.execution.temperature !== undefined ? { temperature: config.execution.temperature } : {}),
    });
  } catch {
    issues.push(issue(runId, 'MODEL_EXECUTION_FAILED', 'Pragmatic model adapter execution failed without exposing private content.'));
    const empty = {
      schemaVersion: SCHEMA_VERSION,
      producerVersion: PRODUCER.version,
      conversationId: input.conversation.id,
      run,
      config,
      configHash: cfgHash,
      communicativeActs: [], interpretations: [], modifiers: [], addressees: [], responseFunctions: [], evidenceEdges: [], issues,
    } satisfies Omit<PragmaticAnnotationResult, 'summary'>;
    return { ...empty, summary: summary(empty) };
  }

  const validated = validateModelOutputs(rawOutputs, input, config, indexes, runId);
  issues.push(...validated.issues);
  const materialized = materialize(run, cfgHash, validated.valid, modelInputs);
  const allAnnotations = [...materialized.communicativeActs, ...materialized.interpretations, ...materialized.modifiers, ...materialized.addressees, ...materialized.responseFunctions];
  const evidenceEdges = buildEvidenceEdges(allAnnotations, input, indexes, runId);

  const partial = {
    schemaVersion: SCHEMA_VERSION,
    producerVersion: PRODUCER.version,
    conversationId: input.conversation.id,
    run,
    config,
    configHash: cfgHash,
    ...materialized,
    evidenceEdges,
    issues,
  } satisfies Omit<PragmaticAnnotationResult, 'summary'>;
  return { ...partial, summary: summary(partial) };
}
