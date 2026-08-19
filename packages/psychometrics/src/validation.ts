import { canonicalJson, sha256 } from './hash.js';
import type {
  QuestionnaireInstrument,
  QuestionnaireInstrumentVersion,
  QuestionnaireIssue,
  RegisteredQuestionnaireInstrument,
} from './types.js';

function issue(message: string, relatedIds: string[] = []): QuestionnaireIssue {
  return {
    code: 'INVALID_INSTRUMENT_DEFINITION',
    severity: 'error',
    message,
    relatedIds,
  };
}

export function computeDefinitionHash(
  instrument: QuestionnaireInstrument,
  version: QuestionnaireInstrumentVersion,
): string {
  const cleanVersion = { ...version };
  delete cleanVersion.definitionHash;
  return sha256(canonicalJson({ instrument, version: cleanVersion }));
}

export function validateInstrumentDefinition(
  instrument: QuestionnaireInstrument,
  version: QuestionnaireInstrumentVersion,
): QuestionnaireIssue[] {
  const issues: QuestionnaireIssue[] = [];
  if (version.instrumentId !== instrument.id) {
    issues.push(issue('Instrument version does not belong to instrument.', [instrument.id, version.id]));
  }

  const responseScaleIds = new Set<string>();
  for (const scale of version.responseScales) {
    if (responseScaleIds.has(scale.id)) issues.push(issue('Duplicate response scale id.', [scale.id]));
    responseScaleIds.add(scale.id);
    if (scale.options.length < 2) issues.push(issue('Response scale must have at least two options.', [scale.id]));
    const values = new Set<string>();
    for (const option of scale.options) {
      const key = JSON.stringify(option.value);
      if (values.has(key)) issues.push(issue('Duplicate response option value.', [scale.id]));
      values.add(key);
      if (!Number.isFinite(option.score)) issues.push(issue('Response option score must be finite.', [scale.id]));
    }
  }

  const itemIds = new Set<string>();
  const orders = new Set<number>();
  for (const item of version.items) {
    if (itemIds.has(item.id)) issues.push(issue('Duplicate item id.', [item.id]));
    itemIds.add(item.id);
    if (orders.has(item.order)) issues.push(issue('Duplicate item order.', [item.id]));
    orders.add(item.order);
    if (!responseScaleIds.has(item.responseScaleId)) {
      issues.push(issue('Item references unknown response scale.', [item.id, item.responseScaleId]));
    }
    if (!Number.isInteger(item.order) || item.order < 1) issues.push(issue('Item order must be a positive integer.', [item.id]));
  }

  const scaleIds = new Set<string>();
  for (const scale of version.scales) {
    if (scaleIds.has(scale.id)) issues.push(issue('Duplicate scoring scale id.', [scale.id]));
    scaleIds.add(scale.id);
  }
  for (const scale of version.scales) {
    if (scale.parentScaleId && !scaleIds.has(scale.parentScaleId)) {
      issues.push(issue('Scale parent does not exist.', [scale.id, scale.parentScaleId]));
    }
    if (scale.itemRules.length === 0) issues.push(issue('Scale must reference at least one item.', [scale.id]));
    const seenRuleItems = new Set<string>();
    for (const rule of scale.itemRules) {
      if (!itemIds.has(rule.itemId)) issues.push(issue('Scale references unknown item.', [scale.id, rule.itemId]));
      if (seenRuleItems.has(rule.itemId)) issues.push(issue('Scale references the same item more than once.', [scale.id, rule.itemId]));
      seenRuleItems.add(rule.itemId);
      if (rule.weight !== undefined && (!Number.isFinite(rule.weight) || rule.weight <= 0)) {
        issues.push(issue('Item weight must be finite and positive.', [scale.id, rule.itemId]));
      }
    }
    if (scale.missing.strategy === 'minimum_answered_mean') {
      if (scale.aggregation !== 'mean') issues.push(issue('minimum_answered_mean requires mean aggregation.', [scale.id]));
      if (
        !Number.isInteger(scale.missing.minimumAnswered) ||
        scale.missing.minimumAnswered < 1 ||
        scale.missing.minimumAnswered > scale.itemRules.length
      ) {
        issues.push(issue('minimumAnswered is outside the scale item count.', [scale.id]));
      }
    }
  }
  return issues;
}

export function registerInstrumentVersion(
  instrument: QuestionnaireInstrument,
  version: QuestionnaireInstrumentVersion,
): RegisteredQuestionnaireInstrument {
  const issues = validateInstrumentDefinition(instrument, version);
  if (issues.length) {
    const error = new Error(issues.map((x) => x.message).join(' '));
    (error as Error & { issues?: QuestionnaireIssue[] }).issues = issues;
    throw error;
  }
  const definitionHash = computeDefinitionHash(instrument, version);
  return {
    instrument: structuredClone(instrument),
    version: { ...structuredClone(version), definitionHash },
    definitionHash,
  };
}
