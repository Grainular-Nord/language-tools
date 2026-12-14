import * as vscode from 'vscode';
import { getHtmlCommentEdits } from './core/html-comment';

export const toggleHtmlComment = async (editor: vscode.TextEditor) => {
    const { document, selections } = editor;
    const edits = getHtmlCommentEdits(
        document.getText(),
        selections.map(({ start, end }) => ({ start: document.offsetAt(start), end: document.offsetAt(end) })),
    );

    if (!edits) {
        await vscode.commands.executeCommand('editor.action.commentLine');
        return;
    }

    const applied = await editor.edit((builder) => {
        for (const { start, end, replacement } of edits) {
            builder.replace(new vscode.Range(document.positionAt(start), document.positionAt(end)), replacement);
        }
    });
    if (!applied) return;

    editor.selections = edits.map(({ cursor }) => {
        const position = document.positionAt(cursor);
        return new vscode.Selection(position, position);
    });
};
