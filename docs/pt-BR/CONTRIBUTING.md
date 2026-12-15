# Contribuir com o Vinco


[English](../CONTRIBUTING.md) · Português (Brasil)

Crie um branch a partir de `main` e abra um pull request. Use Bun para instalar e executar as ferramentas.

```sh
bun install --frozen-lockfile --ignore-scripts
git config core.hooksPath .husky
```

O hook verifica os arquivos preparados antes do commit. O GitHub repete os gates em pushes e pull requests, executa os testes locais e compila o AppImage. Um push bem-sucedido em `main` publica uma GitHub Release com o instalador e seu SHA-256. A tag usa a versão do app e o SHA do commit.

O [AFFiNE](https://github.com/toeverything/AFFiNE) é o projeto original. Para contribuir diretamente com ele, siga as instruções do repositório de origem.
