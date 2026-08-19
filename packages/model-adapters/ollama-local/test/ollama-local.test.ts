import { afterEach, describe, expect, it, vi } from 'vitest';
import { OllamaLocalClient, OllamaPragmaticAdapter, OllamaSemanticBehaviorAdapter } from '../src/index.js';

afterEach(() => vi.unstubAllGlobals());

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('Ollama local adapter boundary', () => {
  it('rejects non-loopback endpoints', () => {
    expect(() => new OllamaLocalClient({ baseUrl: 'https://example.com:11434' })).toThrow(/refuses non-loopback host/);
  });

  it('discovers local models through the loopback API', async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      expect(String(url)).toBe('http://127.0.0.1:11434/api/tags');
      return jsonResponse({ models: [{ name: 'model-a:latest', model: 'model-a:latest', digest: 'abc', size: 42, modified_at: '2026-08-18T18:00:00Z' }] });
    });
    vi.stubGlobal('fetch', fetchMock);
    const models = await new OllamaLocalClient().listModels();
    expect(models).toEqual([{ name: 'model-a:latest', model: 'model-a:latest', digest: 'abc', size: 42, modifiedAt: '2026-08-18T18:00:00Z' }]);
  });

  it('uses structured, non-streaming local generation for pragmatic and semantic adapters', async () => {
    const requests: Array<Record<string, unknown>> = [];
    const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      requests.push(body);
      const prompt = String(body.prompt ?? '');
      if (prompt.includes('\"targetTurnId\"')) {
        return jsonResponse({ response: JSON.stringify({ items: [{ targetTurnId: 't1', communicativeActs: { candidates: [{ act: 'inform', selectionStatus: 'selected' }], uncertainty: { status: 'resolved', reasons: [] } }, interpretation: { candidates: [{ interpretation: 'literal', selectionStatus: 'selected' }], uncertainty: { status: 'resolved', reasons: [] } }, modifiers: [], addressee: { targetType: 'participant', participantIds: ['p2'], basis: ['conversation_structure'], uncertainty: { status: 'resolved', reasons: [] } }, responseFunctions: [] }] }) });
      }
      return jsonResponse({ response: JSON.stringify({ items: [{ inputEpisodeIds: ['e1'], events: [], observations: [], opportunities: [] }] }) });
    });
    vi.stubGlobal('fetch', fetchMock);

    const pragmatic = new OllamaPragmaticAdapter({ model: 'model-a:latest', modelVersion: 'digest-a', numCtx: 8192, numPredict: 1024, keepAlive: '15m' });
    const pragmaticOut = await pragmatic.annotateBatch([{ conversationId: 'c1', targetTurnId: 't1', targetMessageIds: ['m1'], targetParticipantId: 'p1', messages: [{ id: 'm1', participantId: 'p1', text: 'hello', relation: 'target' }], participantIds: ['p1','p2'], responseLinkCandidates: [] } as any], { execution: { batchSize: 4 } } as any);
    expect(pragmaticOut).toHaveLength(1);

    const semantic = new OllamaSemanticBehaviorAdapter({ model: 'model-a:latest', modelVersion: 'digest-a', numCtx: 8192, numPredict: 1024, keepAlive: '15m' });
    const semanticOut = await semantic.annotateBatch([{ conversationId: 'c1', episodeIds: ['e1'], sessionIds: ['s1'], turnIds: ['t1'], participantIds: ['p1','p2'], messages: [{ id: 'm1', participantId: 'p1', text: 'hello' }], pragmaticAnnotationIds: ['a1'], pragmaticAnnotations: [{ id: 'a1', type: 'communicative_act', target: { kind: 'turn', turnId: 't1' }, uncertainty: { status: 'resolved', reasons: [] }, content: { candidates: [{ act: 'inform', selectionStatus: 'selected' }] } }] }], { execution: { batchSize: 4 } } as any);
    expect(semanticOut).toHaveLength(1);

    expect(requests).toHaveLength(2);
    for (const request of requests) {
      expect(request.stream).toBe(false);
      expect(request.think).toBe(false);
      expect(request.format).toBeTypeOf('object');
      expect(request.model).toBe('model-a:latest');
      expect(request.keep_alive).toBe('15m');
      expect(request.options).toMatchObject({ num_ctx: 8192, num_predict: 1024 });
    }
    expect(JSON.stringify(requests[1])).toContain('pragmaticAnnotations');
  });
});
