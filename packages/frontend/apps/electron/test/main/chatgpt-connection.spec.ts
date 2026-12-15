import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';

import {
  ChatGPTConnection,
  type ChatGPTStore,
  subscriptionModels,
} from '../../src/main/chatgpt/connection';
import { responseEvents } from '../../src/main/chatgpt/local-agent';
import { openCodeResponse } from '../../src/main/chatgpt/opencode';

const actualFetch = globalThis.fetch;

test('converts OpenCode text events and rejects a failed turn', async () => {
  const first = '{"type":"text","part":{"text":"Olá"}}';
  const last = '{"type":"text","part":{"text":"!"}}';
  const events = [];
  for await (const event of responseEvents(
    openCodeResponse(first + '\n' + last)
  ))
    events.push(event);
  expect(events).toEqual([
    { type: 'response.output_text.delta', delta: 'Olá!' },
    { type: 'response.completed' },
  ]);
  expect(() => openCodeResponse(first + '\n{"type":"error"}')).toThrow(
    'could not complete'
  );
});
let pair: Awaited<ReturnType<typeof generateKeyPair>>;

beforeAll(async () => {
  pair = await generateKeyPair('RS256');
  const jwk = {
    ...(await exportJWK(pair.publicKey)),
    kid: 'test-key',
    alg: 'RS256',
    use: 'sig',
  };
  globalThis.fetch = (async (
    input: string | URL | Request,
    init?: RequestInit
  ) => {
    if (String(input) === 'https://auth.openai.com/.well-known/jwks.json')
      return Response.json({ keys: [jwk] });
    return actualFetch(input, init);
  }) as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = actualFetch;
});

function setup(invalidNonce = false) {
  let stored: ChatGPTStore | undefined;
  let nonce = '';
  let refreshes = 0;
  const clientId = 'oaiapp_local_test';
  const connection = new ChatGPTConnection({
    read: async () => structuredClone(stored),
    write: async value => {
      stored = structuredClone(value);
    },
    async openBrowser(rawUrl) {
      const url = new URL(rawUrl);
      expect(url.origin).toBe('https://auth.openai.com');
      expect(url.searchParams.get('client_id')).toBe(
        stored?.account ? clientId : 'dynamic_agent_client'
      );
      expect(url.searchParams.get('code_challenge_method')).toBe('S256');
      nonce = url.searchParams.get('nonce')!;
      const callback = new URL(url.searchParams.get('redirect_uri')!);
      expect(callback.hostname).toBe('127.0.0.1');
      callback.search = new URLSearchParams({
        code: 'test-code',
        client_id: clientId,
        state: url.searchParams.get('state')!,
      }).toString();
      const wrongState = new URL(callback);
      wrongState.searchParams.set('state', 'wrong-state');
      expect((await actualFetch(wrongState)).status).toBe(400);
      expect((await actualFetch(callback)).status).toBe(200);
    },
    fetch: (async (url: string, init?: RequestInit) => {
      if (url.endsWith('/oauth/token')) {
        const params = init?.body as URLSearchParams;
        expect(params.get('client_id')).toBe(clientId);
        if (params.get('grant_type') === 'refresh_token') {
          refreshes++;
          await new Promise(resolve => setTimeout(resolve, 5));
          return Response.json({
            access_token: 'refreshed-test-access',
            refresh_token: 'rotated-test-refresh',
            token_type: 'Bearer',
            expires_in: 3600,
          });
        }
        const idToken = await new SignJWT({
          nonce: invalidNonce ? 'invalid-nonce' : nonce,
          email: 'local@example.test',
        })
          .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
          .setIssuer('https://auth.openai.com')
          .setAudience(clientId)
          .setSubject('local-test-user')
          .setIssuedAt()
          .setExpirationTime('5m')
          .sign(pair.privateKey);
        return Response.json({
          access_token: 'test-access',
          refresh_token: 'test-refresh',
          id_token: idToken,
          token_type: 'Bearer',
          expires_in: 3600,
          scope:
            'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct',
        });
      }
      if (url.endsWith('/models'))
        return Response.json({
          models: [
            {
              slug: 'account-model',
              display_name: 'Account model',
              visibility: 'list',
            },
            {
              slug: 'hidden-model',
              display_name: 'Hidden',
              visibility: 'hidden',
            },
          ],
        });
      throw new Error('Unexpected external request in authentication test.');
    }) as typeof fetch,
  });
  return { connection, store: () => stored!, refreshes: () => refreshes };
}

describe('ChatGPT subscription connection', () => {
  test('completes PKCE with a verified identity, discovers account models, and keeps secrets off public status', async () => {
    const { connection, store } = setup();
    await connection.signIn();
    expect(store().hostId.startsWith('urn:uuid:')).toBe(true);
    expect(store().account?.clientId).toBe('oaiapp_local_test');
    expect(await connection.models()).toEqual([
      { id: 'account-model', name: 'Account model' },
    ]);
    await connection.select('workspace', 'account-model');
    const status = await connection.status('workspace');
    expect(status).toEqual({
      connected: true,
      method: 'chatgpt',
      email: 'local@example.test',
      modelId: 'account-model',
      planEnabled: true,
    });
    expect(JSON.stringify(status)).not.toContain('test-access');
    await expect(
      connection.select('workspace', 'hidden-model')
    ).rejects.toThrow('not available');
    await connection.disconnect();
    expect((await connection.status('workspace')).connected).toBe(false);
    expect(store().workspaces).toEqual({});
  });

  test('rejects a correctly signed ID token with the wrong nonce', async () => {
    const { connection, store } = setup(true);
    await expect(connection.signIn()).rejects.toThrow('nonce');
    expect(store().account).toBeUndefined();
  });

  test('rotates refresh credentials once across concurrent requests', async () => {
    const { connection, store, refreshes } = setup();
    await connection.signIn();
    store().account!.expiresAt = 0;
    await Promise.all([
      connection.models(),
      connection.models(),
      connection.models(),
    ]);
    expect(refreshes()).toBe(1);
    expect(store().account?.refreshToken).toBe('rotated-test-refresh');
    expect(store().account?.accessToken).toBe('refreshed-test-access');
  });

  test('does not accept a generic API-key model list as a subscription catalog', () => {
    expect(() => subscriptionModels({ data: [{ id: 'api-only' }] })).toThrow(
      'Invalid'
    );
  });
});

test('validates an API key and uses it only in the OpenAI transport', async () => {
  let stored: ChatGPTStore | undefined;
  const connection = new ChatGPTConnection({
    read: async () => structuredClone(stored),
    write: async value => {
      stored = structuredClone(value);
    },
    openBrowser: async () => {
      throw new Error('Unexpected browser login');
    },
    fetch: async (url, init) => {
      expect(url).toBe('https://api.openai.com/v1/models');
      return new Headers(init?.headers).get('Authorization') ===
        'Bearer test-key'
        ? Response.json({ data: [{ id: 'api-model' }] })
        : new Response(null, { status: 401 });
    },
  });

  await connection.connectApiKey(' test-key ');
  await connection.select('workspace', 'api-model');
  await expect(connection.connectApiKey('bad-key')).rejects.toThrow('401');
  expect(await connection.access('workspace')).toEqual({
    accessToken: 'test-key',
    modelId: 'api-model',
  });
  const status = await connection.status('workspace');
  expect(status).toMatchObject({ connected: true, method: 'apiKey' });
  expect(JSON.stringify(status)).not.toContain('test-key');
  await connection.disconnect();
  expect(stored?.apiKey).toBeUndefined();
});
