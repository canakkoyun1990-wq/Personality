import type { CanonicalRecord, Conversation, Participant, ProducerRef, Message } from '@pbm/core-schema';
import type { InteractionStructureResult, Turn, ResponseLink, InteractionEpisode } from '@pbm/interaction-structure';

export type PragmaticAnalysisMode = 'prospective' | 'retrospective';

export interface PragmaticAnnotationInput {
  conversation: Conversation;
  participants: Participant[];
  records: CanonicalRecord[];
  interaction: InteractionStructureResult;
}

export interface PragmaticContextConfig {
  maxPreviousTurns: number;
  maxFollowingTurns: number;
  includeResponseLinkTargets: boolean;
  maxLinkedTurns: number;
  stayWithinSession: boolean;
}

export interface PragmaticTaskConfig {
  communicativeActs: boolean;
  interpretationCandidates: boolean;
  pragmaticModifiers: boolean;
  addressee: boolean;
  responseFunctions: boolean;
}

export interface PragmaticExecutionConfig {
  batchSize: number;
  seed?: number;
  temperature?: number;
  allowCloudAdapter: boolean;
}

export interface PragmaticAnnotationOptions {
  mode?: PragmaticAnalysisMode;
  context?: Partial<PragmaticContextConfig>;
  tasks?: Partial<PragmaticTaskConfig>;
  execution?: Partial<PragmaticExecutionConfig>;
}

export interface ResolvedPragmaticAnnotationConfig {
  mode: PragmaticAnalysisMode;
  context: PragmaticContextConfig;
  tasks: PragmaticTaskConfig;
  execution: PragmaticExecutionConfig;
}

export interface ModelRef {
  adapterId: string;
  adapterVersion: string;
  modelId: string;
  modelVersion?: string;
  execution: 'local' | 'cloud' | 'stub';
}

export interface AnnotationRun {
  id: string;
  conversationId: string;
  inputFingerprint: string;
  configHash: string;
  mode: PragmaticAnalysisMode;
  producer: ProducerRef;
  model: ModelRef;
  nondeterminism: 'deterministic' | 'seeded_best_effort' | 'nondeterministic';
  allowedContextSources: Array<'canonical_message' | 'turn' | 'response_link' | 'interaction_episode'>;
}

export interface TextSpanRef {
  messageId: string;
  startCodePoint: number;
  endCodePoint: number;
}

export type AnnotationTarget =
  | { kind: 'turn'; turnId: string }
  | { kind: 'message'; messageId: string }
  | { kind: 'span'; turnId: string; span: TextSpanRef };

export type PragmaticUncertaintyReason =
  | 'multiple_plausible_acts'
  | 'multiple_plausible_interpretations'
  | 'insufficient_context'
  | 'structural_input_ambiguous'
  | 'response_target_ambiguous'
  | 'addressee_ambiguous'
  | 'nonliterality_ambiguous'
  | 'span_boundary_ambiguous'
  | 'model_disagreement'
  | 'unsupported_language_or_register'
  | 'content_insufficient'
  | 'out_of_scope';

export interface PragmaticUncertainty {
  status: 'resolved' | 'ambiguous' | 'unresolved';
  reasons: PragmaticUncertaintyReason[];
}

export interface ModelSupport {
  score?: number;
  scale: 'adapter_native' | 'normalized_0_1';
  calibrationStatus: 'uncalibrated' | 'calibrated';
  calibrationRef?: string;
}

export interface PragmaticAnnotationBase {
  id: string;
  runId: string;
  conversationId: string;
  target: AnnotationTarget;
  analysisMode: PragmaticAnalysisMode;
  schemaVersion: string;
  producer: ProducerRef;
  configHash: string;
  model: ModelRef;
  evidenceRefs: string[];
  uncertainty: PragmaticUncertainty;
}

export type CommunicativeActType =
  | 'inform' | 'question' | 'answer' | 'request' | 'suggest' | 'offer' | 'commit'
  | 'accept' | 'reject' | 'agree' | 'disagree' | 'acknowledge' | 'clarify'
  | 'correct_or_reformulate' | 'apologize' | 'thank' | 'greet' | 'farewell'
  | 'other' | 'unknown';

export interface CommunicativeActCandidate {
  act: CommunicativeActType;
  selectionStatus: 'selected' | 'plausible_alternative' | 'rejected';
  support?: ModelSupport;
}

export interface CommunicativeActAnnotation extends PragmaticAnnotationBase {
  type: 'communicative_act';
  candidates: CommunicativeActCandidate[];
}

export type PragmaticInterpretationType =
  | 'literal' | 'sarcastic' | 'ironic' | 'playful_teasing'
  | 'figurative_or_hyperbolic' | 'other_nonliteral' | 'unresolved';

