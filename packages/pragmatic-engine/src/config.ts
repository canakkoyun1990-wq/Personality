import type { PragmaticAnnotationOptions, ResolvedPragmaticAnnotationConfig } from './types.js';
import { sha256, stableStringify } from './utils.js';

export const DEFAULT_CONFIG: ResolvedPragmaticAnnotationConfig = {
  mode: 'prospective',
  context: {
    maxPreviousTurns: 8,
    maxFollowingTurns: 4,
    includeResponseLinkTargets: true,
    maxLinkedTurns: 4,
    stayWithinSession: true,
  },
  tasks: {
    communicativeActs: true,
    interpretationCandidates: true,
    pragmaticModifiers: true,
    addressee: true,
    responseFunctions: true,
  },
  execution: {
    batchSize: 16,
    allowCloudAdapter: false,
  },
};

export function resolveConfig(options: PragmaticAnnotationOptions = {}): ResolvedPragmaticAnnotationConfig {
  const resolved: ResolvedPragmaticAnnotationConfig = {
    mode: options.mode ?? DEFAULT_CONFIG.mode,
    context: { ...DEFAULT_CONFIG.context, ...options.context },
    tasks: { ...DEFAULT_CONFIG.tasks, ...options.tasks },
    execution: { ...DEFAULT_CONFIG.execution, ...options.execution },
  };
  if (resolved.context.maxPreviousTurns < 0 || resolved.context.maxFollowingTurns < 0 || resolved.context.maxLinkedTurns < 0) {
    throw new Error('Context limits must be non-negative.');
  }
  if (resolved.execution.batchSize <= 0) throw new Error('batchSize must be positive.');
  return resolved;
}

export function configHash(config: ResolvedPragmaticAnnotationConfig): string {
  return sha256(stableStringify(config));
}
