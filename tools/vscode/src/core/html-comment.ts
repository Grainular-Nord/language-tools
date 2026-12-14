import {
    type HtmlTemplateRange,
    getNordHtmlTemplateFoldingRanges,
    getNordHtmlTemplateRanges,
    getNordHtmlTemplates,
} from './template-context';

export type HtmlCommentEdit = {
    start: number;
    end: number;
    replacement: string;
    cursor: number;
};

export type Selection = { start: number; end: number };

// HTML comments cannot be nested, so inner comment brackets are disguised while wrapped. A marker
// which is there already gets one more `~`, so that uncommenting restores exactly what was there.
const disguise = (markup: string) => markup.replace(/<!(~*)--/g, '<!~$1--').replace(/--(~*)>/g, '--~$1>');
const restore = (markup: string) => markup.replace(/<!~(~*)--/g, '<!$1--').replace(/--~(~*)>/g, '--$1>');

/** Applies a change to the markup of a range, leaving its interpolations as they are */
const inMarkup = (
    source: string,
    start: number,
    end: number,
    segments: HtmlTemplateRange[],
    change: (markup: string) => string,
) => {
    let result = '';
    let cursor = start;
    for (const segment of segments) {
        const from = Math.max(cursor, segment.start);
        const to = Math.min(end, segment.end);
        if (from > to) continue;
        result += source.slice(cursor, from) + change(source.slice(from, to));
        cursor = to;
    }
    return result + source.slice(cursor, end);
};

/** The source without anything but the markup of a template, keeping all offsets */
const maskCode = (source: string, segments: HtmlTemplateRange[]) => {
    let result = '';
    for (const { start, end } of segments) result += '\u0001'.repeat(start - result.length) + source.slice(start, end);
    return result + '\u0001'.repeat(source.length - result.length);
};

/** The literal parts of the innermost template around the offset */
const getTemplateAt = (source: string, offset: number) => {
    return getNordHtmlTemplates(source)
        .filter((segments) => segments[0]!.start <= offset && offset <= segments.at(-1)!.end)
        .sort((left, right) => right[0]!.start - left[0]!.start)[0];
};

/** Whether the range is one comment, rather than several with markup between them */
const isComment = (text: string) => text.startsWith('<!--') && text.indexOf('-->') === text.length - 3;

export const getHtmlCommentEdit = (
    source: string,
    selectionStart: number,
    selectionEnd: number,
): HtmlCommentEdit | undefined => {
    const literalRanges = getNordHtmlTemplateRanges(source);
    const range = literalRanges.find((candidate) => candidate.start <= selectionStart && selectionEnd <= candidate.end);
    const startsInMarkup = literalRanges.some(
        (candidate) => candidate.start <= selectionStart && selectionStart <= candidate.end,
    );
    const endsInMarkup = literalRanges.some(
        (candidate) => candidate.start <= selectionEnd && selectionEnd <= candidate.end,
    );
    const containingTemplate = getNordHtmlTemplateFoldingRanges(source).find(
        (candidate) => candidate.start <= selectionStart && selectionEnd <= candidate.end,
    );
    if (!range && !(startsInMarkup && endsInMarkup && containingTemplate)) return undefined;

    const segments = getTemplateAt(source, selectionStart)!;
    const markup = maskCode(source, segments);

    const uncomment = (start: number, end: number): HtmlCommentEdit => {
        let from = start + 4;
        let to = end - 3;
        while (from < to && /\s/u.test(source[from]!)) from++;
        while (to > from && /\s/u.test(source[to - 1]!)) to--;
        const replacement = inMarkup(source, from, to, segments, restore);
        return { start, end, replacement, cursor: start + replacement.length };
    };

    if (isComment(markup.slice(selectionStart, selectionEnd))) return uncomment(selectionStart, selectionEnd);

    if (selectionStart === selectionEnd) {
        const commentStart = markup.lastIndexOf('<!--', selectionStart);
        const commentEnd = markup.indexOf('-->', selectionStart);
        const previousCommentEnd = markup.lastIndexOf('-->', selectionStart);

        if (
            commentStart !== -1 &&
            commentStart >= segments[0]!.start &&
            commentEnd !== -1 &&
            commentEnd + 3 <= segments.at(-1)!.end &&
            previousCommentEnd < commentStart
        ) {
            return uncomment(commentStart, commentEnd + 3);
        }
    }

    return {
        start: selectionStart,
        end: selectionEnd,
        replacement: `<!-- ${inMarkup(source, selectionStart, selectionEnd, segments, disguise)} -->`,
        cursor: selectionStart + 5,
    };
};

/** A cursor without a selection acts on the content of its line */
const getToggleEdit = (source: string, { start, end }: Selection) => {
    const edit = getHtmlCommentEdit(source, start, end);
    if (start !== end || edit?.replacement !== '<!--  -->') return edit;

    const lineStart = source.lastIndexOf('\n', start - 1) + 1;
    const newline = source.indexOf('\n', start);
    const line = source.slice(lineStart, newline === -1 ? source.length : newline);
    if (!line.trim()) return edit;

    // The line can hold code around the template, which must stay as it is
    const segments = getTemplateAt(source, start);
    if (!segments) return edit;
    const template = { start: segments[0]!.start, end: segments.at(-1)!.end };

    const from = Math.max(lineStart, template.start);
    const to = Math.min(lineStart + line.length, template.end);
    const content = source.slice(from, to);
    if (!content.trim()) return edit;

    return getHtmlCommentEdit(
        source,
        from + content.length - content.trimStart().length,
        from + content.trimEnd().length,
    );
};

/**
 * Toggles comments for every selection. Cursor offsets refer to the text after all
 * edits. Returns `undefined` if no selection is in markup.
 */
export const getHtmlCommentEdits = (source: string, selections: Selection[]) => {
    const found = selections
        .map((selection) => getToggleEdit(source, selection))
        .filter((edit) => edit !== undefined)
        .sort((left, right) => left.start - right.start);
    if (found.length === 0) return undefined;

    // Cursors sharing a line lead to the same edit, which may only be applied once
    const edits: HtmlCommentEdit[] = [];
    for (const edit of found) {
        const previous = edits.at(-1);
        if (!previous || edit.start >= previous.end) edits.push(edit);
    }

    let shift = 0;
    return edits.map((edit) => {
        const shifted = { ...edit, cursor: edit.cursor + shift };
        shift += edit.replacement.length - (edit.end - edit.start);
        return shifted;
    });
};
