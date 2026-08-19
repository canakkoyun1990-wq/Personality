import type { BigFiveModelDefinition } from './types.js';
export const BIG_FIVE_15_FACET_REFERENCE = {
  extraversion:['sociability','assertiveness','energy_level'], agreeableness:['compassion','respectfulness','trust'], conscientiousness:['organization','productiveness','responsibility'], negative_emotionality:['anxiety','depression','emotional_volatility'], open_mindedness:['intellectual_curiosity','aesthetic_sensitivity','creative_imagination']
} as const;
export function createV09HypothesisOnlyModel():BigFiveModelDefinition { return {id:'bfm_v0_9_hypothesis_only',version:'0.9.0',label:'V0.9 hypothesis-only Big Five bridge',framework:'big_five_hierarchical_15_facet_reference',status:'hypothesis_only',directionalMappings:[],numericEquations:[],sourceRefs:['RESEARCH_AUDIT_v0.1:A02/A03','Soto & John 2017 BFI-2 hierarchy']}; }
