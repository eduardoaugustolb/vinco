import { Button } from '@affine/component';
import {
  SettingHeader,
  SettingWrapper,
} from '@affine/component/setting-components';
import { WorkspaceService } from '@affine/core/modules/workspace';
import { apis } from '@affine/electron-api';
import { useService } from '@toeverything/infra';
import { useCallback, useEffect, useState } from 'react';

import * as styles from './index.css';

export const LocalAISettings = () => {
  const workspaceId = useService(WorkspaceService).workspace.id;
  const [status, setStatus] = useState<{
    connected: boolean;
    method: 'apiKey' | 'chatgpt' | 'opencode';
    email?: string;
    modelId?: string;
  }>();
  const [models, setModels] = useState<Array<{ id: string; name: string }>>([]);
  const [busy, setBusy] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!apis?.localAI)
      throw new Error('Atualize o aplicativo desktop para usar a IA local.');
    const next = await apis.localAI.status(workspaceId);
    setStatus(next);
    setModels(next.connected ? await apis.localAI.models() : []);
  }, [workspaceId]);

  useEffect(() => {
    void load().catch(error => setError(String(error.message ?? error)));
  }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await load();
      window.dispatchEvent(new Event('local-ai-changed'));
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SettingHeader
        title="Provedores de IA"
        subtitle="Seu agente pessoal, executado no computador."
      />
      <SettingWrapper>
        <div className={styles.stack}>
          <section className={styles.panel} aria-label="Conexão de IA">
            <div className={styles.panelHeader}>
              <div>
                <div className={styles.title}>
                  {status?.method === 'opencode' ? 'OpenCode' : 'OpenAI'}
                </div>
                <div className={styles.description}>
                  {status?.connected
                    ? status.method === 'opencode'
                      ? 'Provedor gerenciado pelo OpenCode'
                      : status.method === 'apiKey'
                        ? 'Chave de API conectada'
                        : (status.email ?? 'Conta ChatGPT conectada')
                    : 'Conecte sua assinatura do ChatGPT, uma chave da OpenAI ou o OpenCode.'}
                </div>
              </div>
              {status?.connected ? (
                <Button
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await apis?.localAI.disconnect();
                    })
                  }
                >
                  Desconectar
                </Button>
              ) : (
                <Button
                  variant="primary"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      setSigningIn(true);
                      try {
                        await apis?.localAI.signIn();
                      } finally {
                        setSigningIn(false);
                      }
                    })
                  }
                >
                  {signingIn ? 'Conectando…' : 'Usar assinatura do ChatGPT'}
                </Button>
              )}
            </div>
            <div className={styles.localSettingsBody}>
              {status && !status.connected && (
                <form
                  className={styles.localSettingsBody}
                  onSubmit={event => {
                    event.preventDefault();
                    void run(async () => {
                      await apis?.localAI.connectApiKey(apiKey);
                      setApiKey('');
                    });
                  }}
                >
                  <label className={styles.title} htmlFor="local-ai-api-key">
                    Chave da API OpenAI
                  </label>
                  <input
                    id="local-ai-api-key"
                    className={styles.localModelSelect}
                    type="password"
                    autoComplete="off"
                    value={apiKey}
                    disabled={busy}
                    onChange={event => setApiKey(event.target.value)}
                  />
                  <Button disabled={busy || !apiKey.trim()}>
                    Conectar API OpenAI
                  </Button>
                </form>
              )}
              {status && !status.connected && (
                <div className={styles.localSettingsActions}>
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void run(async () => apis?.localAI.connectOpenCode())
                    }
                  >
                    Usar OpenCode
                  </Button>
                </div>
              )}
              <label className={styles.title} htmlFor="local-ai-model">
                Modelo para este workspace
              </label>
              <select
                id="local-ai-model"
                className={styles.localModelSelect}
                value={status?.modelId ?? ''}
                disabled={busy || !models.length}
                onChange={event => {
                  const modelId = event.target.value;
                  run(async () => {
                    await apis?.localAI.selectModel(workspaceId, modelId);
                  }).catch(console.error);
                }}
              >
                <option value="" disabled>
                  Escolha um modelo
                </option>
                {models.map(model => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
              <p className={styles.description}>
                {status?.method === 'opencode'
                  ? 'As solicitações usam o modelo e a conta configurados no OpenCode. O CLI arquiva uma sessão local a cada resposta.'
                  : 'A assinatura usa o plano do ChatGPT. A API tem cobrança própria e requer um modelo compatível com a Responses API.'}
              </p>
              <div className={styles.localSettingsActions}>
                {status?.connected && (
                  <Button disabled={busy} onClick={() => void run(load)}>
                    Atualizar modelos
                  </Button>
                )}
                {signingIn && (
                  <Button onClick={() => void apis?.localAI.cancelSignIn()}>
                    Cancelar login
                  </Button>
                )}
                {status?.method !== 'opencode' && (
                  <Button
                    onClick={() =>
                      void window.open(
                        status?.method === 'apiKey'
                          ? 'https://platform.openai.com/usage'
                          : 'https://chatgpt.com/#settings',
                        '_blank',
                        'noopener,noreferrer'
                      )
                    }
                  >
                    Gerenciar uso na OpenAI
                  </Button>
                )}
              </div>
              {error && (
                <p role="alert" className={styles.description}>
                  {error}
                </p>
              )}
            </div>
          </section>
        </div>
      </SettingWrapper>
    </>
  );
};
