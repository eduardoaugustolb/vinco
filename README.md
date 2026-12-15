<p align="center">
  <img src="docs/assets/vinco-cover.png" alt="Vinco" width="960">
</p>

<h1 align="center">Vinco</h1>

<p align="center">Notes, whiteboards, and databases in one workspace.</p>

<p align="center">
  <a href="https://github.com/eduardoaugustolb/vinco/releases"><strong>Download for Linux</strong></a> &nbsp;·&nbsp; <a href="docs/README.md">Documentation</a> &nbsp;·&nbsp; <a href="https://github.com/eduardoaugustolb/vinco/issues">Report an issue</a> &nbsp;·&nbsp; <a href="README.pt-BR.md">Português (Brasil)</a>
</p>

---

| Write | Explore | Organize |
| :--- | :--- | :--- |
| Build pages from text, images, and blocks. | Spread ideas across the Edgeless canvas and connect them. | Keep structured information in tables and databases. |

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

Vinco is an independent project based on [AFFiNE](https://github.com/toeverything/AFFiNE). The core editor, BlockSuite, and much of the application come from TOEVERYTHING PTE. LTD. and the [AFFiNE contributors](https://github.com/toeverything/AFFiNE/graphs/contributors).

See [LICENSE](LICENSE), [LICENSE-MIT](LICENSE-MIT), and the [server license](packages/backend/server/LICENSE) for the applicable terms and copyright notices.
