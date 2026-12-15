import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';

import { createRemoteJWKSet, jwtVerify } from 'jose';

import { openCodeModels } from './opencode';

const RESOURCE = 'https://api.openai.com/v1';
const ISSUER = 'https://auth.openai.com';
const TOKEN_URL = `${ISSUER}/api/accounts/oauth/token`;
const scopes =
  'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct';
const jwks = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks.json`));

export type ChatGPTModel = { id: string; name: string };
export type ChatGPTAccount = {
  clientId: string;
  subject: string;
  email?: string;
  idToken: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  scopes: string[];
};
export type ChatGPTStore = {
  hostId: string;
  account?: ChatGPTAccount;
  apiKey?: string;
  openCode?: boolean;
  workspaces: Record<string, string>;
};

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in: number;
  scope?: string;
  token_type: string;
};

export function subscriptionModels(value: unknown): ChatGPTModel[] {
  const models = (value as { models?: unknown })?.models;
  if (!Array.isArray(models)) throw new Error('Invalid ChatGPT model catalog.');
  return models.flatMap(model =>
    model?.visibility === 'list' &&
    typeof model.slug === 'string' &&
    typeof model.display_name === 'string'
      ? [{ id: model.slug, name: model.display_name }]
      : []
  );
}

export class ChatGPTConnection {
  private refreshing?: Promise<ChatGPTAccount>;
  private login?: AbortController;

  constructor(
    private readonly host: {
      read(): Promise<ChatGPTStore | undefined>;
      write(store: ChatGPTStore): Promise<void>;
      openBrowser(url: string): Promise<void>;
      fetch?: typeof fetch;
    }
  ) {}

  private readonly request = (url: string, init?: RequestInit) =>
    (this.host.fetch ?? fetch)(url, {
      ...init,
      redirect: 'error',
      signal: init?.signal ?? AbortSignal.timeout(30_000),
    });

  private async store() {
    return (
      (await this.host.read()) ?? {
        hostId: `urn:uuid:${randomUUID()}`,
        workspaces: {},
      }
    );
  }

  async status(workspaceId: string) {
    const store = await this.store();
    return {
      connected: !!(store.account || store.apiKey || store.openCode),
      method: store.openCode
        ? ('opencode' as const)
        : store.apiKey
          ? ('apiKey' as const)
          : ('chatgpt' as const),
      email: store.account?.email,
      modelId: store.workspaces[workspaceId],
      planEnabled:
        store.account?.scopes.includes('chatgpt.tokens.use.direct') ?? false,
    };
  }

  private async token(params: URLSearchParams, signal?: AbortSignal) {
    const response = await this.request(TOKEN_URL, {
      method: 'POST',
      body: params,
      signal,
    });
    if (!response.ok) {
      // Never include the response body: it can contain credential material.
      throw new Error(
        `ChatGPT authorization failed (${response.status}). Reconnect your account.`
      );
    }
    const data = (await response.json()) as TokenResponse;
    if (
      typeof data.access_token !== 'string' ||
      !data.access_token ||
      data.token_type?.toLowerCase() !== 'bearer' ||
      !Number.isFinite(data.expires_in) ||
      data.expires_in <= 0
    ) {
      throw new Error('Invalid ChatGPT token response.');
    }
    return data;
  }

  cancelLogin() {
    this.login?.abort();
  }

  async signIn() {
    if (this.login) throw new Error('ChatGPT sign-in is already in progress.');
    const controller = new AbortController();
    this.login = controller;
    const timeout = setTimeout(() => controller.abort(), 5 * 60_000);
    let store: ChatGPTStore;
    try {
      store = await this.store();
    } catch (error) {
      clearTimeout(timeout);
      this.login = undefined;
      throw error;
    }
    const previous = store.account;
    const state = randomBytes(32).toString('base64url');
    const nonce = randomBytes(32).toString('base64url');
    const verifier = randomBytes(48).toString('base64url');
    const server = createServer();
    try {
      await this.host.write(store);
      controller.signal.throwIfAborted();
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => resolve());
      });
      controller.signal.throwIfAborted();
      const address = server.address();
      if (!address || typeof address === 'string')
        throw new Error('Cannot start ChatGPT callback.');
      const redirectUri = `http://127.0.0.1:${address.port}/auth/callback`;
      const callback = new Promise<{ code: string; clientId: string }>(
        (resolve, reject) => {
          controller.signal.addEventListener(
            'abort',
            () => reject(new Error('ChatGPT sign-in cancelled or timed out.')),
            { once: true }
          );
          let consumed = false;
          server.on('request', (req, res) => {
            res.setHeader('Cache-Control', 'no-store');
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            const url = new URL(req.url ?? '/', redirectUri);
            if (req.method !== 'GET' || url.pathname !== '/auth/callback') {
              res.writeHead(404).end();
              return;
            }
            if (consumed || url.searchParams.get('state') !== state) {
              res.writeHead(400).end('Invalid sign-in state.');
              return;
            }
            consumed = true;
            const code = url.searchParams.get('code');
            const clientId =
              url.searchParams.get('client_id') ?? previous?.clientId;
            if (
              url.searchParams.has('error') ||
              !code ||
              !clientId ||
              clientId === 'dynamic_agent_client' ||
              (previous && clientId !== previous.clientId)
            ) {
              res.writeHead(400).end('Sign-in failed. Return to Vinco.');
              reject(
                new Error(
                  'ChatGPT sign-in was denied or returned an invalid registration.'
                )
              );
              return;
            }
            res.end('Return to Vinco to finish connecting ChatGPT.');
            resolve({ code, clientId });
          });
        }
      );
      // Attach a rejection handler before opening the browser.
      void callback.catch(() => {});
      const url = new URL(`${ISSUER}/api/accounts/authorize`);
      url.search = new URLSearchParams({
        client_id: previous?.clientId ?? 'dynamic_agent_client',
        ...(previous
          ? { id_token_hint: previous.idToken }
          : { agent_name_hint: 'Vinco' }),
        ext_agent_host_id: store.hostId,
        response_type: 'code',
        redirect_uri: redirectUri,
        scope: scopes,
        resource: RESOURCE,
        state,
        nonce,
        code_challenge_method: 'S256',
        code_challenge: createHash('sha256')
          .update(verifier)
          .digest('base64url'),
      }).toString();
      await this.host.openBrowser(url.toString());
      const result = await callback;
      const data = await this.token(
        new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: result.clientId,
          code: result.code,
          code_verifier: verifier,
          redirect_uri: redirectUri,
          resource: RESOURCE,
        }),
        controller.signal
      );
      if (!data.id_token || !data.refresh_token)
        throw new Error('ChatGPT did not return renewable credentials.');
      const { payload } = await jwtVerify(data.id_token, jwks, {
        issuer: ISSUER,
        audience: result.clientId,
        requiredClaims: ['sub', 'exp', 'iat', 'nonce'],
        clockTolerance: 5,
      });
      if (
        !payload.sub ||
        payload.nonce !== nonce ||
        (previous && payload.sub !== previous.subject)
      ) {
        throw new Error(
          'ChatGPT returned a different account or an invalid sign-in nonce.'
        );
      }
      const granted = (data.scope ?? '').split(/\s+/).filter(Boolean);
      if (
        !granted.includes('chatgpt.tokens.use.direct') ||
        !granted.includes('resource.invoke')
      ) {
        throw new Error(
          'ChatGPT plan usage was not authorized. Please reconnect and allow plan usage.'
        );
      }
      const latest = await this.store();
      controller.signal.throwIfAborted();
      latest.account = {
        clientId: result.clientId,
        subject: payload.sub,
        email: typeof payload.email === 'string' ? payload.email : undefined,
        idToken: data.id_token,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: Date.now() + data.expires_in * 1000,
        scopes: granted,
      };
      if (latest.apiKey || latest.openCode) latest.workspaces = {};
      delete latest.apiKey;
      delete latest.openCode;
      await this.host.write(latest);
    } finally {
      clearTimeout(timeout);
      controller.abort();
      server.close();
      this.login = undefined;
    }
  }

  private async account(): Promise<ChatGPTAccount> {
    if (this.refreshing) return this.refreshing;
    const store = await this.store();
    const current = store.account;
    if (!current) throw new Error('Connect your ChatGPT account first.');
    if (current.expiresAt > Date.now() + 120_000) return current;
    // A single refresh owns rotation of the refresh token across all windows.
    if (this.refreshing) return this.refreshing;
    this.refreshing = (async () => {
      const data = await this.token(
        new URLSearchParams({
          grant_type: 'refresh_token',
          client_id: current.clientId,
          refresh_token: current.refreshToken,
          resource: RESOURCE,
        })
      );
      const latest = await this.store();
      if (latest.account?.refreshToken !== current.refreshToken) {
        throw new Error('ChatGPT connection changed during token renewal.');
      }
      const account = {
        ...current,
        accessToken: data.access_token,
        refreshToken: data.refresh_token ?? current.refreshToken,
        expiresAt: Date.now() + data.expires_in * 1000,
        scopes:
          data.scope === undefined
            ? current.scopes
            : data.scope.split(/\s+/).filter(Boolean),
      };
      if (!account.scopes.includes('chatgpt.tokens.use.direct')) {
        throw new Error(
          'ChatGPT plan usage permission has expired. Reconnect your account.'
        );
      }
      latest.account = account;
      await this.host.write(latest);
      return account;
    })();
    try {
      return await this.refreshing;
    } finally {
      this.refreshing = undefined;
    }
  }

  private async modelCatalog(accessToken: string) {
    const response = await this.request(`${RESOURCE}/models`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok)
      throw new Error(`Cannot load OpenAI models (${response.status}).`);
    return response.json();
  }

  private async apiModels(apiKey: string): Promise<ChatGPTModel[]> {
    const models = ((await this.modelCatalog(apiKey)) as { data?: unknown })
      ?.data;
    if (!Array.isArray(models))
      throw new Error('Invalid OpenAI model catalog.');
    return models.flatMap(model =>
      typeof model?.id === 'string' ? [{ id: model.id, name: model.id }] : []
    );
  }

  async connectApiKey(value: string) {
    const apiKey = typeof value === 'string' ? value.trim() : '';
    if (!apiKey || /[^!-~]/.test(apiKey))
      throw new Error('Enter a valid OpenAI API key.');
    await this.apiModels(apiKey);
    this.cancelLogin();
    const store = await this.store();
    if (store.apiKey !== apiKey) store.workspaces = {};
    delete store.account;
    delete store.openCode;
    store.apiKey = apiKey;
    await this.host.write(store);
  }

  async connectOpenCode() {
    if (!(await openCodeModels()).length)
      throw new Error('Connect a provider in OpenCode first.');
    this.cancelLogin();
    const store = await this.store();
    if (!store.openCode) store.workspaces = {};
    delete store.account;
    delete store.apiKey;
    store.openCode = true;
    await this.host.write(store);
  }

  async models(): Promise<ChatGPTModel[]> {
    const store = await this.store();
    if (store.openCode) return openCodeModels();
    if (store.apiKey) return this.apiModels(store.apiKey);
    const account = await this.account();
    return subscriptionModels(await this.modelCatalog(account.accessToken));
  }

  async select(workspaceId: string, modelId?: string) {
    if (!workspaceId) throw new Error('Workspace is required.');
    if (modelId && !(await this.models()).some(model => model.id === modelId)) {
      throw new Error(
        'This model is not available with your OpenAI credentials.'
      );
    }
    const store = await this.store();
    if (modelId) store.workspaces[workspaceId] = modelId;
    else delete store.workspaces[workspaceId];
    await this.host.write(store);
  }

  async disconnect() {
    this.cancelLogin();
    const store = await this.store();
    delete store.account;
    delete store.apiKey;
    delete store.openCode;
    store.workspaces = {};
    await this.host.write(store);
  }

  async access(workspaceId: string) {
    const store = await this.store();
    const modelId = store.workspaces[workspaceId];
    if (!modelId)
      throw new Error('Choose a model in workspace AI settings first.');
    if (store.openCode) return { modelId, method: 'opencode' as const };
    if (store.apiKey) return { modelId, accessToken: store.apiKey };
    const account = await this.account();
    return { modelId, accessToken: account.accessToken };
  }
}
