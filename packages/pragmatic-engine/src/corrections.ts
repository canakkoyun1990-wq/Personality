import type { PragmaticCorrection } from './types.js';
import { makeId, stableStringify } from './utils.js';

export function createPragmaticCorrection(input: Omit<PragmaticCorrection, 'id' | 'source'>): PragmaticCorrection {
  return {
    id: makeId('pcorr', input.targetAnnotationId, input.correctionType, stableStringify(input.correctedValue), input.comment ?? ''),
    ...input,
    source: 'consumer',
  };
}

export function applyCorrectionOverlay<T extends { id: string }>(automaticAnnotation: T, correction: PragmaticCorrection): { automatic: T; correction: PragmaticCorrection } {
  if (correction.targetAnnotationId !== automaticAnnotation.id) throw new Error('Correction targets another annotation.');
  return { automatic: automaticAnnotation, correction };
}
