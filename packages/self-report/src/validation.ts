import type { SelfReportClaimInput, SelfReportEntry, SelfReportIssue, SelfReportModelSupport, SelfReportTemporalScope } from './types.js';

function issue(code: SelfReportIssue['code'], severity: SelfReportIssue['severity'], message: string, ids: string[] = []): SelfReportIssue {
  return { code, severity, message, relatedIds: ids };
}

function validTemporalScope(scope: SelfReportTemporalScope): boolean {
  if (scope.kind !== 'bounded_period') return true;
  if (scope.from && Number.isNaN(Date.parse(scope.from))) return false;
  if (scope.to && Number.isNaN(Date.parse(scope.to))) return false;
  if (scope.from && scope.to && Date.parse(scope.from) > Date.parse(scope.to)) return false;
  return true;
}

function validSupport(support: SelfReportModelSupport | undefined): boolean {
  if (!support) return true;
  if (support.score !== undefined && (!Number.isFinite(support.score) || (support.scale === 'normalized_0_1' && (support.score < 0 || support.score > 1)))) return false;
  if (support.calibrationStatus === 'calibrated' && !support.calibrationRef) return false;
  return true;
}

export function validateClaimInputs(entry: SelfReportEntry, claims: SelfReportClaimInput[]): SelfReportIssue[] {
  const issues: SelfReportIssue[] = [];
  const seen = new Set<string>();
  for (const [index, claim] of claims.entries()) {
    const ref = `${entry.id}:claim:${index}`;
    if (!claim.statement.trim()) issues.push(issue('CLAIM_STATEMENT_EMPTY', 'error', 'Structured claim statement cannot be empty.', [ref]));
    if (!validTemporalScope(claim.temporalScope)) issues.push(issue('TEMPORAL_SCOPE_INVALID', 'error', 'Claim temporal scope is invalid.', [ref]));
    if (!validSupport(claim.support)) issues.push(issue('MODEL_SUPPORT_INVALID', 'error', 'Model support metadata is invalid.', [ref]));
    const key = JSON.stringify({
      claimType: claim.claimType,
      targetType: claim.targetType,
      statement: claim.statement,
      stance: claim.stance,
      temporalScope: claim.temporalScope,
      contextScope: claim.contextScope,
      constructTags: [...claim.constructTags].sort(),
      anchorRefs: [...claim.anchorRefs].sort((a, b) => `${a.channel}:${a.objectType}:${a.objectId}`.localeCompare(`${b.channel}:${b.objectType}:${b.objectId}`)),
    });
    if (seen.has(key)) issues.push(issue('DUPLICATE_CLAIM', 'warning', 'Duplicate structured claim preserved only once.', [ref]));
    seen.add(key);
  }
  const anchors = claims.flatMap((x) => x.anchorRefs);
  if (entry.elicitation.mode === 'pattern_feedback' && !anchors.some((x) => x.channel === 'communication' && x.objectType === 'behavior_pattern')) {
    issues.push(issue('PATTERN_FEEDBACK_REQUIRES_ANCHOR', 'error', 'Pattern feedback requires an explicit behavior-pattern anchor id.', [entry.id]));
  }
  if (entry.elicitation.mode === 'event_feedback' && !anchors.some((x) => x.channel === 'communication' && ['semantic_social_event', 'interaction_episode', 'message'].includes(x.objectType))) {
    issues.push(issue('EVENT_FEEDBACK_REQUIRES_ANCHOR', 'error', 'Event feedback requires an explicit communication evidence anchor id.', [entry.id]));
  }
  return issues;
}
