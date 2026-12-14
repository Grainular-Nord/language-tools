import { describe, expect, test } from 'vitest';
import { getHtmlCommentEdit, getHtmlCommentEdits } from '../src/core/html-comment';

const editAtMarkers = (markedSource: string) => {
    const first = markedSource.indexOf('¦');
    const withoutFirst = markedSource.replace('¦', '');
    const second = withoutFirst.indexOf('¦');
    const source = withoutFirst.replace('¦', '');
    const end = second === -1 ? first : second;
    return { source, edit: getHtmlCommentEdit(source, first, end) };
};

describe('getHtmlCommentEdit', () => {
    test('inserts an empty comment at the cursor', () => {
        const { edit } = editAtMarkers('html`<div>¦</div>`');
        expect(edit?.replacement).toBe('<!--  -->');
    });

    test('wraps selected markup', () => {
        const { edit } = editAtMarkers('html`¦<p>Hello</p>¦`');
        expect(edit?.replacement).toBe('<!-- <p>Hello</p> -->');
    });

    test('unwraps a selected comment', () => {
        const { edit } = editAtMarkers('html`¦<!-- <p>Hello</p> -->¦`');
        expect(edit?.replacement).toBe('<p>Hello</p>');
    });

    test('unwraps the comment containing an empty cursor', () => {
        const { edit } = editAtMarkers('html`<!-- <p>Hel¦lo</p> -->`');
        expect(edit?.replacement).toBe('<p>Hello</p>');
    });

    test('comments markup across an interpolation', () => {
        const { edit } = editAtMarkers('html`¦<p>${name}</p>¦`');
        expect(edit?.replacement).toBe('<!-- <p>${name}</p> -->');
    });

    test('refuses to comment ordinary TypeScript', () => {
        const { edit } = editAtMarkers('const value = ¦1;');
        expect(edit).toBeUndefined();
    });
});

const apply = (source: string, edits: ReturnType<typeof getHtmlCommentEdits> = []) =>
    edits.toReversed().reduce((text, { start, end, replacement }) => {
        return text.slice(0, start) + replacement + text.slice(end);
    }, source);

describe('getHtmlCommentEdits', () => {
    test('keeps inner comments valid and restores them', () => {
        const markup = '<div><!-- a --><p>x</p><!-- b --></div>';
        const source = `html\`${markup}\``;
        const selection = { start: 5, end: 5 + markup.length };

        const commented = apply(source, getHtmlCommentEdits(source, [selection]));
        expect(commented).toBe('html`<!-- <div><!~-- a --~><p>x</p><!~-- b --~></div> -->`');

        const end = commented.length - 1;
        expect(apply(commented, getHtmlCommentEdits(commented, [{ start: 5, end }]))).toBe(source);
    });

    test('toggles the line of every cursor', () => {
        const source = 'html`\n  <a></a>\n  <b></b>\n`';
        const cursors = ['<b>', '<a>'].map((tag) => ({ start: source.indexOf(tag), end: source.indexOf(tag) }));

        const edits = getHtmlCommentEdits(source, cursors)!;
        const result = apply(source, edits);

        expect(result).toBe('html`\n  <!-- <a></a> -->\n  <!-- <b></b> -->\n`');
        expect(edits.map(({ cursor }) => result.slice(cursor, cursor + 3))).toEqual(['<a>', '<b>']);
    });

    test('applies an edit shared by two cursors once', () => {
        const source = 'html`\n<a></a>\n`';
        const cursors = [6, 9].map((offset) => ({ start: offset, end: offset }));
        expect(apply(source, getHtmlCommentEdits(source, cursors))).toBe('html`\n<!-- <a></a> -->\n`');
    });

    test('leaves TypeScript to the editor', () => {
        expect(getHtmlCommentEdits('const a = 1;', [{ start: 0, end: 0 }])).toBeUndefined();
    });
});

describe('markup sharing its line with code', () => {
    const toggle = (markedSource: string) => {
        const cursor = markedSource.indexOf('¦');
        const source = markedSource.replace('¦', '');
        return apply(source, getHtmlCommentEdits(source, [{ start: cursor, end: cursor }]));
    };

    test.each([
        ['const view = html`<Ca¦rd />`;', 'const view = html`<!-- <Card /> -->`;'],
        ['const view = html`<a></a>¦\n</div>`;', 'const view = html`<!-- <a></a> -->\n</div>`;'],
        ['const view = html`<div>\n  <p/¦></div>`;', 'const view = html`<div>\n  <!-- <p/></div> -->`;'],
    ])('keeps the code around %s', (source, expected) => {
        expect(toggle(source)).toBe(expected);
    });
});

describe('comment round trips', () => {
    test.each([
        '<p>~~></p>',
        '<p><!~~ --~> <!~-- ~~--></p>',
        '<p><!-- a --> ~~--> b</p>',
        "<p title=${'<!-- --> <!~--'}>x</p>",
    ])('restores %s', (markup) => {
        const source = `html\`${markup}\``;
        const commented = apply(source, getHtmlCommentEdits(source, [{ start: 5, end: source.length - 1 }]));
        const end = commented.length - 1;

        expect(apply(commented, getHtmlCommentEdits(commented, [{ start: 5, end }]))).toBe(source);
        expect(apply(commented, getHtmlCommentEdits(commented, [{ start: 10, end: 10 }]))).toBe(source);
    });
});
