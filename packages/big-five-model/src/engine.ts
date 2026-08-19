import { BIG_FIVE_PRODUCER, BIG_FIVE_SCHEMA_VERSION } from './config.js';
import { stableId } from './hash.js';
import { validateBigFiveModelDefinition, validateInferenceBoundary } from './validation.js';
import type {
  BigFiveInferenceContext,
  BigFiveInferenceInput,
  BigFiveInferenceResult,
  FeatureContractRef,
  NumericTraitEquation,
  TargetValidationRecord,
  TraitEvidenceItem,
  TraitEstimate,
  TraitTarget,
  UpstreamBehaviorPattern,
} from './types.js';

function pickPattern(patterns:UpstreamBehaviorPattern[], type:string, scopes:string[]):UpstreamBehaviorPattern|null {
  const candidates=patterns.filter(p=>p.patternType===type && scopes.includes(p.scopeLevel) && p.focalSubjectId);
  const rank=(p:UpstreamBehaviorPattern)=>p.scopeLevel==='focal_general'?4:p.scopeLevel==='relationship_type'?3:p.scopeLevel==='dyad'?2:1;
  return candidates.sort((a,b)=>rank(b)-rank(a)||b.distribution.eligibleCount-a.distribution.eligibleCount||a.id.localeCompare(b.id))[0]??null;
}
function evidenceDirection(p:UpstreamBehaviorPattern, mappingDirection:'positive'|'negative'):'positive'|'negative'|'mixed'|'unknown' {
  let d:'positive'|'negative'|'mixed'|'unknown'=p.evidenceBalance==='support_dominant'?'positive':p.evidenceBalance==='counterevidence_dominant'?'negative':p.evidenceBalance==='mixed'?'mixed':'unknown';
  if(mappingDirection==='negative') d=d==='positive'?'negative':d==='negative'?'positive':d;
  return d;
}
function sameTarget(a:TraitTarget,b:TraitTarget):boolean { return JSON.stringify(a)===JSON.stringify(b); }

function featureContractCompatible(contract:FeatureContractRef|undefined, context:BigFiveInferenceContext|undefined):boolean {
  if(!contract) return true;
  if(!context) return false;
  return contract.featureSetId===context.featureSetId && contract.featureSetVersion===context.featureSetVersion && contract.featureSetHash===context.featureSetHash && contract.requiredPatternProducerVersion===context.patternProducerVersion && contract.patternConfigCompatibility===context.patternConfigCompatibility;
}

function validationRecordFor(
  model:BigFiveInferenceInput['model'],
  equation:NumericTraitEquation,
  target:TraitTarget,
  context:BigFiveInferenceContext|undefined,
):TargetValidationRecord|null {
  if(!context) return null;
  const candidates=(model.validationRecords??[]).filter(record=>
    record.modelId===model.id &&
    record.modelVersion===model.version &&
    record.modelGenerationId===equation.training.modelGenerationId &&
    sameTarget(record.target,target) &&
    (record.status==='held_out_supported'||record.status==='externally_replicated') &&
    equation.training.targetInstrumentVersionIds.includes(record.criterion.instrumentVersionId) &&
    (!equation.extendedTraining || equation.extendedTraining.targetDefinitionHashes.includes(record.criterion.definitionHash)) &&
    record.scope.patternScopeLevels.includes('focal_general') &&
    record.scope.language.includes(context.language) &&
    record.scope.populationRef===context.populationRef &&
    record.scope.communicationPlatform.includes(context.communicationPlatform) &&
    record.scope.observationWindowPolicyId===context.observationWindowPolicyId &&
    record.scope.evidenceEligibilityPolicyId===context.evidenceEligibilityPolicyId
  );
  return candidates.sort((a,b)=>a.status===b.status?a.id.localeCompare(b.id):a.status==='externally_replicated'?-1:1)[0]??null;
}

