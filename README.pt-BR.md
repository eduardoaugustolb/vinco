<img src="packages/frontend/core/public/imgs/vinco.png" alt="Vinco" width="720">

[English](README.md) · Português (Brasil)

# Vinco

Vinco é um espaço de trabalho para notas, quadros brancos e bancos de dados. Escreva um documento, mude para uma tela livre e organize o trabalho relacionado no mesmo espaço.

[**Baixar o Vinco para Linux**](https://github.com/eduardoaugustolb/vinco/releases) · [Documentação](docs/pt-BR/README.md) · [Relatar um problema](https://github.com/eduardoaugustolb/vinco/issues)

## Primeiros passos

1. Baixe `Vinco-linux-x64.AppImage` na [página de versões](https://github.com/eduardoaugustolb/vinco/releases).
2. Dê permissão de execução ao arquivo e abra o aplicativo.

   ```sh
   chmod +x Vinco-linux-x64.AppImage
   ./Vinco-linux-x64.AppImage
   ```

3. Crie um espaço de trabalho local e abra uma página ou mude para a tela livre.

A IA no desktop é opcional. Configure um provedor em **Configurações do workspace → Integrações**. Consulte o [guia de IA](docs/pt-BR/local-ai.md) para ver os requisitos e como as conversas são armazenadas.

## Compilar a partir do código-fonte

```sh
git clone https://github.com/eduardoaugustolb/vinco.git
cd vinco
bun install --frozen-lockfile --ignore-scripts
bun run --cwd packages/frontend/apps/electron make:local
```

Veja os guias de [compilação do desktop](docs/pt-BR/building-desktop-client-app.md), [compilação web](docs/pt-BR/BUILDING.md) e [contribuição e CI](docs/pt-BR/CONTRIBUTING.md).

## Créditos e licenças

Vinco é um fork independente do [AFFiNE](https://github.com/toeverything/AFFiNE). O editor, o BlockSuite e grande parte do aplicativo vêm da TOEVERYTHING PTE. LTD. e dos [contribuidores do AFFiNE](https://github.com/toeverything/AFFiNE/graphs/contributors).

Consulte [LICENSE](LICENSE), [LICENSE-MIT](LICENSE-MIT) e a [licença do servidor](packages/backend/server/LICENSE).
