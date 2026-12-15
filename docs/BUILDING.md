# Build Vinco for the web

English · [Português (Brasil)](pt-BR/BUILDING.md)

Run these commands from the repository root with Bun 1.4.2.

```sh
bun install --frozen-lockfile --ignore-scripts
bun packages/frontend/templates/build-edgeless.mjs
bun --preload ./tools/cli/src/bun-compat.ts tools/cli/src/affine.ts bundle -p @affine/web
```

The generated site is in `packages/frontend/apps/web/dist`. For mobile web, build `@affine/mobile` with the same command. Internal package names retain their AFFiNE namespace.

See the [desktop build guide](building-desktop-client-app.md) and the [AFFiNE server reference](developing-server.md).
