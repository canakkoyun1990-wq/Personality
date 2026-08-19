import type { AnnotationAdjudication, HumanAnnotation, HumanAnnotationSet } from './types.js';
import { makeId, stableStringify } from './utils.js';

export function createHumanAnnotation<T>(input: Omit<HumanAnnotation<T>, 'id'>): HumanAnnotation<T> {
  return { id: makeId('hann', input.annotatorId, input.createdAt, stableStringify(input.value)), ...input };
}

export function createHumanAnnotationSet<T>(taskType: string, targetId: string, annotations: HumanAnnotation<T>[]): HumanAnnotationSet<T> {
  const values = annotations.map((a) => stableStringify(a.value));
  const unique = new Set(values);
  const agreementStatus: HumanAnnotationSet<T>['agreementStatus'] = unique.size <= 1 ? 'agreement' : 'disagreement';
  return {
    id: makeId('hset', taskType, targetId, ...annotations.map((a) => a.id)),
    taskType,
    targetId,
    annotations: [...annotations],
    agreementStatus,
  };
}

export function adjudicateHumanAnnotations<T>(annotationSetId: string, value: T, adjudicatorId: string, rationale?: string): AnnotationAdjudication<T> {
  return {
    id: makeId('hadj', annotationSetId, adjudicatorId, stableStringify(value), rationale ?? ''),
    annotationSetId,
    value,
    ...(rationale ? { rationale } : {}),
    adjudicatorId,
  };
}
