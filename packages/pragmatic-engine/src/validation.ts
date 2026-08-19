import type {
  AnnotationTarget,
  CommunicativeActType,
  ModelAnnotationOutput,
  PragmaticAnnotationInput,
  PragmaticIssue,
  PragmaticModelOutput,
  ResolvedPragmaticAnnotationConfig,
  EngineIndexes,
  PragmaticModifierName,
  PragmaticModifierValue,
  PragmaticInterpretationType,
  ResponseFunctionType,
  AddresseeTargetType,
  AddresseeBasis,
} from './types.js';
import { codePointLength, makeId } from './utils.js';

const ACTS = new Set<CommunicativeActType>([
  'inform','question','answer','request','suggest','offer','commit','accept','reject','agree','disagree','acknowledge','clarify','correct_or_reformulate','apologize','thank','greet','farewell','other','unknown'
]);
const INTERPRETATIONS = new Set<PragmaticInterpretationType>(['literal','sarcastic','ironic','playful_teasing','figurative_or_hyperbolic','other_nonliteral','unresolved']);
const MODIFIERS = new Set<PragmaticModifierName>(['seriousness','directness','force_modification','stance_strength']);
const MODIFIER_VALUES = new Set<PragmaticModifierValue>(['serious','mixed','playful','not_applicable','unresolved','direct','indirect','mitigated','neutral','intensified','tentative','certain']);
const RESPONSE_FUNCTIONS = new Set<ResponseFunctionType>(['answers','acknowledges','accepts','rejects','agrees_with','disagrees_with','clarifies','corrects','continues','reacts_to','unresolved']);
const TARGET_TYPES = new Set<AddresseeTargetType>(['participant','participant_subset','group','broadcast_or_general','self','unknown']);
const ADDRESSEE_BASES = new Set<AddresseeBasis>(['dyadic_default','response_link','explicit_name_or_vocative','pronoun_or_reference','local_context','model_inference','human','unknown']);
const OUT_OF_SCOPE_TYPES = new Set(['social_event','semantic_social_event','behavior_observation','behavior_pattern','trait_estimate','relational_estimate','personality_score','attachment_score']);

function issue(runId: string, code: PragmaticIssue['code'], targetTurnId: string | undefined, message: string, details?: Record<string, unknown>): PragmaticIssue {
  return {
    id: makeId('pissue', runId, code, targetTurnId ?? '', message, JSON.stringify(details ?? {})),
    runId,
    code,
    severity: code === 'ANNOTATION_UNRESOLVED' || code === 'STRUCTURAL_INPUT_AMBIGUOUS' ? 'warning' : 'error',
    ...(targetTurnId ? { targetTurnId } : {}),
    message,
    ...(details ? { details } : {}),
  };
}

function validateTarget(target: AnnotationTarget, targetTurnId: string, indexes: EngineIndexes): string | null {
  if (target.kind === 'turn') {
    return indexes.turns.has(target.turnId) && target.turnId === targetTurnId ? null : 'Unknown or mismatched turn target.';
  }
  if (target.kind === 'message') {
    const msg = indexes.messages.get(target.messageId);
    const turn = indexes.turns.get(targetTurnId);
    return msg && turn?.messageIds.includes(msg.id) ? null : 'Unknown or non-target message reference.';
  }
  const turn = indexes.turns.get(target.turnId);
  const msg = indexes.messages.get(target.span.messageId);
  if (!turn || target.turnId !== targetTurnId || !msg || !turn.messageIds.includes(msg.id)) return 'Unknown or mismatched span target.';
  const n = codePointLength(msg.text);
  if (target.span.startCodePoint < 0 || target.span.endCodePoint <= target.span.startCodePoint || target.span.endCodePoint > n) return 'Span is outside canonical message text.';
  return null;
}

function isOutOfScopeAnnotation(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const type = (value as { type?: unknown }).type;
  return typeof type === 'string' && OUT_OF_SCOPE_TYPES.has(type);
}


