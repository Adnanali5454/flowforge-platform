import { afterEach, expect, it, vi } from 'vitest';
import { executeAi } from '@/lib/engine/steps/ai';
import type { AiConfig } from '@/types';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  ['claude-sonnet-4-6', 'claude-sonnet-4-6'],
  ['claude-sonnet-4-5-20250514', 'claude-sonnet-4-6'],
  ['claude-opus-4-5-20250414', 'claude-opus-4-6'],
])('calls Anthropic for a step saved with %s as %s', async (saved, sent) => {
  vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ content: [{ type: 'text', text: 'hello' }], usage: { input_tokens: 1, output_tokens: 2 } })
  );
  vi.stubGlobal('fetch', fetchMock);

  const result = await executeAi(
    { type: 'ai', model: saved, prompt: 'Hi', systemPrompt: '', temperature: 0, maxTokens: 10, outputFormat: 'text' } as unknown as AiConfig,
    {}
  );

  expect(result).toMatchObject({ model: sent, output: 'hello', tokensUsed: 3 });
  expect(JSON.parse(fetchMock.mock.calls[0][1].body as string).model).toBe(sent);
});
