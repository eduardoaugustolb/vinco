<p align="center">
  <img src="docs/assets/vinco-cover.png" alt="Vinco" width="960">
</p>

<h1 align="center">Vinco</h1>

<p align="center">Notas, quadros brancos e bancos de dados no mesmo espaço.</p>

<p align="center">
  <a href="https://github.com/eduardoaugustolb/vinco/releases"><strong>Baixar para Linux</strong></a> &nbsp;·&nbsp; <a href="docs/pt-BR/README.md">Documentação</a> &nbsp;·&nbsp; <a href="https://github.com/eduardoaugustolb/vinco/issues">Relatar problema</a> &nbsp;·&nbsp; <a href="README.md">English</a>
</p>

---

| Escreva | Explore | Organize |
| :--- | :--- | :--- |
| Crie páginas com texto, imagens e blocos. | Espalhe ideias pela tela livre e conecte os pontos. | Agrupe informações em tabelas e bancos de dados. |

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

Vinco é um projeto independente baseado no [AFFiNE](https://github.com/toeverything/AFFiNE). O editor, o BlockSuite e grande parte do aplicativo vêm da TOEVERYTHING PTE. LTD. e dos [contribuidores do AFFiNE](https://github.com/toeverything/AFFiNE/graphs/contributors).

Consulte [LICENSE](LICENSE), [LICENSE-MIT](LICENSE-MIT) e a [licença do servidor](packages/backend/server/LICENSE).
