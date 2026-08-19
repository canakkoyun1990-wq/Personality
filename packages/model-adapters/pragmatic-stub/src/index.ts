import type {
  PragmaticModelAdapter,
  PragmaticModelCapabilities,
  PragmaticModelExecutionOptions,
  PragmaticModelInput,
  PragmaticModelOutput,
} from '@pbm/pragmatic-engine';

export interface PragmaticStubOptions {
  outputs?: Record<string, PragmaticModelOutput>;
  handler?: (input: PragmaticModelInput) => PragmaticModelOutput;
  execution?: 'stub' | 'local' | 'cloud';
  capabilities?: Partial<PragmaticModelCapabilities>;
  throwOnAnnotate?: boolean;
}

export class PragmaticStubAdapter implements PragmaticModelAdapter {
  readonly adapterId = 'pragmatic-stub';
  readonly adapterVersion = '0.3.0';
  readonly modelId = 'deterministic-fixture-model';
  readonly modelVersion = '0.3.0';
  readonly execution: 'stub' | 'local' | 'cloud';
  readonly nondeterminism = 'deterministic' as const;
  readonly capabilities: PragmaticModelCapabilities;
  readonly seenInputs: PragmaticModelInput[] = [];
  readonly seenExecutionOptions: PragmaticModelExecutionOptions[] = [];

  private readonly outputs: Record<string, PragmaticModelOutput>;
  private readonly handler?: (input: PragmaticModelInput) => PragmaticModelOutput;
  private readonly throwOnAnnotate: boolean;

  constructor(options: PragmaticStubOptions = {}) {
    this.outputs = options.outputs ?? {};
    this.handler = options.handler;
    this.execution = options.execution ?? 'stub';
    this.throwOnAnnotate = options.throwOnAnnotate ?? false;
    this.capabilities = {
      communicativeActs: true,
      interpretationCandidates: true,
      pragmaticModifiers: true,
      addressee: true,
      responseFunctions: true,
      spanOutput: true,
      ...options.capabilities,
    };
  }

  async annotate(inputs: PragmaticModelInput[], options: PragmaticModelExecutionOptions): Promise<PragmaticModelOutput[]> {
    this.seenInputs.push(...structuredClone(inputs));
    this.seenExecutionOptions.push(structuredClone(options));
    if (this.throwOnAnnotate) throw new Error('synthetic stub failure');
    return inputs.map((input) => {
      const fromMap = this.outputs[input.targetTurnId];
      if (fromMap) return structuredClone(fromMap);
      if (this.handler) return structuredClone(this.handler(input));
      return { targetTurnId: input.targetTurnId, annotations: [] };
    });
  }
}
