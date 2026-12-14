# Nord for VS Code

Focused VS Code language support for Nørd's `html` tagged templates.

## Features

- HTML syntax highlighting in JavaScript and TypeScript files.
- Highlighting for component tags such as `<Card>` and `<ui.Card>`, used by
  [`@grainular/preprocessor`](https://docs.nordjs.dev/component-tags).
- Highlighting and a file icon for `.nord` files, see
  [the experimental preprocessor](#experimental-component-tags-in-nord-files).
- HTML element completion after typing `<` and automatic closing tags after `>`.
- Folding for complete multiline `html` templates, including nested templates.
- HTML comment insertion and removal inside literal template sections, for every
  cursor. Comments inside a commented block are preserved.

Use **Nord: Toggle HTML Comment** from the command palette or the normal
<kbd>Cmd</kbd>+<kbd>/</kbd> / <kbd>Ctrl</kbd>+<kbd>/</kbd> shortcut. Outside a
Nord HTML template, the shortcut falls back to VS Code's normal line comment.

To confirm activation, open VS Code's **Output** panel and select **Nord**. The
extension writes one activation entry containing its version and otherwise stays
quiet during normal editing.

```ts
import { html } from '@grainular/nord';

const Greeting = (name: string) => html`
    <section>
        <h1>Hello ${name}</h1>
    </section>
`;
```

The extension intentionally recognizes the canonical `html` tag. Aliased imports
are regular JavaScript but cannot be identified by the TextMate grammar and are
therefore outside the supported syntax.

## Experimental: component tags in `.nord` files

[`@grainular/preprocessor`](https://docs.nordjs.dev/component-tags) is an experiment which lets you write components as
tags, such as `<Card title="Hi" />`. It can change or be removed in any release. You do not need it, or anything in this
section, to use this extension with `.ts` and `.js` files.

This extension highlights `.nord` files and announces them to TypeScript. Type checking, completion and the other
TypeScript features for them need all of the following:

1. The **TypeScript 7** extension (`TypeScriptTeam.native-preview`).
2. In your project, the preprocessor and TypeScript 7.1, which is still a release candidate:

    ```sh
    npm install -D @grainular/preprocessor typescript@rc
    ```

3. The content mapper in your `tsconfig.json`:

    ```json
    {
        "contentMappers": [{ "package": "@grainular/preprocessor", "extensions": [".nord"] }],
        "include": ["src"]
    }
    ```

4. The TypeScript of your project instead of the built-in one, in `.vscode/settings.json`:

    ```json
    {
        "js/ts.experimental.useTsgo": true,
        "js/ts.tsdk.path": "node_modules/typescript"
    }
    ```

Then reload the window, trust the workspace and allow the content mapper when asked. The status bar shows **Nørd** for
an open `.nord` file.

> [!IMPORTANT]
> Until all of this is in place, imports which are only used as tags can look unused. Do not organize imports in
> `.nord` files before the setup works, including automatically on save.

Building the app needs the preprocessor's Vite plugin, see its
[documentation](https://docs.nordjs.dev/component-tags).

## Scope

The extension owns editor behavior specific to the boundary between JavaScript
and Nørd HTML templates. TypeScript already owns completion and diagnostics inside
`${...}` expressions, while VS Code owns general JavaScript and TypeScript editing.

The extension does not provide framework API snippets, directive documentation,
CSS templates, formatting, linting, diagnostics, or a language server.

## Development

```sh
npm run test
npm run typecheck
npm run build
npm run package
```
