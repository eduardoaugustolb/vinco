import { describe, expect, test } from 'vitest';

import {
  LocalAgent,
  type LocalAIProvider,
  type LocalSession,
  responseEvents,
} from '../../src/main/chatgpt/local-agent';

function stream(events: unknown[]) {
  return new Response(
    events.map(event => `data: ${JSON.stringify(event)}\r\n\r\n`).join(''),
    {
      headers: { 'Content-Type': 'text/event-stream' },
    }
  );
}

function setup(provider: LocalAIProvider) {
  let stored: LocalSession[] = [];
  const agent = new LocalAgent({
    read: async () => structuredClone(stored),
    write: async sessions => {
      stored = structuredClone(sessions);
    },
    provider,
  });
  return { agent, sessions: () => stored };
}

async function finish(agent: LocalAgent, id: string, owner = 1) {
  let content = '';
  for (let i = 0; i < 1000; i++) {
    const batch = agent.poll(owner, id);
    content += batch.chunks.join('');
    if (batch.done) return { content, error: batch.error };
    await new Promise(resolve => setTimeout(resolve, 1));
  }
  throw new Error('Local agent did not finish.');
}

describe('local desktop agent', () => {
  test('executes document tools locally and saves the final answer without a server', async () => {
    let round = 0;
    const requests: unknown[][] = [];
    const { agent, sessions } = setup({
      respond: async (_workspace, input) => {
        requests.push(structuredClone(input));
        return ++round === 1
          ? stream([
              {
                type: 'response.output_item.done',
                item: {
                  type: 'function_call',
                  name: 'read_current_document',
                  call_id: 'read-1',
                  arguments: '{}',
                },
              },
              { type: 'response.completed' },
            ])
          : stream([
              {
                type: 'response.output_text.delta',
                delta: 'Seu documento diz: ',
              },
              { type: 'response.output_text.delta', delta: 'olá.' },
              { type: 'response.completed' },
            ]);
      },
    });
    const id = await agent.create({ workspaceId: 'local-workspace' });
    await agent.message({
      sessionId: id,
      content: 'Resuma',
      params: { localEditorContext: { text: 'olá' } },
    });
    const result = await finish(agent, await agent.start(1, id));
    expect(result.error).toBeUndefined();
    expect(result.content).toContain('text-delta');
    expect(sessions()[0].promptName).toBe('Chat With AFFiNE AI');
    expect(requests[0][0]).toMatchObject({
      content: expect.stringContaining('Chat With Vinco AI'),
    });
    expect(requests[1].at(-1)).toEqual({
      type: 'function_call_output',
      call_id: 'read-1',
      output: '{"text":"olá"}',
    });
    expect(sessions()[0].messages.at(-1)?.content).toBe(
      'Seu documento diz: olá.'
    );
    expect((await agent.list('another-workspace')).length).toBe(0);
  });

  test('a truncated stream or late plan error never becomes a successful saved answer', async () => {
    for (const ending of [
      [],
      [
        {
          type: 'response.failed',
          response: {
            error: { code: 'subscription_sharing_usage_limit_exceeded' },
          },
        },
      ],
    ]) {
      const { agent, sessions } = setup({
        respond: async () =>
          stream([
            { type: 'response.output_text.delta', delta: 'partial' },
            ...ending,
          ]),
      });
      const id = await agent.create({ workspaceId: 'local' });
      await agent.message({ sessionId: id, content: 'Hello' });
      const result = await finish(agent, await agent.start(1, id));
      expect(result.error).toBeDefined();
      expect(sessions()[0].messages).toHaveLength(1);
    }
  });

  test('isolates stream owners and rejects overlapping turns', async () => {
    let release!: () => void;
    const pending = new Promise<void>(resolve => {
      release = resolve;
    });
    const { agent } = setup({
      respond: async () => {
        await pending;
        return stream([{ type: 'response.completed' }]);
      },
    });
    const id = await agent.create({ workspaceId: 'local' });
    await agent.message({ sessionId: id, content: 'Hello' });
    const job = await agent.start(1, id);
    expect(() => agent.poll(2, job)).toThrow('Local stream not found');
    await expect(agent.start(1, id)).rejects.toThrow('already generating');
    await expect(
      agent.message({ sessionId: id, content: 'overlap' })
    ).rejects.toThrow('already generating');
    release();
    await finish(agent, job);
  });

  test('serializes local history writes and forks only the requested history', async () => {
    const { agent } = setup({
      respond: async () => stream([{ type: 'response.completed' }]),
    });
    const ids = await Promise.all(
      Array.from({ length: 5 }, () => agent.create({ workspaceId: 'local' }))
    );
    expect(await agent.list('local')).toHaveLength(5);
    const message = await agent.message({
      sessionId: ids[0],
      content: 'first',
    });
    await agent.message({ sessionId: ids[0], content: 'second' });
    const fork = await agent.fork({
      workspaceId: 'local',
      sessionId: ids[0],
      docId: 'doc',
      latestMessageId: message,
    });
    const session = (
      await agent.list('local', undefined, { sessionId: fork })
    )[0];
    expect(session.messages.map(m => m.content)).toEqual(['first']);
    expect(session.parentSessionId).toBe(ids[0]);
  });

  test('reads split SSE frames and multibyte text', async () => {
    const bytes = new TextEncoder().encode(
      'data: {"type":"response.output_text.delta","delta":"ação"}\r\n\r\n'
    );
    const body = new ReadableStream({
      start(controller) {
        for (const byte of bytes) controller.enqueue(new Uint8Array([byte]));
        controller.close();
      },
    });
    const events = [];
    for await (const event of responseEvents(new Response(body)))
      events.push(event);
    expect(events).toEqual([
      { type: 'response.output_text.delta', delta: 'ação' },
    ]);
  });
});