export function inferBigFiveFromPatterns(input: BigFiveInferenceInput & Record<string, unknown>): BigFiveInferenceResult {
  const boundary=validateInferenceBoundary(input); const modelIssues=validateBigFiveModelDefinition(input.model);
  if(boundary.length||modelIssues.length) throw new Error([...boundary,...modelIssues].join(','));
  const patterns=input.patternResults.flatMap(r=>r.patterns).filter(p=>p.focalSubjectId===input.subjectId);
  const evidence:TraitEvidenceItem[]=[];
  for(const m of input.model.directionalMappings){
    const p=pickPattern(patterns,m.patternType,m.allowedScopeLevels);
    let status:TraitEvidenceItem['status']='missing'; let direction:TraitEvidenceItem['direction']='unknown'; const rationale:string[]=[];
    if(p){ if(p.uncertainty.status==='not_observable'){status='not_observable';rationale.push('PATTERN_NOT_OBSERVABLE');} else if(p.sufficiency.overall==='insufficient'||p.uncertainty.status==='insufficient'){status='insufficient';rationale.push('PATTERN_INSUFFICIENT');} else {status='usable';direction=evidenceDirection(p,m.direction); rationale.push(`MAPPING_BASIS:${m.basis}`); if(p.sufficiency.overall==='provisional') rationale.push('PATTERN_PROVISIONAL');} }
    evidence.push({id:stableId('bfev','big-five-evidence:v1',{model:input.model.id,mapping:m.id,pattern:p?.id??null}),target:m.target,mappingId:m.id,patternId:p?.id??null,patternType:m.patternType,direction,status,scopeLevel:p?.scopeLevel??null,evidenceScopeIds:p?.evidenceScope.evidenceScopeIds??[],rationale});
  }
  const estimates:TraitEstimate[]=[];
  const allTargets=[...new Map([...input.model.directionalMappings.map(m=>[JSON.stringify(m.target),m.target] as const),...input.model.numericEquations.map(e=>[JSON.stringify(e.target),e.target] as const)]).values()];
  for(const target of allTargets){
    const eq=input.model.numericEquations.find(e=>sameTarget(e.target,target));
    if(!eq){ estimates.push({id:stableId('bfest','big-five-estimate:v2',{model:input.model.id,target}),target,equationId:null,status:'unsupported',value:null,outputScale:null,observedTermCount:0,requiredTermCount:0,sourcePatternIds:[],uncertaintyReasons:['NO_EMPIRICALLY_ESTIMATED_EQUATION'],validationRecordId:null}); continue; }
    const reasons:string[]=[];
    if(!featureContractCompatible(eq.featureContract,input.inferenceContext)) {
      estimates.push({id:stableId('bfest','big-five-estimate:v2',{model:input.model.id,target,eq:eq.id,featureContract:'incompatible'}),target,equationId:eq.id,status:'insufficient_evidence',value:null,outputScale:null,observedTermCount:0,requiredTermCount:eq.minimumObservedTerms,sourcePatternIds:[],uncertaintyReasons:['FEATURE_CONTRACT_INCOMPATIBLE'],validationRecordId:null});
      continue;
    }
    let value=eq.intercept; let count=0; const ids:string[]=[];
    for(const term of eq.terms){ const p=pickPattern(patterns,term.patternType,term.allowedScopeLevels); if(!p||p.sufficiency.overall==='insufficient'||p.uncertainty.status==='not_observable'||p.distribution.supportRate===null){reasons.push(`TERM_UNAVAILABLE:${term.patternType}`);continue;} value+=term.coefficient*p.distribution.supportRate; count++; ids.push(p.id); if(p.sufficiency.overall==='provisional') reasons.push(`TERM_PROVISIONAL:${term.patternType}`); if(p.uncertainty.status==='mixed') reasons.push(`TERM_MIXED:${term.patternType}`); }
    const validationRecord=count>=eq.minimumObservedTerms?validationRecordFor(input.model,eq,target,input.inferenceContext):null;
    const status:TraitEstimate['status']=count<eq.minimumObservedTerms?'insufficient_evidence':validationRecord?'held_out_validated_estimate':'provisional_estimate';
    if(!validationRecord && status==='provisional_estimate') reasons.push('TARGET_VALIDATION_RECORD_MISSING_OR_INCOMPATIBLE');
    estimates.push({id:stableId('bfest','big-five-estimate:v2',{model:input.model.id,target,eq:eq.id,ids,validationRecordId:validationRecord?.id??null}),target,equationId:eq.id,status,value:status==='insufficient_evidence'?null:value,outputScale:status==='insufficient_evidence'?null:'latent_linear_score',observedTermCount:count,requiredTermCount:eq.minimumObservedTerms,sourcePatternIds:ids,uncertaintyReasons:[...new Set(reasons)],validationRecordId:validationRecord?.id??null});
  }
  return {schemaVersion:BIG_FIVE_SCHEMA_VERSION,producer:BIG_FIVE_PRODUCER,run:{id:stableId('bfrun','big-five-run:v2',{subjectId:input.subjectId,model:input.model.id,version:input.model.version,patterns:patterns.map(p=>p.id).sort(),inferenceContext:input.inferenceContext??null}),modelId:input.model.id,modelVersion:input.model.version,modelStatus:input.model.status,calibrationContractVersion:input.model.calibrationContractVersion??null},subjectId:input.subjectId,evidence,estimates,issues:[]};
}
