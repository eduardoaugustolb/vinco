# Desktop AI

English · [Português (Brasil)](pt-BR/local-ai.md)

The Vinco desktop app runs an agent in Electron's main process. The interface communicates with it over IPC. The chat path uses the selected provider directly and does not require an AFFiNE server.

## Connect a provider

Open **Workspace settings → Integrations**, connect a provider, and pick a model.

| Provider | Setup |
| --- | --- |
| ChatGPT subscription | Sign in through the browser and authorize the integration. |
| OpenAI API key | Add a key and select a model compatible with the Responses API. Usage is billed to the OpenAI API account. |
| OpenCode | Install OpenCode 2.3 or later in the 2.x series and configure a provider in its CLI. Inference and billing depend on that provider. |

You can open the AI chat from the sidebar or use an inline text action. The desktop agent supports conversations, history, pinning, forking, and text actions. Attachments, image generation, transcription, and workspace-wide search lack local adapters.

## Data and permissions

Vinco uses the `AFFiNE-Local` Electron profile and the `affine-local` URL scheme. Settings and credentials are stored in `local-ai-chatgpt.json`; credentials require a supported OS keyring. Local sessions are stored in `local-ai-history.json`.

ChatGPT sign-in uses a temporary loopback listener that closes after completion, cancellation, or timeout. The app calls OpenAI directly for OpenAI sign-in and generation. With OpenCode, it passes conversation history over standard input and disables external tools, plugins, MCP, and skills for that invocation.

The direct OpenAI adapter can inspect a snapshot of the open document. To apply an answer to a document, use the editor's insert or replace action.

## Verify locally

```sh
bun run --cwd packages/frontend/apps/electron test:local
```

Tests use simulated providers and require the ability to bind a loopback listener.
