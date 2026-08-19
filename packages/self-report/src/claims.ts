import { stableId } from './hash.js';
import { SELF_REPORT_PRODUCER, SELF_REPORT_SCHEMA_VERSION } from './capture.js';
import { validateClaimInputs } from './validation.js';
import type {
  SelfReportClaim,
  SelfReportClaimInput,
  SelfReportEntry,
  SelfReportEvidenceEdge,
  SelfReportExtractionRun,
  SelfReportResult,
  StructureSelfReportOptions,
} from './types.js';

function edgeTarget(anchor: SelfReportClaimInput['anchorRefs'][number]): SelfReportEvidenceEdge['toType'] {
  if (anchor.objectType === 'self_report_entry') return 'self_report_entry';
  if (anchor.objectType === 'behavior_pattern') return 'behavior_pattern';
  if (anchor.objectType === 'semantic_social_event') return 'semantic_social_event';
  if (anchor.objectType === 'interaction_episode') return 'interaction_episode';
  if (anchor.objectType === 'message') return 'message';
  if (anchor.objectType === 'relationship') return 'relationship';
  return 'other';
}

export function structureSelfReport(
  entry: SelfReportEntry,
  claimInputs: SelfReportClaimInput[],
  options: StructureSelfReportOptions = {},
): SelfReportResult {
  const issues = validateClaimInputs(entry, claimInputs);
  if (issues.some((x) => x.severity === 'error')) {
    const error = new Error(issues.map((x) => x.message).join(' '));
    (error as Error & { issues?: typeof issues }).issues = issues;
    throw error;
  }
  const runBase = {
    entryId: entry.id,
    entryContentHash: entry.contentHash,
    method: options.method ?? 'explicit_user_structure',
    producer: SELF_REPORT_PRODUCER,
    adapterId: options.adapterId ?? null,
    adapterVersion: options.adapterVersion ?? null,
    modelId: options.modelId ?? null,
    modelVersion: options.modelVersion ?? null,
    nondeterminism: options.nondeterminism ?? 'deterministic',
    allowedContextSources: ['self_report_entry', 'explicit_anchor_ids'] as const,
  };
  const extractionRun: SelfReportExtractionRun = {
    id: stableId('srrun', 'self-report-extraction-run:v1', runBase),
    ...runBase,
    allowedContextSources: [...runBase.allowedContextSources],
  };

  const uniqueInputs: SelfReportClaimInput[] = [];
  const seen = new Set<string>();
  for (const input of claimInputs) {
    const key = JSON.stringify(input);
    if (!seen.has(key)) uniqueInputs.push(structuredClone(input));
    seen.add(key);
  }
  const claims: SelfReportClaim[] = uniqueInputs.map((input) => ({
    id: stableId('src', 'self-report-claim:v1', { entryId: entry.id, extractionRunId: extractionRun.id, input }),
    entryId: entry.id,
    subjectId: entry.subjectId,
    schemaVersion: SELF_REPORT_SCHEMA_VERSION,
    producer: SELF_REPORT_PRODUCER,
    extractionRunId: extractionRun.id,
    ...input,
  }));
  const resultId = stableId('srres', 'self-report-result:v1', { entryId: entry.id, extractionRunId: extractionRun.id, claimIds: claims.map((x) => x.id) });
  const evidenceEdges: SelfReportEvidenceEdge[] = [];
  const push = (edge: Omit<SelfReportEvidenceEdge, 'id' | 'producer'>) => evidenceEdges.push({
    id: stableId('sredge', 'self-report-evidence-edge:v1', edge),
    ...edge,
    producer: SELF_REPORT_PRODUCER,
  });
  push({
    fromId: resultId,
    fromType: 'self_report_result',
    relation: 'derived_from',
    toId: entry.id,
    toType: 'self_report_entry',
    externalChannel: 'self_report',
  });
  for (const claim of claims) {
    push({
      fromId: claim.id,
      fromType: 'self_report_claim',
      relation: 'derived_from',
      toId: entry.id,
      toType: 'self_report_entry',
      externalChannel: 'self_report',
    });
    for (const anchor of claim.anchorRefs) {
      push({
        fromId: claim.id,
        fromType: 'self_report_claim',
        relation: 'anchored_to',
        toId: anchor.objectId,
        toType: edgeTarget(anchor),
        externalChannel: anchor.channel,
      });
    }
  }
  return {
    id: resultId,
    sourceChannel: 'self_report',
    subjectId: entry.subjectId,
    entry: structuredClone(entry),
    extractionRun,
    claims,
    evidenceEdges,
    issues,
    schemaVersion: SELF_REPORT_SCHEMA_VERSION,
    producer: SELF_REPORT_PRODUCER,
  };
}
