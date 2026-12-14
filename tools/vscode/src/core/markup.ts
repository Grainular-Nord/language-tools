import { getNordHtmlTemplates } from './template-context';

export type MarkupContext = {
    /** What the markup at the offset is part of */
    state: 'text' | 'tag' | 'attribute' | 'comment';
    /** Name of the opening tag which the character before the offset completed */
    openedTag?: string;
};

/** Stands for an interpolation, which keeps the text around it apart */
const HOLE = '\u0001';
const OPENING_TAG = /^<([$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}:.-]*)/u;

/** A `<` starts a tag if a name, a `/` or an interpolated name follows */
const startsTag = (markup: string, index: number) => {
    const next = markup[index + 1];
    return markup[index] === '<' && (next === '/' || next === HOLE || OPENING_TAG.test(markup.slice(index)));
};

/** Reads a tag up to its `>`. Without one, says what the markup ends inside of */
const readTag = (markup: string, start: number) => {
    let quote = '';

    for (let index = start + 1; index < markup.length; index++) {
        const character = markup[index];
        if (quote) quote = character === quote ? '' : quote;
        else if (character === '"' || character === "'") quote = character;
        else if (character === '>') return { end: index };
    }

    return { unfinished: quote ? ('attribute' as const) : ('tag' as const) };
};

/** Walks over comments and tags as a whole, to say what the end of the markup is part of */
const scanMarkup = (markup: string): MarkupContext => {
    for (let index = 0; index < markup.length; index++) {
        if (markup.startsWith('<!--', index)) {
            const close = markup.indexOf('-->', index + 4);
            if (close === -1) return { state: 'comment' };
            index = close + 2;
            continue;
        }
        if (!startsTag(markup, index)) continue;

        const { end, unfinished } = readTag(markup, index);
        if (unfinished) return { state: unfinished };

        // Closing and self closing tags leave nothing open
        const justOpened = end === markup.length - 1 && markup[end - 1] !== '/';
        if (justOpened) return { state: 'text', openedTag: OPENING_TAG.exec(markup.slice(index))?.[1] };
        index = end;
    }

    return { state: 'text' };
};

/**
 * Reads an `html` template up to an offset. Interpolations are not part of the markup,
 * so whatever they contain cannot be mistaken for a bracket or quote.
 * Returns `undefined` outside of `html` templates.
 */
export const getMarkupContext = (source: string, offset: number): MarkupContext | undefined => {
    const segments = getNordHtmlTemplates(source).find((template) =>
        template.some(({ start, end }) => start <= offset && offset <= end),
    );
    if (!segments) return undefined;

    const markup = segments
        .filter(({ start }) => start <= offset)
        .map(({ start, end }) => source.slice(start, Math.min(end, offset)))
        .join(HOLE);

    return scanMarkup(markup);
};
