# IA pessoal no desktop


[English](../local-ai.md) · Português (Brasil)

O desktop usa um agente local no processo principal do Electron. A interface
conversa com ele por IPC. Não há servidor AFFiNE, GraphQL, SSE HTTP, lease BYOK,
Postgres ou Redis no caminho das conversas de IA. O runtime é incluído no
desktop e usa o empacotamento AppImage já existente para Linux.

O aplicativo aparece como **Vinco**. Para preservar os dados de instalações
anteriores, ele mantém o perfil `AFFiNE-Local` e o protocolo `affine-local`,
separados do AFFiNE original.

O primeiro adaptador é **OpenAI — assinatura ChatGPT**. Ele autentica pelo
fluxo oficial Sign in with ChatGPT para apps open source e consulta os modelos
disponíveis na conta. Não utiliza credenciais da instalação do Codex nem
endpoints privados do ChatGPT.

Também é possível conectar uma **chave da API OpenAI**. O aplicativo valida
a chave no catálogo de modelos e usa a mesma Responses API para chat e ações
de texto. O uso da API é faturado na conta da plataforma OpenAI.

O **OpenCode** também pode gerar respostas para chat e ações de texto. O desktop
usa o CLI OpenCode 2.x a partir da versão 2.3 e os provedores que o usuário
conectou nele. O destino da inferência e a cobrança dependem do modelo escolhido.

## Uso

1. Abra Configurações do workspace → Integrações.
2. Escolha **Usar assinatura do ChatGPT** e autorize o plano no navegador.
   Para usar uma chave, informe-a e clique em **Conectar API OpenAI**.
   Para usar o CLI, configure o provedor no OpenCode e clique em **Usar OpenCode**.
3. Escolha o modelo para o workspace. Também é possível trocá-lo no chat.
   Se estiver usando uma chave, escolha um modelo que aceite Responses API.
4. Abra o chat de IA na barra lateral ou uma ação de texto no editor.

O login abre um listener temporário em `127.0.0.1`, em uma porta disponível,
somente para receber o callback OAuth. Ele fecha ao concluir, cancelar ou
expirar o login. Não é uma API do aplicativo e não fica rodando em segundo plano.
Ao usar a assinatura ou a chave, o processo principal chama a OpenAI
diretamente. Login e geração na OpenAI exigem internet.

Com OpenCode, o processo principal envia o histórico da conversa ao CLI via
stdin. O CLI executa em um diretório temporário, com ferramentas, plugins
externos, MCP e skills desativados. Ele arquiva uma sessão local a cada resposta
e entrega o texto ao Vinco quando termina. O acesso ao snapshot do documento
por ferramenta está disponível no caminho direto da OpenAI.

## Armazenamento e execução

- `local-ai-chatgpt.json`, no diretório `userData` do Electron: credenciais e
  preferências de modelo protegidas por `safeStorage`. O backend Linux
  `basic_text` é recusado; configure o chaveiro do sistema antes do login.
- `local-ai-history.json`, no mesmo diretório: sessões e mensagens locais.
  Arquivos são substituídos atomicamente e criados com permissão `0600`.
- Tokens de acesso e renovação não são expostos à interface nem enviados ao
  servidor AFFiNE. A renovação de tokens é serializada entre as janelas.
- A Responses API recebe `store: false` e `stream: true`. Uma geração só é
  salva como resposta concluída após `response.completed`; erros tardios de
  quota e streams interrompidos são tratados como falha.
- O agente pode consultar o snapshot do documento aberto, capturado no início
  da rodada. O snapshot tem os limites do projetor existente (até 200 blocos ou
  elementos, com truncamento de texto). O ciclo tem no máximo 20 etapas.
- Fechar a janela, parar a geração ou desconectar a conta cancela as chamadas
  em andamento. Não há fallback automático para outro provedor pago.

## Limites desta integração

O primeiro adaptador cobre conversas, histórico, fixação, bifurcação e ações
de texto. Anexos, geração de imagens, transcrição e busca em todo o workspace
ainda não têm adaptadores locais. A leitura do documento aberto é disponibilizada
ao modelo como ferramenta; alterações continuam usando os comandos de inserir
ou substituir da interface.

`LocalAIProvider` separa o ciclo do agente do transporte do provedor, permitindo
adicionar outros provedores sem introduzir um serviço HTTP. Esta mudança troca
o caminho de IA no desktop; os componentes cloud da distribuição original
continuam no código para outros alvos. No desktop, requisições à API do AFFiNE,
streams do servidor, login cloud e atualizações automáticas do aplicativo
original estão desativados.

## Validação

Na raiz do projeto, com as dependências instaladas:

Para gerar o AppImage, o build precisa de Rust, CMake, Make e `mksquashfs` no
`PATH`. Essas ferramentas não são necessárias para executar o AppImage pronto.

```sh
bun run --cwd packages/frontend/apps/electron test:local
bun packages/frontend/apps/electron/scripts/build-layers.ts
bun run --cwd packages/frontend/apps/electron make:local
```

Os testes de login usam respostas simuladas e identidades assinadas com uma
chave de teste. Não usam contas, tokens ou modelos reais. Precisam poder abrir
o callback em loopback.

Referências oficiais:

- [Registro e login](https://developers.openai.com/siwc/token-sharing-open-source/sign-in)
- [Modelos e inferência com a assinatura](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference)
- [Responses API com chave](https://developers.openai.com/api/reference/resources/responses/methods/create)
