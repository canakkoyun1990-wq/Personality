export function makeDataset(name, partnerSubject = `person-${name}`, options = {}) {
  const conversationId = `cv-${name}`;
  const me = `pt-${name}-me`;
  const partner = `pt-${name}-partner`;
  const scopeId = `scope-${name}`;
  const dataset = {
    pMe: me,
    pPartner: partner,
    partnerSubject,
    semanticBehavior: {
      conversationId,
      run: { id: `srun-${name}` },
      configHash: `sbh-${name}`,
      evidenceScope: {
        id: scopeId,
        channels: ['whatsapp'],
        observedPeriod: { from: options.from ?? '2026-01-01T10:00', to: options.to ?? '2026-12-31T10:00' },
        mediaIncluded: options.mediaIncluded ?? false,
        callsObserved: options.callsObserved ?? false,
        offlineInteractionsObserved: options.offlineInteractionsObserved ?? false,
        knownMissingChannels: options.knownMissingChannels ?? [],
      },
      events: [],
      observations: [],
      opportunities: [],
    },
  };
  return dataset;
}

export function addEvent(dataset, id, time = '2026-01-15T10:00', families = ['request_response_sequence']) {
  const event = {
    id,
    timeRange: { from: time, to: time },
    familyCandidates: families.map((family) => ({ family, selectionStatus: 'selected' })),
  };
  dataset.semanticBehavior.events.push(event);
  return event;
}

export function addObservation(dataset, id, eventId, behaviorType, actorId = dataset.pMe, targetIds = [dataset.pPartner], pragmaticAnnotationIds = []) {
  const observation = {
    id,
    behaviorType,
    actorId,
    targetIds,
    socialEventId: eventId,
    pragmaticAnnotationIds,
    evidenceScopeId: dataset.semanticBehavior.evidenceScope.id,
    occurrence: 'observed',
    uncertainty: { status: 'resolved', reasons: [] },
  };
  dataset.semanticBehavior.observations.push(observation);
  return observation;
}

export function addOpportunity(dataset, id, eventId, opportunityType, outcomeStatus, observedBehaviorIds = [], actorId = dataset.pMe, targetIds = [dataset.pPartner], status = 'present') {
  const opportunity = {
    id,
    opportunityType,
    actorId,
    targetIds,
    socialEventId: eventId,
    status,
    outcomeStatus,
    observedBehaviorIds,
    evidenceScopeId: dataset.semanticBehavior.evidenceScope.id,
    uncertainty: { status: status === 'uncertain' ? 'ambiguous' : 'resolved', reasons: [] },
  };
  dataset.semanticBehavior.opportunities.push(opportunity);
  return opportunity;
}

export function addInteraction(dataset, sessions) {
  const turns = [];
  const builtSessions = [];
  let n = 0;
  for (const session of sessions) {
    n += 1;
    const firstTurnId = `turn-${dataset.semanticBehavior.conversationId}-${n}-1`;
    const secondTurnId = `turn-${dataset.semanticBehavior.conversationId}-${n}-2`;
    turns.push({ id: firstTurnId, participantId: session.first === 'focal' ? dataset.pMe : dataset.pPartner });
    turns.push({ id: secondTurnId, participantId: session.first === 'focal' ? dataset.pPartner : dataset.pMe });
    builtSessions.push({
      id: `session-${dataset.semanticBehavior.conversationId}-${n}`,
      turnIds: [firstTurnId, secondTurnId],
      boundaryStatus: session.ambiguous ? 'ambiguous' : 'resolved',
      uncertainty: { status: session.ambiguous ? 'ambiguous' : 'resolved', reasons: session.ambiguous ? ['boundary_threshold_dependent'] : [] },
      timeRange: { from: session.time, to: session.time },
    });
  }
  dataset.interaction = {
    conversationId: dataset.semanticBehavior.conversationId,
    configHash: `int-${dataset.semanticBehavior.conversationId}`,
    turns,
    sessions: builtSessions,
  };
  return dataset.interaction;
}

export function addPragmatic(dataset, modifiers) {
  dataset.pragmatic = {
    conversationId: dataset.semanticBehavior.conversationId,
    run: { id: `prag-${dataset.semanticBehavior.conversationId}` },
    modifiers: modifiers.map((modifier, index) => ({ id: modifier.id ?? `mod-${dataset.semanticBehavior.conversationId}-${index}`, modifier: 'directness', value: modifier.value })),
  };
  return dataset.pragmatic;
}

export function identityFor(datasets, focalSubjectId = 'subject-me', overrides = []) {
  const bindings = [];
  for (const dataset of datasets) {
    bindings.push({ conversationId: dataset.semanticBehavior.conversationId, participantId: dataset.pMe, subjectId: focalSubjectId, role: 'focal', status: 'resolved', source: 'explicit_user' });
    bindings.push({ conversationId: dataset.semanticBehavior.conversationId, participantId: dataset.pPartner, subjectId: dataset.partnerSubject, role: 'counterpart', status: 'resolved', source: 'explicit_user' });
  }
  for (const override of overrides) {
    const index = bindings.findIndex((binding) => binding.conversationId === override.conversationId && binding.participantId === override.participantId);
    if (index >= 0) bindings[index] = { ...bindings[index], ...override };
    else bindings.push(override);
  }
  return { focalSubjectId, bindings };
}

export function inputFor(datasets, options = {}) {
  return {
    datasets: datasets.map((dataset) => ({
      semanticBehavior: dataset.semanticBehavior,
      ...(dataset.interaction ? { interaction: dataset.interaction } : {}),
      ...(dataset.pragmatic ? { pragmatic: dataset.pragmatic } : {}),
    })),
    identity: options.identity ?? identityFor(datasets),
    ...(options.relationships ? { relationships: options.relationships } : {}),
  };
}

export const tiny = {
  sufficiency: {
    minimumEligibleEvidence: 1,
    adequateEligibleEvidence: 2,
    minimumDyadsForFocalGeneral: 2,
    adequateDyadsForFocalGeneral: 2,
    minimumRelationshipsPerType: 2,
    minimumTemporalBins: 2,
    minimumEligiblePerTemporalBin: 1,
  },
  temporal: {
    binning: 'calendar_month',
    stabilityRangeThreshold: 0.2,
    changeDeltaThreshold: 0.2,
  },
};

export function pattern(result, type, scope = 'conversation', counterpart = null, relationshipType = null) {
  return result.patterns.find((item) => item.patternType === type && item.scopeLevel === scope && item.counterpartSubjectId === counterpart && item.relationshipType === relationshipType);
}
