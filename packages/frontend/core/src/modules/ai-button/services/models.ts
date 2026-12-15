import { apis } from '@affine/electron-api';
import { getCopilotRouteOptionsQuery } from '@affine/graphql';
import { signal } from '@preact/signals-core';
import { Service } from '@toeverything/infra';

import type { GraphQLService, SubscriptionService } from '../../cloud';
import type { GlobalStateService } from '../../storage';

const ROUTE_TARGET_KEY = 'AIManagedRouteTarget';

export interface AIModel {
  id: string;
  name: string;
  category: string;
  version: string;
  available: boolean;
}

export class AIModelService extends Service {
  readonly modelId = signal<string | undefined>(undefined);
  readonly models = signal<AIModel[]>([]);

  private workspaceId: string | undefined;
  private routeId: string | undefined;
  private requestId = 0;

  constructor(
    private readonly globalStateService: GlobalStateService,
    private readonly gqlService: GraphQLService,
    subscriptionService: SubscriptionService
  ) {
    super();
    if (BUILD_CONFIG.isElectron) {
      const refresh = () => {
        if (this.workspaceId && this.routeId)
          void this.load(this.workspaceId, this.routeId).catch(console.error);
      };
      window.addEventListener('local-ai-changed', refresh);
      this.disposables.push(() =>
        window.removeEventListener('local-ai-changed', refresh)
      );
      return;
    }
    const subscription = subscriptionService.subscription.ai$.subscribe(() => {
      if (this.workspaceId && this.routeId) {
        this.load(this.workspaceId, this.routeId).catch(console.error);
      }
    });
    this.disposables.push(() => subscription.unsubscribe());
  }

  setScope(workspaceId: string, routeId: string) {
    if (workspaceId === this.workspaceId && routeId === this.routeId) return;
    this.workspaceId = workspaceId;
    this.routeId = routeId;
    this.models.value = [];
    this.modelId.value = undefined;
    this.load(workspaceId, routeId).catch(console.error);
  }

  resetModel() {
    this.setModel(undefined);
  }

  setModel(modelId: string | undefined) {
    if (!this.workspaceId || !this.routeId) return;
    if (BUILD_CONFIG.isElectron) {
      const selected = modelId ?? this.models.value[0]?.id;
      if (selected)
        void apis?.localAI
          .selectModel(this.workspaceId, selected)
          .then(() => {
            this.modelId.value = selected;
          })
          .catch(console.error);
      return;
    }
    if (
      modelId &&
      !this.models.value.find(model => model.id === modelId)?.available
    ) {
      return;
    }
    this.modelId.value = modelId;
    this.globalStateService.globalState.set(
      this.storageKey(this.workspaceId, this.routeId),
      modelId
    );
  }

  private async load(workspaceId: string, routeId: string) {
    const requestId = ++this.requestId;
    if (BUILD_CONFIG.isElectron) {
      if (!apis?.localAI) return;
      const status = await apis.localAI.status(workspaceId);
      if (!status.connected) {
        if (requestId === this.requestId) {
          this.models.value = [];
          this.modelId.value = undefined;
        }
        return;
      }
      const models = await apis.localAI.models();
      if (requestId !== this.requestId) return;
      this.models.value = models.map(model => ({
        id: model.id,
        name: model.name,
        category:
          status.method === 'opencode'
            ? 'OpenCode'
            : status.method === 'apiKey'
              ? 'OpenAI API'
              : 'OpenAI — ChatGPT',
        version: model.id,
        available: true,
      }));
      const fallback = status.method === 'chatgpt' ? models[0]?.id : undefined;
      this.modelId.value = status.modelId ?? fallback;
      if (!status.modelId && fallback)
        await apis.localAI.selectModel(workspaceId, fallback);
      return;
    }
    const result = await this.gqlService.gql({
      query: getCopilotRouteOptionsQuery,
      variables: { promptName: routeId },
    });
    if (requestId !== this.requestId) return;
    const options = result.currentUser?.copilot?.routeOptions;
    if (!options) {
      this.models.value = [];
      this.modelId.value = undefined;
      return;
    }
    this.models.value = options.choices.map(choice => {
      const [category] = choice.displayName.split(' ');
      return {
        id: choice.id,
        name: choice.displayName,
        category,
        version: choice.displayName.slice(category.length + 1),
        available: choice.available,
      };
    });
    const selected = this.globalStateService.globalState.get<string>(
      this.storageKey(workspaceId, routeId)
    );
    const selectedAvailable = this.models.value.some(
      model => model.id === selected && model.available
    );
    this.modelId.value = selectedAvailable ? selected : undefined;
    if (selected && !selectedAvailable) {
      this.globalStateService.globalState.set(
        this.storageKey(workspaceId, routeId),
        undefined
      );
    }
  }

  private storageKey(workspaceId: string, routeId: string) {
    return `${ROUTE_TARGET_KEY}:${workspaceId}:${routeId}`;
  }
}
