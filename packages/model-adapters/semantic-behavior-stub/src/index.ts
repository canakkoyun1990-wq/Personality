import type { Config, ModelInput, ModelOutput, SemanticBehaviorModelAdapter } from '@pbm/semantic-behavior-engine';
export class SemanticBehaviorStubAdapter implements SemanticBehaviorModelAdapter{
  adapterId='semantic-behavior-stub';adapterVersion='0.4.0';modelId='deterministic-test-stub';execution:'stub'|'local'|'cloud'='stub';nondeterminism:'deterministic'='deterministic';capabilities={semanticEvents:true,behaviorObservations:true,behaviorOpportunities:true};
  constructor(private readonly resolver:(input:ModelInput,config:Config)=>ModelOutput){}
  async annotateBatch(inputs:ModelInput[],config:Config){return inputs.map(i=>this.resolver(i,config))}
}
