# Compilar o Vinco Web


[English](../BUILDING.md) · Português (Brasil)

Na raiz do repositório, com Bun 1.4.2:

```sh
bun install --frozen-lockfile --ignore-scripts
bun packages/frontend/templates/build-edgeless.mjs
bun --preload ./tools/cli/src/bun-compat.ts tools/cli/src/affine.ts bundle -p @affine/web
```

A saída fica em `packages/frontend/apps/web/dist`. Para a edição móvel web, use `@affine/mobile` no mesmo comando. Os nomes internos dos pacotes seguem os do AFFiNE por compatibilidade.

Para compilar o desktop, veja [o guia do AppImage](building-desktop-client-app.md). Para serviços de servidor herdados, veja [o guia do servidor AFFiNE](../developing-server.md).
