import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@toeverything/infra', () => ({
  Service: class {},
  Store: class {},
  fromPromise: vi.fn(),
}));
vi.mock('@affine/debug', () => ({
  DebugLogger: class {
    debug() {}
  },
}));
vi.mock('@affine/error', () => ({ UserFriendlyError: class extends Error {} }));
vi.mock('@affine/graphql', () => ({
  gqlFetcherFactory: vi.fn(),
  serverConfigQuery: {},
  oauthProvidersQuery: {},
  ServerFeature: {},
}));

import { EventSourceService } from '../../../../core/src/modules/cloud/services/eventsource';
import { FetchService } from '../../../../core/src/modules/cloud/services/fetch';
import { ServerConfigStore } from '../../../../core/src/modules/cloud/stores/server-config';

describe('local desktop cloud boundary', () => {
  beforeEach(() => {
    vi.stubGlobal('BUILD_CONFIG', { isElectron: true });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('blocks server HTTP before any network request', async () => {
    const network = vi.fn();
    vi.stubGlobal('fetch', network);
    const service = new FetchService({} as never);
    await expect(service.fetch('/graphql')).rejects.toThrow('disabled');
    expect(network).not.toHaveBeenCalled();
  });

  test('blocks server event streams before opening a connection', () => {
    const stream = vi.fn();
    vi.stubGlobal('EventSource', stream);
    const service = new EventSourceService({} as never);
    expect(() => service.eventSource('/api/copilot/chat')).toThrow('disabled');
    expect(stream).not.toHaveBeenCalled();
  });

  test('does not discover remote server configuration', async () => {
    const network = vi.fn();
    vi.stubGlobal('fetch', network);
    await expect(
      new ServerConfigStore().fetchServerConfig('https://example.test')
    ).rejects.toThrow('disabled');
    expect(network).not.toHaveBeenCalled();
  });

  test('keeps the ordinary HTTP transport available to the web target', async () => {
    vi.stubGlobal('BUILD_CONFIG', {
      isElectron: false,
      appVersion: 'test',
      isNative: false,
    });
    const network = vi.fn(async () => new Response('ok'));
    vi.stubGlobal('fetch', network);
    const service = new FetchService({
      server: { serverMetadata: { baseUrl: 'https://example.test' } },
    } as never);
    expect(await (await service.fetch('/graphql')).text()).toBe('ok');
    expect(network).toHaveBeenCalledOnce();
  });
});
