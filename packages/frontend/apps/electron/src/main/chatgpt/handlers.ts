import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

import { app, safeStorage, shell } from 'electron';

import type { NamespaceHandlers } from '../type';
import { ChatGPTConnection, type ChatGPTStore } from './connection';
import {
  LocalAgent,
  type LocalSession,
  type SessionInput,
} from './local-agent';
import { respondWithOpenCode } from './opencode';

function supported() {
  return (
    safeStorage.isEncryptionAvailable() &&
    (process.platform !== 'linux' ||
      safeStorage.getSelectedStorageBackend() !== 'basic_text')
  );
}

async function read<T>(name: string): Promise<T | undefined> {
  try {
    return JSON.parse(
      await fs.readFile(path.join(app.getPath('userData'), name), 'utf8')
    ) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw new Error(`Cannot read local AI storage: ${name}`);
  }
}

async function write(name: string, value: unknown) {
  const file = path.join(app.getPath('userData'), name);
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(temporary, JSON.stringify(value), {
      mode: 0o600,
      flag: 'wx',
    });
    await fs.rename(temporary, file);
  } finally {
    await fs.unlink(temporary).catch(() => {});
  }
}

const connection = new ChatGPTConnection({
  async read() {
    if (!supported())
      throw new Error(
        'Enable your operating system keyring to store OpenAI credentials securely.'
      );
    const encrypted = await read<string>('local-ai-chatgpt.json');
    return encrypted
      ? (JSON.parse(
          safeStorage.decryptString(Buffer.from(encrypted, 'base64'))
        ) as ChatGPTStore)
      : undefined;
  },
  async write(store) {
    if (!supported())
      throw new Error('Secure credential storage is unavailable.');
    await write(
      'local-ai-chatgpt.json',
      safeStorage.encryptString(JSON.stringify(store)).toString('base64')
    );
  },
  openBrowser: async url => {
    await shell.openExternal(url);
  },
});

const agent = new LocalAgent({
  read: async () => (await read<LocalSession[]>('local-ai-history.json')) ?? [],
  write: sessions => write('local-ai-history.json', sessions),
  provider: {
    async respond(workspaceId, input, tools, signal) {
      const access = await connection.access(workspaceId);
      const { modelId } = access;
      if (access.method === 'opencode')
        return respondWithOpenCode(modelId, input, signal);
      return fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        redirect: 'error',
        signal,
        headers: {
          Authorization: `Bearer ${access.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: modelId,
          input,
          tools,
          store: false,
          stream: true,
        }),
      });
    },
  },
});

const watched = new Set<number>();
function watch(e: Electron.IpcMainInvokeEvent) {
  if (watched.has(e.sender.id)) return;
  const id = e.sender.id;
  watched.add(id);
  e.sender.once('destroyed', () => {
    agent.abort(id);
    watched.delete(id);
  });
}

export const localAIHandlers = {
  isSupported: async () => supported(),
  status: async (_e, workspaceId: string) => connection.status(workspaceId),
  signIn: async () => connection.signIn(),
  connectOpenCode: async () => {
    await connection.connectOpenCode();
    agent.abortAll();
  },
  connectApiKey: async (_e, key: string) => {
    await connection.connectApiKey(key);
    agent.abortAll();
  },
  cancelSignIn: async () => connection.cancelLogin(),
  disconnect: async () => {
    agent.abortAll();
    await connection.disconnect();
  },
  models: async () => connection.models(),
  selectModel: async (_e, workspaceId: string, modelId?: string) =>
    connection.select(workspaceId, modelId),
  createSession: async (_e, input: SessionInput) => agent.create(input),
  forkSession: async (_e, input: Parameters<LocalAgent['fork']>[0]) =>
    agent.fork(input),
  sessions: async (
    _e,
    workspaceId: string,
    docId?: string,
    options?: Parameters<LocalAgent['list']>[2]
  ) => agent.list(workspaceId, docId, options),
  createMessage: async (_e, input: Parameters<LocalAgent['message']>[0]) =>
    agent.message(input),
  updateSession: async (_e, input: Parameters<LocalAgent['update']>[0]) =>
    agent.update(input),
  cleanupSessions: async (_e, workspaceId: string, ids: string[]) =>
    agent.cleanup(workspaceId, ids),
  start: async (
    e,
    sessionId: string,
    retry?: boolean,
    objectStream?: boolean
  ) => {
    watch(e);
    return agent.start(e.sender.id, sessionId, retry, objectStream);
  },
  poll: async (e, id: string) => agent.poll(e.sender.id, id),
  abort: async (e, id: string) => agent.abort(e.sender.id, id),
} satisfies NamespaceHandlers;
