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
