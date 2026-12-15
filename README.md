<img src="packages/frontend/core/public/imgs/vinco.png" alt="Vinco" width="720">

English · [Português (Brasil)](README.pt-BR.md)

# Vinco

Vinco is a workspace for notes, whiteboards, and databases. Write a document, switch to a freeform canvas, and organize related work in the same workspace.

[**Download Vinco for Linux**](https://github.com/eduardoaugustolb/vinco/releases) · [Documentation](docs/README.md) · [Report an issue](https://github.com/eduardoaugustolb/vinco/issues)

## Getting started

1. Download `Vinco-linux-x64.AppImage` from [Releases](https://github.com/eduardoaugustolb/vinco/releases).
2. Make the file executable, then open it.

   ```sh
   chmod +x Vinco-linux-x64.AppImage
   ./Vinco-linux-x64.AppImage
   ```

3. Create a local workspace, then open a page or switch to the Edgeless canvas.

Desktop AI is optional. Configure a provider in **Workspace settings → Integrations**. See [Desktop AI](docs/local-ai.md) for provider requirements and how the app stores conversations.

## Build from source

```sh
git clone https://github.com/eduardoaugustolb/vinco.git
cd vinco
bun install --frozen-lockfile --ignore-scripts
bun run --cwd packages/frontend/apps/electron make:local
```

See the guides for [desktop prerequisites](docs/building-desktop-client-app.md), [web builds](docs/BUILDING.md), and [contributing and CI](docs/CONTRIBUTING.md).

## Credits and licenses

Vinco is an independent fork of [AFFiNE](https://github.com/toeverything/AFFiNE). The core editor, BlockSuite, and much of the application come from TOEVERYTHING PTE. LTD. and the [AFFiNE contributors](https://github.com/toeverything/AFFiNE/graphs/contributors).

See [LICENSE](LICENSE), [LICENSE-MIT](LICENSE-MIT), and the [server license](packages/backend/server/LICENSE) for the applicable terms and copyright notices.
