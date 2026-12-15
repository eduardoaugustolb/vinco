# Compilar o Vinco para Linux


[English](../building-desktop-client-app.md) · Português (Brasil)

O build do AppImage requer Bun 1.4.2, Rust conforme `rust-toolchain.toml`, compilador C/C++, CMake, Make e `mksquashfs` com Zstandard.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run --cwd packages/frontend/apps/electron make:local
```

O AppImage sai em `packages/frontend/apps/electron/out/local-ai/make/AppImage/x64/`. O aplicativo usa o perfil `AFFiNE-Local` e o protocolo `affine-local` para conservar os dados das instalações anteriores do Vinco. A versão original do AFFiNE usa outro perfil.

O workflow de publicação compila e publica o AppImage Linux x64. As configurações herdadas das outras plataformas permanecem no código.
