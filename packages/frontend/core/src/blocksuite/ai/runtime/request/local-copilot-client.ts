import { apis } from '@affine/electron-api';
import type { CopilotChatHistoryFragment } from '@affine/graphql';

import { CopilotClient } from './copilot-client';

function api() {
  if (!apis?.localAI)
    throw new Error('Local AI is unavailable. Update the desktop application.');
  return apis.localAI;
}

/** Desktop-only transport. No GraphQL, server sessions, leases, or HTTP listener. */
export class LocalCopilotClient extends CopilotClient {
  override readonly isLocal = true;
  constructor() {
    super(
      async () => {
        throw new Error('Server API is disabled for local AI.');
      },
      () => {
        throw new Error('Server streams are disabled for local AI.');
      }
    );
  }

  override createSession(
    options: Parameters<CopilotClient['createSession']>[0]
  ) {
    return api().createSession(options);
  }

  override async createSessionWithHistory(
    options: Parameters<CopilotClient['createSessionWithHistory']>[0]
  ): Promise<CopilotChatHistoryFragment> {
    const id = await this.createSession(options);
    const session = await this.getSession(options.workspaceId, id);
    if (!session) throw new Error('Could not create the local conversation.');
    return session;
  }

  override async updateSession(
    options: Parameters<CopilotClient['updateSession']>[0]
  ) {
    await api().updateSession(options);
    return options.sessionId;
  }

  override forkSession(options: Parameters<CopilotClient['forkSession']>[0]) {
    return api().forkSession(options);
  }

  override async createMessage(
    options: Parameters<CopilotClient['createMessage']>[0]
  ) {
    if (
      (options.attachments && Object.keys(options.attachments).length) ||
      (options.blobs && Object.keys(options.blobs).length)
    ) {
      throw new Error(
        'File attachments are not supported by this local text provider yet.'
      );
    }
    return api().createMessage(options);
  }

  override async getSession(
    workspaceId: string,
    sessionId: string
  ): Promise<CopilotChatHistoryFragment | undefined> {
    return (await api().sessions(workspaceId, undefined, { sessionId }))[0];
  }

  override getSessions(
    ...[workspaceId, pagination, docId, options]: Parameters<
      CopilotClient['getSessions']
    >
  ): Promise<CopilotChatHistoryFragment[]> {
    return api().sessions(workspaceId, docId, {
      pinned: options?.pinned ?? undefined,
      action: options?.action ?? undefined,
      limit: options?.limit ?? pagination.first ?? undefined,
      offset: options?.skip ?? pagination.offset ?? undefined,
    });
  }

  override getRecentSessions(
    workspaceId: string,
    limit?: number,
    offset?: number
  ): Promise<CopilotChatHistoryFragment[]> {
    return api().sessions(workspaceId, undefined, {
      action: false,
      limit,
      offset,
    });
  }

  override getHistories(
    ...args: Parameters<CopilotClient['getHistories']>
  ): Promise<CopilotChatHistoryFragment[]> {
    const [workspaceId, pagination, docId, options] = args;
    return api().sessions(workspaceId, docId, {
      sessionId: options?.sessionId ?? undefined,
      pinned: options?.pinned ?? undefined,
      action: options?.action ?? undefined,
      limit: pagination.first ?? undefined,
      offset: pagination.offset ?? undefined,
    });
  }

  override getHistoryIds(
    ...args: Parameters<CopilotClient['getHistoryIds']>
  ): Promise<CopilotChatHistoryFragment[]> {
    return this.getHistories(...args);
  }

  override cleanupSessions(
    input: Parameters<CopilotClient['cleanupSessions']>[0]
  ) {
    return api().cleanupSessions(input.workspaceId, input.sessionIds);
  }

  override async *streamLocal(
    options: Parameters<CopilotClient['streamLocal']>[0]
  ) {
    if (options.signal?.aborted) return;
    const id = await api().start(
      options.sessionId,
      options.retry,
      options.objectStream
    );
    const abort = () => {
      api().abort(id).catch(console.error);
    };
    options.signal?.addEventListener('abort', abort, { once: true });
    try {
      while (!options.signal?.aborted) {
        const batch = await api().poll(id);
        for (const chunk of batch.chunks) yield chunk;
        if (batch.error) throw new Error(batch.error);
        if (batch.done) return;
        await new Promise(resolve => setTimeout(resolve, 40));
      }
    } finally {
      options.signal?.removeEventListener('abort', abort);
      await api().abort(id);
    }
  }
}
