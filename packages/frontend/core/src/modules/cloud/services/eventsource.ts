import { Service } from '@toeverything/infra';

import type { ServerService } from './server';

export class EventSourceService extends Service {
  constructor(private readonly serverService: ServerService) {
    super();
  }

  eventSource = (url: string, eventSourceInitDict?: EventSourceInit) => {
    if (BUILD_CONFIG.isElectron)
      throw new Error(
        'Server streams are disabled in this local desktop fork.'
      );
    return new EventSource(
      new URL(url, this.serverService.server.baseUrl),
      eventSourceInitDict
    );
  };
}
