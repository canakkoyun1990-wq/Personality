export const patterns = [
  'responsivity','reciprocity','conversation_initiation_tendency','repair_initiation_tendency','conflict_avoidance',
  'reassurance_seeking_tendency','self_disclosure_tendency','directness_tendency','boundary_setting_tendency','withdrawal_tendency',
];

export function pattern(type) {
  return { patternType:type, scopeLevel:'focal_general', supportRate:.5, sufficiency:'adequate', eligibleEvidenceCount:10,
    supportingCount:5,counterevidenceCount:5,ambiguousCount:0,excludedCount:0,dyadCount:2,temporalBinCount:2,
    observabilityStatus:'observed',evidenceScopeIds:['scope-1'],patternProducerVersion:'0.5.0',patternConfigHash:'cfg' };
}

export function bundle(over={}) {
  const base = {
    schemaVersion:'0.1.0',
    study:{studyId:'PBM-BF-CAL-PILOT-001',protocolVersion:'0.1',cohortId:'pilot-a',studyPhase:'pilot',featureSetVersion:'0.1',analysisManifestVersion:'0.1'},
    participant:{researchParticipantId:'rp-001',ageBand:'25-34',genderCategory:null,primaryLanguage:'de',additionalLanguages:[],recruitmentSource:'synthetic',consentVersion:'c-v1',consentedAt:'2026-08-18T17:00:00+02:00'},
    communication:{focalSubjectResearchId:'rp-001',observationWindow:{from:'2025-08-18',to:'2026-08-18',policyId:'pre-criterion-12m-v1'},
      conversations:[],dyads:[],focalGeneralPatterns:patterns.map(pattern)},
    questionnaire:{questionnaireResultId:'qres-1',subjectResearchId:'rp-001',instrumentId:'bfi-2',instrumentVersionId:'bfi-2-de-gesis-zis247-research-v1',definitionHash:'def-hash',administeredAt:'2026-08-18T17:00:00+02:00',
      domainScores:[],facetScores:[],completionStatus:'complete',scorabilityStatus:'scorable',responseQualityStatus:'not_assessed',measurementUseId:'quse-1',measurementRole:'calibration_training_target',modelExposure:'none'},
    split:null,
    processing:{repositoryCommit:'abc123',coreSchemaVersion:'0.1.0',whatsappParserVersion:'0.1.0',interactionStructureVersion:'0.2.0',pragmaticEngineVersion:'0.3.0',semanticBehaviorEngineVersion:'0.4.0',patternEngineVersion:'0.5.0',psychometricsVersion:'0.6.0',featureSetVersion:'0.1',observationWindowPolicyId:'pre-criterion-12m-v1',modelAdapterRefs:[],configHashes:{pattern:'cfg'},generatedAt:'2026-08-18T17:00:00+02:00'},
    privacy:{consentVersion:'c-v1',rawChatExported:false,rawTextCloudProcessing:false,counterpartDirectIdentifiersExported:false,pseudonymizationSchemeVersion:'p-v1',retentionPolicyId:'pending',dataControllerRef:'pending',legalBasisRef:'pending'},
  };
  return {...base,...over};
}
