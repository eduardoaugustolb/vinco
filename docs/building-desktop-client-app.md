# Build Vinco for Linux

English · [Português (Brasil)](pt-BR/building-desktop-client-app.md)

Install Bun 1.4.2, the Rust toolchain in `rust-toolchain.toml`, a C/C++ compiler, CMake, Make, pkg-config, and `mksquashfs` with Zstandard support.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run --cwd packages/frontend/apps/electron make:local
```

The AppImage is written to `packages/frontend/apps/electron/out/local-ai/make/AppImage/x64/`. Vinco uses the existing `AFFiNE-Local` profile and `affine-local` URL scheme. The original AFFiNE app has its own profile.

The release workflow publishes the Linux x64 AppImage and a SHA-256 checksum.
