# Contributing to Vinco

English · [Português (Brasil)](pt-BR/CONTRIBUTING.md)

Branch from `main` and open a pull request. Install dependencies and enable the local commit hook once per clone.

```sh
bun install --frozen-lockfile --ignore-scripts
git config core.hooksPath .husky
```

The commit hook checks staged diffs. GitHub Actions checks pushes and pull requests, runs the desktop tests, and builds the Linux installer. A successful push to `main` publishes a GitHub release with the installer and checksum. Tags include the app version and commit SHA.

For contributions to [AFFiNE](https://github.com/toeverything/AFFiNE), follow the upstream repository's contribution guide.
