import { describe, expect, it } from 'vitest';
import { annotateSemanticBehavior, type ModelInput, type SemanticBehaviorModelAdapter } from '../src/index.js';

describe('V0.4.1 pragmatic context bridge', () => {
  it('passes the actual V0.3 annotation content to the model adapter, not only annotation ids', async () => {
    let received: ModelInput[] = [];
    const adapter: SemanticBehaviorModelAdapter = {
      adapterId: 'capture', adapterVersion: '0.1', modelId: 'capture-model', execution: 'local', nondeterminism: 'deterministic',
      capabilities: { semanticEvents: true, behaviorObservations: true, behaviorOpportunities: true },
      async annotateBatch(inputs) {
        received = inputs;
        return inputs.map((input) => ({ inputEpisodeIds: input.episodeIds, events: [], observations: [], opportunities: [] }));
      },
    };

    const input = {
      conversation: { id: 'c1', sourceFileId: 'src1', schemaVersion: '0.1.0', producer: { name: 'whatsapp-parser', version: '0.1.0' } },
      participants: [
        { id: 'p1', conversationId: 'c1', displayName: 'A', participantKey: 'a', firstSeenSequenceIndex: 0, schemaVersion: '0.1.0', producer: { name: 'whatsapp-parser', version: '0.1.0' } },
        { id: 'p2', conversationId: 'c1', displayName: 'B', participantKey: 'b', firstSeenSequenceIndex: 1, schemaVersion: '0.1.0', producer: { name: 'whatsapp-parser', version: '0.1.0' } },
      ],
      records: [
        { id: 'm1', type: 'message', conversationId: 'c1', rawRecordId: 'r1', sourceSpanId: 'ss1', sequenceIndex: 0, participantId: 'p1', senderRaw: 'A', text: 'Could we talk?', timestamp: { status: 'resolved', raw: '18.08.26, 10:00', localDateTime: '2026-08-18T10:00', dateOrder: 'DMY' }, schemaVersion: '0.1.0', producer: { name: 'whatsapp-parser', version: '0.1.0' } },
      ],
      interaction: {
        schemaVersion: '0.2.0', producerVersion: '0.2.0', conversationId: 'c1', config: {}, configHash: 'interaction-hash', evidenceEdges: [], issues: [],
        turns: [{ id: 't1', conversationId: 'c1', participantId: 'p1', messageIds: ['m1'], sequenceRange: { from: 0, to: 0 }, timeRange: { from: '2026-08-18T10:00', to: '2026-08-18T10:00' }, boundaryStatus: 'resolved', boundaryReason: 'conversation_start', schemaVersion: '0.2.0', producer: { name: 'interaction-structure', version: '0.2.0' }, configHash: 'interaction-hash', uncertainty: { status: 'resolved', reasons: [] } }],
        sessions: [{ id: 's1', conversationId: 'c1', turnIds: ['t1'], sequenceRange: { from: 0, to: 0 }, timeRange: { from: '2026-08-18T10:00', to: '2026-08-18T10:00' }, boundaryStatus: 'resolved', boundaryReason: 'conversation_start', schemaVersion: '0.2.0', producer: { name: 'interaction-structure', version: '0.2.0' }, configHash: 'interaction-hash', uncertainty: { status: 'resolved', reasons: [] } }],
        responseLinks: [],
        episodes: [{ id: 'e1', conversationId: 'c1', sessionId: 's1', turnIds: ['t1'], sequenceRange: { from: 0, to: 0 }, timeRange: { from: '2026-08-18T10:00', to: '2026-08-18T10:00' }, boundaryStatus: 'resolved', boundaryReason: 'conversation_start', schemaVersion: '0.2.0', producer: { name: 'interaction-structure', version: '0.2.0' }, configHash: 'interaction-hash', uncertainty: { status: 'resolved', reasons: [] } }],
        summary: {},
      },
      pragmatic: {
        schemaVersion: '0.3.0', producerVersion: '0.3.0', conversationId: 'c1', config: {}, configHash: 'prag-hash', evidenceEdges: [], issues: [], summary: {},
        run: { id: 'prun1', conversationId: 'c1', inputFingerprint: 'fp', configHash: 'prag-hash', producer: { name: 'pragmatic-engine', version: '0.3.0' }, model: { adapterId: 'test', adapterVersion: '0.1', modelId: 'test', execution: 'local' }, nondeterminism: 'deterministic', allowedContextSources: ['message','turn'] },
        communicativeActs: [{ id: 'act1', runId: 'prun1', conversationId: 'c1', type: 'communicative_act', target: { kind: 'turn', turnId: 't1' }, candidates: [{ act: 'request', selectionStatus: 'selected' }], schemaVersion: '0.3.0', producer: { name: 'pragmatic-engine', version: '0.3.0' }, configHash: 'prag-hash', model: { adapterId: 'test', adapterVersion: '0.1', modelId: 'test', execution: 'local' }, evidenceRefs: ['t1'], uncertainty: { status: 'resolved', reasons: [] } }],
        interpretations: [], modifiers: [], addressees: [], responseFunctions: [],
      },
    } as any;

    const result = await annotateSemanticBehavior(input, adapter, { context: { maxAdjacentEpisodes: 1 } });
    expect(result.schemaVersion).toBe('0.4.1');
    expect(received).toHaveLength(1);
    expect(received[0].pragmaticAnnotationIds).toEqual(['act1']);
    expect(received[0].pragmaticAnnotations).toHaveLength(1);
    expect(received[0].pragmaticAnnotations[0]).toMatchObject({
      id: 'act1',
      type: 'communicative_act',
      content: { candidates: [{ act: 'request', selectionStatus: 'selected' }] },
    });
  });
});
