import * as vscode from 'vscode';
import { autoCloseHtmlTag } from './auto-close';
import { toggleHtmlComment } from './comments';
import { provideCompletions } from './completions';
import { provideFoldingRanges } from './folding';

const DOCUMENT_SELECTOR: vscode.DocumentSelector = ['javascript', 'typescript', 'nord'];

/** The part of the TypeScript 7 extension's API which is used here */
type TypeScriptApi = {
    registerContentMappers?: (contributor: string, mappers: { extensions: string[] }[]) => vscode.Disposable;
};

/**
 * Announces `.nord` files to the TypeScript 7 extension, which only handles JavaScript and TypeScript otherwise.
 * This starts it as well, and enables completion, code actions and so on for them.
 */
const registerNordFiles = async (context: vscode.ExtensionContext) => {
    const typescript = vscode.extensions.getExtension<TypeScriptApi>('TypeScriptTeam.native-preview');
    const api = await typescript?.activate();
    const registration = api?.registerContentMappers?.(context.extension.id, [{ extensions: ['.nord'] }]);
    if (registration) context.subscriptions.push(registration);
};

export const activate = (context: vscode.ExtensionContext) => {
    const output = vscode.window.createOutputChannel('Nord');
    output.appendLine(`Activated Nord for VS Code v${context.extension.packageJSON.version}.`);

    registerNordFiles(context).then(undefined, (error) =>
        output.appendLine(`TypeScript registration failed: ${error}`),
    );

    context.subscriptions.push(
        output,
        vscode.languages.registerCompletionItemProvider(
            DOCUMENT_SELECTOR,
            {
                provideCompletionItems: provideCompletions,
            },
            '<',
        ),
        vscode.commands.registerTextEditorCommand('nord.toggleHtmlComment', toggleHtmlComment),
        vscode.workspace.onDidChangeTextDocument(autoCloseHtmlTag),
        vscode.languages.registerFoldingRangeProvider(DOCUMENT_SELECTOR, { provideFoldingRanges }),
    );
};

export const deactivate = () => undefined;