export function validateModelOutputs(
  outputs: PragmaticModelOutput[],
  input: PragmaticAnnotationInput,
  config: ResolvedPragmaticAnnotationConfig,
  indexes: EngineIndexes,
  runId: string,
): { valid: PragmaticModelOutput[]; issues: PragmaticIssue[] } {
  const valid: PragmaticModelOutput[] = [];
  const issues: PragmaticIssue[] = [];
  const turnOrder = new Map(input.interaction.turns.map((t, i) => [t.id, i]));

  for (const output of outputs) {
    if (!indexes.turns.has(output.targetTurnId)) {
      issues.push(issue(runId, 'UNKNOWN_TURN_REFERENCE', output.targetTurnId, 'Model output referenced an unknown target turn.'));
      continue;
    }
    const cleanAnnotations: ModelAnnotationOutput[] = [];
    for (const ann of output.annotations) {
      if (isOutOfScopeAnnotation(ann)) {
        issues.push(issue(runId, 'OUT_OF_SCOPE_MODEL_OUTPUT', output.targetTurnId, 'Model output contained a label outside the V0.3 domain contract.'));
        continue;
      }
      const targetError = validateTarget(ann.target, output.targetTurnId, indexes);
      if (targetError) {
        issues.push(issue(runId, ann.target.kind === 'span' ? 'INVALID_SPAN' : 'MODEL_OUTPUT_SCHEMA_INVALID', output.targetTurnId, targetError));
        continue;
      }

      let invalid = false;
      if (ann.type === 'communicative_act') {
        invalid = ann.candidates.length === 0 || ann.candidates.some((c) => !ACTS.has(c.act));
      } else if (ann.type === 'pragmatic_interpretation') {
        invalid = ann.candidates.length === 0 || ann.candidates.some((c) => !INTERPRETATIONS.has(c.interpretation));
      } else if (ann.type === 'pragmatic_modifier') {
        invalid = !MODIFIERS.has(ann.modifier) || !MODIFIER_VALUES.has(ann.value);
      } else if (ann.type === 'addressee') {
        invalid = !TARGET_TYPES.has(ann.targetType) || ann.basis.some((b) => !ADDRESSEE_BASES.has(b));
        if (!invalid && ann.participantIds.some((id) => !indexes.participants.has(id))) {
          issues.push(issue(runId, 'UNKNOWN_PARTICIPANT_TARGET', output.targetTurnId, 'Model output referenced an unknown participant target.'));
          continue;
        }
      } else if (ann.type === 'response_function') {
        invalid = ann.candidates.length === 0 || ann.candidates.some((c) => !RESPONSE_FUNCTIONS.has(c.responseFunction));
        if (!indexes.turns.has(ann.fromTurnId) || !indexes.turns.has(ann.toTurnId) || ann.fromTurnId !== output.targetTurnId) {
          issues.push(issue(runId, 'UNKNOWN_TURN_REFERENCE', output.targetTurnId, 'Response function referenced an unknown or mismatched turn.'));
          continue;
        }
        if (ann.responseLinkId && !indexes.responseLinks.has(ann.responseLinkId)) {
          issues.push(issue(runId, 'UNKNOWN_TURN_REFERENCE', output.targetTurnId, 'Response function referenced an unknown response link.'));
          continue;
        }
        if (config.mode === 'prospective' && (turnOrder.get(ann.toTurnId) ?? Infinity) > (turnOrder.get(output.targetTurnId) ?? -1)) {
          issues.push(issue(runId, 'FUTURE_CONTEXT_IN_PROSPECTIVE_MODE', output.targetTurnId, 'Prospective model output referenced a future turn.'));
          continue;
        }
      } else {
        invalid = true;
      }

      if (invalid) {
        issues.push(issue(runId, 'UNKNOWN_LABEL_FROM_MODEL', output.targetTurnId, 'Model output contained an unknown or invalid V0.3 label.'));
        continue;
      }
      cleanAnnotations.push(ann);
    }
    valid.push({ targetTurnId: output.targetTurnId, annotations: cleanAnnotations });
  }
  return { valid, issues };
}

export function validateProspectiveInputs(modelInputs: Array<{ targetTurnId: string; turns: Array<{ turnId: string; relativePosition: string }> }>, input: PragmaticAnnotationInput, runId: string): PragmaticIssue[] {
  const order = new Map(input.interaction.turns.map((t, i) => [t.id, i]));
  const issues: PragmaticIssue[] = [];
  for (const mi of modelInputs) {
    const targetIndex = order.get(mi.targetTurnId) ?? -1;
    for (const t of mi.turns) {
      if ((order.get(t.turnId) ?? -1) > targetIndex || t.relativePosition === 'following') {
        issues.push(issue(runId, 'FUTURE_CONTEXT_IN_PROSPECTIVE_MODE', mi.targetTurnId, 'Prospective adapter input contained future context.'));
      }
    }
  }
  return issues;
}
