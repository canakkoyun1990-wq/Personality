import { canonicalJson, sha256 } from './hash.js';
import type { IntegrationPlan, IntegrationResearchContext } from './types.js';

export const INTEGRATION_SCHEMA_VERSION = '0.8.0';
export const INTEGRATION_PRODUCER = { name: 'integration-engine', version: '0.8.0' } as const;

export function resolveResearchContext(plan: IntegrationPlan): IntegrationResearchContext {
  return plan.researchContext ?? { purpose: 'none', studyId: null, modelGenerationId: null };
}

export function computePlanHash(plan: IntegrationPlan): string {
  return sha256(canonicalJson({
    id: plan.id,
    version: plan.version,
    definitions: plan.definitions,
    researchContext: resolveResearchContext(plan),
  }));
}
