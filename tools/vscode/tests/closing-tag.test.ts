import { describe, expect, test } from 'vitest';
import { getAutoClosingTag } from '../src/core/closing-tag';

const closingTagAtCursor = (markedSource: string) => {
    const offset = markedSource.indexOf('¦');
    if (offset === -1) throw new Error('Test source needs a ¦ cursor marker');
    return getAutoClosingTag(markedSource.replace('¦', ''), offset);
};

describe('getAutoClosingTag', () => {
    test('closes a standard element', () => {
        expect(closingTagAtCursor('html`<div>¦`')).toBe('</div>');
    });

    test('preserves a custom element name', () => {
        expect(closingTagAtCursor('html`<app-shell data-ready>¦`')).toBe('</app-shell>');
    });

    test('does not close a void element', () => {
        expect(closingTagAtCursor('html`<input>¦`')).toBeUndefined();
    });

    test('does not close a self-closing element', () => {
        expect(closingTagAtCursor('html`<widget />¦`')).toBeUndefined();
    });

    test('does not duplicate an existing closing tag', () => {
        expect(closingTagAtCursor('html`<div>¦</div>`')).toBeUndefined();
    });

    test('does not operate outside an html template', () => {
        expect(closingTagAtCursor('const comparison = left < right>¦;')).toBeUndefined();
    });
});

describe('component tags', () => {
    test('closes a dotted component', () => {
        expect(closingTagAtCursor('html`<ui.Card>¦`')).toBe('</ui.Card>');
    });

    test('ignores brackets inside of interpolations', () => {
        expect(closingTagAtCursor('html`<Card onSelect=${(id) => id}>¦`')).toBe('</Card>');
    });
});

describe('markup context', () => {
    test.each([
        'html`<!-- <div>¦ -->`',
        'html`<a title="<b>¦">`',
        "html`<a title='>¦'>`",
        'html`<br />¦`',
        'html`<p></p>¦`',
        'html`<${Card} a="1">¦`',
    ])('does not close %s', (source) => {
        expect(closingTagAtCursor(source)).toBeUndefined();
    });

    test.each([
        ['html`<Card on=${() => { if (a) { b({ c }); } }}>¦`', '</Card>'],
        ['html`<a title="x > y" data-id=${id}>¦`', '</a>'],
        ['html`<!-- done --><em>¦`', '</em>'],
        ['html`<p>1 < 2 <em>¦`', '</em>'],
        ["const quote = /'/; const view = html`<p>¦`", '</p>'],
    ])('closes %s', (source, expected) => {
        expect(closingTagAtCursor(source)).toBe(expected);
    });
});

describe('components named like void elements', () => {
    test.each(['Input', 'Link', 'ui.link', 'Card$View', '_ui.Card', '$ui.Card', 'Ünit'])('closes %s', (name) => {
        expect(closingTagAtCursor(`html\`<${name}>¦\``)).toBe(`</${name}>`);
    });
});
