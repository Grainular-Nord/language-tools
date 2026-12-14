# Nørd language tools

Editor integrations and language-aware tooling for Nørd.

## Workspace layout

- `tools/vscode` — Nørd support for VS Code.

Add each future tool as another package under `tools/`. The workspace scripts run the relevant command for every tool that supports it.

## Development

```sh
npm install
npm run format:check
npm run lint
npm test
npm run build
```

## Releases

Every merge to `main` that changes `tools/vscode` publishes a patch release of the VS Code extension to the
Visual Studio Marketplace. If a release fails, run the CI workflow on `main`
again. Configure the repository's `VSCE_PAT` Actions secret
with a Visual Studio Marketplace publishing token before the first release.
