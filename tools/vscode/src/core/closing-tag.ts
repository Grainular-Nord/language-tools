import { VOID_HTML_TAGS } from './html-tags';
import { getMarkupContext } from './markup';

const voidTags = new Set<string>(VOID_HTML_TAGS);

/** Components such as `<Input>` or `<ui.link>` have content, even where an element of that name has none */
const isVoidElement = (tag: string) => !/^\p{Lu}|\./u.test(tag) && voidTags.has(tag.toLowerCase());

/** Returns the closing tag to insert after a freshly typed `>`. */
export const getAutoClosingTag = (source: string, offset: number): string | undefined => {
    if (source[offset - 1] !== '>') return undefined;

    const tag = getMarkupContext(source, offset)?.openedTag;
    if (!tag || isVoidElement(tag)) return undefined;

    const closingTag = `</${tag}>`;
    if (source.slice(offset).startsWith(closingTag)) return undefined;

    return closingTag;
};
