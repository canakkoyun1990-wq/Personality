export function pattern(overrides = {}) {
  return {
    id: 'pat_1',
    patternType: 'conflict_avoidance',
    scopeLevel: 'focal_general',
    focalSubjectId: 'subject_1',
    counterpartSubjectId: null,
    relationshipType: null,
    relationshipIds: [],
    conversationIds: ['conv_1'],
    evidenceBalance: 'support_dominant',
    distribution: {
      supportRate: 0.75,
      eligibleCount: 12,
      supportingCount: 9,
      counterevidenceCount: 3,
      ambiguousCount: 0,
    },
    sufficiency: { overall: 'adequate' },
    uncertainty: { status: 'resolved', reasons: [] },
    evidenceScope: {
      evidenceScopeIds: ['scope_1'],
      channels: ['whatsapp'],
      observedPeriod: { from: '2025-01-01T00:00:00', to: '2026-08-01T00:00:00' },
      mediaIncluded: false,
      callsObserved: false,
      offlineInteractionsObserved: false,
      knownMissingChannels: [],
    },
    ...overrides,
  };
}

export function patternResult(patterns = [pattern()], overrides = {}) {
  return { run: { id: 'prun_1' }, patterns, ...overrides };
}

export function claim(overrides = {}) {
  return {
    id: 'claim_1',
    subjectId: 'subject_1',
    claimType: 'behavioral_tendency',
    statement: 'I tend to avoid conflict.',
    stance: 'asserted',
    temporalScope: { kind: 'habitual_general', status: 'explicit' },
    contextScope: {
      relationshipIds: [],
      relationshipTypes: [],
      situationTags: [],
      channelTags: [],
      scopeStatus: 'explicit',
    },
    constructTags: ['conflict_avoidance'],
    anchorRefs: [],
    ...overrides,
  };
}

export function selfReportResult(claims = [claim()], overrides = {}) {
  return { id: 'srres_1', sourceChannel: 'self_report', subjectId: 'subject_1', claims, ...overrides };
}

export function questionnaireResult(overrides = {}) {
  return {
    id: 'qres_1',
    sourceChannel: 'questionnaire',
    subjectId: 'subject_1',
    instrumentVersionId: 'ipip50_en_v1',
    scaleScores: [{ scaleId: 'extraversion', status: 'scored', score: 37 }],
    referenceComparisons: [{ referenceSetId: 'ref_1', scaleId: 'extraversion', zScore: 1.2, percentile: 88, status: 'computed' }],
    ...overrides,
  };
}

export function measurementUse(overrides = {}) {
  return {
    id: 'quse_1',
    questionnaireResultId: 'qres_1',
    role: 'independent_user_measurement',
    studyId: null,
    split: 'none',
    cohort: null,
    modelExposure: [],
    ...overrides,
  };
}

export function questionnaireInput(result = questionnaireResult(), uses = [measurementUse()]) {
  return { result, measurementUses: uses };
}

export function behaviorDefinition(overrides = {}) {
  return {
    id: 'behavior.conflict_avoidance',
    label: 'Conflict avoidance',
    family: 'behavioral',
    communicationPatternType: 'conflict_avoidance',
    selfReport: {
      constructTags: ['conflict_avoidance'],
      allowedClaimTypes: ['behavioral_tendency', 'self_description', 'context_difference'],
    },
    questionnaireBindings: [],
    allowedPairs: ['communication_self_report'],
    sourceRef: 'V0.8 spec',
    ...overrides,
  };
}

export function questionnaireDefinition(overrides = {}) {
  return {
    id: 'big_five.extraversion',
    label: 'Extraversion',
    family: 'psychometric',
    communicationPatternType: null,
    selfReport: {
      constructTags: ['big_five.extraversion'],
      allowedClaimTypes: ['self_description', 'behavioral_tendency'],
    },
    questionnaireBindings: [{
      instrumentVersionId: 'ipip50_en_v1',
      scaleId: 'extraversion',
      interpretation: {
        kind: 'reference_z_band',
        referenceSetId: 'ref_1',
        neutralBandAbsZ: 0.5,
        higherRepresents: 'positive',
        sourceRef: 'synthetic reference rule',
      },
    }],
    allowedPairs: ['questionnaire_self_report'],
    sourceRef: 'V0.8 spec',
    ...overrides,
  };
}

export function plan(definitions = [behaviorDefinition()], overrides = {}) {
  return { id: 'plan_1', version: '1', definitions, ...overrides };
}

export function input(overrides = {}) {
  return {
    subjectId: 'subject_1',
    patternResults: [patternResult()],
    questionnaireInputs: [],
    selfReportResults: [selfReportResult()],
    ...overrides,
  };
}

export function qSelfReportClaim(overrides = {}) {
  return claim({
    id: 'claim_q1',
    claimType: 'self_description',
    statement: 'I am extraverted.',
    constructTags: ['big_five.extraversion'],
    ...overrides,
  });
}

export function qInput(overrides = {}) {
  return input({
    patternResults: [],
    questionnaireInputs: [questionnaireInput()],
    selfReportResults: [selfReportResult([qSelfReportClaim()])],
    ...overrides,
  });
}