export interface PragmaticInterpretationCandidate {
  interpretation: PragmaticInterpretationType;
  selectionStatus: 'selected' | 'plausible_alternative' | 'rejected';
  support?: ModelSupport;
}

export interface PragmaticInterpretationAnnotation extends PragmaticAnnotationBase {
  type: 'pragmatic_interpretation';
  candidates: PragmaticInterpretationCandidate[];
}

export type SeriousnessValue = 'serious' | 'mixed' | 'playful' | 'not_applicable' | 'unresolved';
export type DirectnessValue = 'direct' | 'mixed' | 'indirect' | 'not_applicable' | 'unresolved';
export type ForceModificationValue = 'mitigated' | 'neutral' | 'intensified' | 'mixed' | 'not_applicable' | 'unresolved';
export type StanceStrengthValue = 'tentative' | 'neutral' | 'certain' | 'mixed' | 'not_applicable' | 'unresolved';
export type PragmaticModifierName = 'seriousness' | 'directness' | 'force_modification' | 'stance_strength';
export type PragmaticModifierValue = SeriousnessValue | DirectnessValue | ForceModificationValue | StanceStrengthValue;

export interface PragmaticModifierAnnotation extends PragmaticAnnotationBase {
  type: 'pragmatic_modifier';
  modifier: PragmaticModifierName;
  value: PragmaticModifierValue;
  support?: ModelSupport;
}

export type AddresseeTargetType = 'participant' | 'participant_subset' | 'group' | 'broadcast_or_general' | 'self' | 'unknown';
export type AddresseeBasis = 'dyadic_default' | 'response_link' | 'explicit_name_or_vocative' | 'pronoun_or_reference' | 'local_context' | 'model_inference' | 'human' | 'unknown';

export interface AddresseeAnnotation extends PragmaticAnnotationBase {
  type: 'addressee';
  targetType: AddresseeTargetType;
  participantIds: string[];
  basis: AddresseeBasis[];
  support?: ModelSupport;
}

export type ResponseFunctionType = 'answers' | 'acknowledges' | 'accepts' | 'rejects' | 'agrees_with' | 'disagrees_with' | 'clarifies' | 'corrects' | 'continues' | 'reacts_to' | 'unresolved';

export interface ResponseFunctionCandidate {
  responseFunction: ResponseFunctionType;
  selectionStatus: 'selected' | 'plausible_alternative' | 'rejected';
  support?: ModelSupport;
}

export interface ResponseFunctionAnnotation extends PragmaticAnnotationBase {
  type: 'response_function';
  fromTurnId: string;
  toTurnId: string;
  responseLinkId?: string;
  candidates: ResponseFunctionCandidate[];
}

export type PragmaticIssueCode =
  | 'MODEL_OUTPUT_SCHEMA_INVALID'
  | 'UNKNOWN_LABEL_FROM_MODEL'
  | 'INVALID_SPAN'
  | 'UNKNOWN_PARTICIPANT_TARGET'
  | 'UNKNOWN_TURN_REFERENCE'
  | 'FORBIDDEN_CONTEXT_LEAKAGE'
  | 'FUTURE_CONTEXT_IN_PROSPECTIVE_MODE'
  | 'MODEL_TASK_UNSUPPORTED'
  | 'MODEL_EXECUTION_FAILED'
  | 'ANNOTATION_UNRESOLVED'
  | 'STRUCTURAL_INPUT_AMBIGUOUS'
  | 'OUT_OF_SCOPE_MODEL_OUTPUT';

