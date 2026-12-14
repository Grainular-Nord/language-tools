import jsTokens from 'js-tokens';

export type HtmlTemplateRange = {
    /** Inclusive offset of the first HTML character. */
    start: number;
    /** Exclusive offset after the last HTML character. */
    end: number;
};

export type HtmlTemplateFoldingRange = HtmlTemplateRange;

type OpenTemplate = {
    html: boolean;
    templateStart: number;
    contentStart: number;
    /** The literal parts of the template, without its interpolations */
    segments: HtmlTemplateRange[];
};

/**
 * Finds every literal HTML segment in an `html` tagged template. JavaScript
 * interpolation bodies are excluded, while nested `html` templates get their
 * own ranges. The tokenizer also accepts code which is still being typed.
 */
const scanNordHtmlTemplates = (source: string) => {
    const ranges: HtmlTemplateRange[] = [];
    const foldingRanges: HtmlTemplateFoldingRange[] = [];
    const templates: HtmlTemplateRange[][] = [];
    /** Templates whose interpolation is being read, innermost last */
    const open: OpenTemplate[] = [];
    let previous = '';
    let offset = 0;

    const openTemplate = (): OpenTemplate => {
        const html = previous === 'html';
        const template = { html, templateStart: offset + 1, contentStart: offset + 1, segments: [] };
        if (html) templates.push(template.segments);
        return template;
    };

    const addSegment = (template: OpenTemplate, end: number) => {
        if (!template.html || template.contentStart > end) return;
        const range = { start: template.contentStart, end };
        ranges.push(range);
        template.segments.push(range);
    };

    /** Ends a template at a token which is its last one */
    const closeTemplate = (template: OpenTemplate, tokenEnd: number, closed: boolean) => {
        const end = closed ? tokenEnd - 1 : tokenEnd;
        addSegment(template, end);
        if (template.html && closed) foldingRanges.push({ start: template.templateStart, end });
    };

    for (const token of jsTokens(source)) {
        const tokenEnd = offset + token.value.length;

        switch (token.type) {
            case 'NoSubstitutionTemplate':
                closeTemplate(openTemplate(), tokenEnd, token.closed);
                break;
            case 'TemplateHead': {
                const template = openTemplate();
                addSegment(template, tokenEnd - 2);
                open.push(template);
                break;
            }
            case 'TemplateMiddle':
            case 'TemplateTail': {
                const template = open.at(-1);
                if (!template) break;
                template.contentStart = offset + 1;
                if (token.type === 'TemplateMiddle') {
                    addSegment(template, tokenEnd - 2);
                } else {
                    closeTemplate(template, tokenEnd, token.closed);
                    open.pop();
                }
                break;
            }
        }

        if (!/WhiteSpace|LineTerminator|Comment/u.test(token.type)) previous = token.value;
        offset = tokenEnd;
    }

    const byPosition = (left: HtmlTemplateRange, right: HtmlTemplateRange) =>
        left.start - right.start || left.end - right.end;
    return { ranges: ranges.sort(byPosition), foldingRanges: foldingRanges.sort(byPosition), templates };
};

/** One operation asks several questions about the same document, which is tokenized once */
let analyzed: { source: string; result: ReturnType<typeof scanNordHtmlTemplates> } | undefined;
const analyze = (source: string) => {
    if (analyzed?.source !== source) analyzed = { source, result: scanNordHtmlTemplates(source) };
    return analyzed.result;
};

export const getNordHtmlTemplateRanges = (source: string): HtmlTemplateRange[] => {
    return analyze(source).ranges;
};

export const getNordHtmlTemplateFoldingRanges = (source: string): HtmlTemplateFoldingRange[] => {
    return analyze(source).foldingRanges;
};

/** The literal parts of every `html` template, grouped by the template they belong to. */
export const getNordHtmlTemplates = (source: string): HtmlTemplateRange[][] => {
    return analyze(source).templates;
};

export const isInNordHtmlTemplate = (source: string, offset: number): boolean => {
    return getNordHtmlTemplateRanges(source).some((range) => range.start <= offset && offset <= range.end);
};