export interface PragmaticIssue {
  id: string;
  runId: string;
  code: PragmaticIssueCode;
  severity: 'info' | 'warning' | 'error';
  targetTurnId?: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface PragmaticEvidenceEdge {
  id: string;
  fromId: string;
  fromType: 'communicative_act_annotation' | 'pragmatic_interpretation_annotation' | 'pragmatic_modifier_annotation' | 'addressee_annotation' | 'response_function_annotation';
  relation: 'derived_from' | 'supported_by' | 'targets' | 'interprets_response_to' | 'contextualized_by';
  toId: string;
  toType: 'message' | 'turn' | 'response_link' | 'interaction_episode' | 'participant';
  producer: ProducerRef;
  runId: string;
}

export interface PragmaticAnnotationSummary {
  targetTurnCount: number;
  communicativeActAnnotationCount: number;
  interpretationAnnotationCount: number;
  modifierAnnotationCount: number;
  addresseeAnnotationCount: number;
  responseFunctionAnnotationCount: number;
  resolvedAnnotationCount: number;
  ambiguousAnnotationCount: number;
  unresolvedAnnotationCount: number;
  spanAddressedAnnotationCount: number;
  turnLevelAnnotationCount: number;
  issueCount: number;
}

export interface PragmaticAnnotationResult {
  schemaVersion: string;
  producerVersion: string;
  conversationId: string;
  run: AnnotationRun;
  config: ResolvedPragmaticAnnotationConfig;
  configHash: string;
  communicativeActs: CommunicativeActAnnotation[];
  interpretations: PragmaticInterpretationAnnotation[];
  modifiers: PragmaticModifierAnnotation[];
  addressees: AddresseeAnnotation[];
  responseFunctions: ResponseFunctionAnnotation[];
  evidenceEdges: PragmaticEvidenceEdge[];
  issues: PragmaticIssue[];
  summary: PragmaticAnnotationSummary;
}

export interface PragmaticModelCapabilities {
  communicativeActs: boolean;
  interpretationCandidates: boolean;
  pragmaticModifiers: boolean;
  addressee: boolean;
  responseFunctions: boolean;
  spanOutput: boolean;
}

export interface ModelTurnContext {
  turnId: string;
  participantId: string;
  messages: Array<{ messageId: string; text: string }>;
  relativePosition: 'previous' | 'target' | 'following' | 'linked';
}

export interface ModelResponseLinkContext {
  responseLinkId: string;
  fromTurnId: string;
  toTurnId: string;
  basis: string;
  relation: 'responds_to' | 'unknown';
}

export interface PragmaticModelInput {
  conversationId: string;
  targetTurnId: string;
  mode: PragmaticAnalysisMode;
  turns: ModelTurnContext[];
  responseLinkCandidates: ModelResponseLinkContext[];
  tasks: PragmaticTaskConfig;
}

export interface PragmaticModelExecutionOptions {
  batchSize: number;
  seed?: number;
  temperature?: number;
}

export interface ModelAnnotationBase {
  target: AnnotationTarget;
  uncertainty: PragmaticUncertainty;
  evidenceRefs?: string[];
}

export interface ModelCommunicativeActOutput extends ModelAnnotationBase {
  type: 'communicative_act';
  candidates: CommunicativeActCandidate[];
}

export interface ModelInterpretationOutput extends ModelAnnotationBase {
  type: 'pragmatic_interpretation';
  candidates: PragmaticInterpretationCandidate[];
}

export interface ModelModifierOutput extends ModelAnnotationBase {
  type: 'pragmatic_modifier';
  modifier: PragmaticModifierName;
  value: PragmaticModifierValue;
  support?: ModelSupport;
}

export interface ModelAddresseeOutput extends ModelAnnotationBase {
  type: 'addressee';
  targetType: AddresseeTargetType;
  participantIds: string[];
  basis: AddresseeBasis[];
  support?: ModelSupport;
}

export interface ModelResponseFunctionOutput extends ModelAnnotationBase {
  type: 'response_function';
  fromTurnId: string;
  toTurnId: string;
  responseLinkId?: string;
  candidates: ResponseFunctionCandidate[];
}

export type ModelAnnotationOutput = ModelCommunicativeActOutput | ModelInterpretationOutput | ModelModifierOutput | ModelAddresseeOutput | ModelResponseFunctionOutput;

export interface PragmaticModelOutput {
  targetTurnId: string;
  annotations: ModelAnnotationOutput[];
}

export interface PragmaticModelAdapter {
  readonly adapterId: string;
  readonly adapterVersion: string;
  readonly modelId: string;
  readonly modelVersion?: string;
  readonly execution: 'local' | 'cloud' | 'stub';
  readonly capabilities: PragmaticModelCapabilities;
  readonly nondeterminism?: 'deterministic' | 'seeded_best_effort' | 'nondeterministic';
  annotate(inputs: PragmaticModelInput[], options: PragmaticModelExecutionOptions): Promise<PragmaticModelOutput[]>;
}

export interface PragmaticCorrection {
  id: string;
  targetAnnotationId: string;
  correctionType: 'replace' | 'add_candidate' | 'remove_candidate' | 'mark_ambiguous' | 'mark_unresolved';
  correctedValue: unknown;
  comment?: string;
  source: 'consumer';
}

export interface HumanAnnotation<T> {
  id: string;
  annotatorId: string;
  value: T;
  createdAt: string;
  modelPredictionExposedBeforeAnnotation: boolean;
  comment?: string;
}

export interface HumanAnnotationSet<T> {
  id: string;
  taskType: string;
  targetId: string;
  annotations: HumanAnnotation<T>[];
  agreementStatus: 'agreement' | 'partial_agreement' | 'disagreement';
  adjudicationId?: string;
}

export interface AnnotationAdjudication<T> {
  id: string;
  annotationSetId: string;
  value: T;
  rationale?: string;
  adjudicatorId: string;
}

export interface EngineIndexes {
  messages: Map<string, Message>;
  turns: Map<string, Turn>;
  responseLinks: Map<string, ResponseLink>;
  episodes: Map<string, InteractionEpisode>;
  participants: Map<string, Participant>;
}
