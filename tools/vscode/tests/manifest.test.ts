import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import manifest from '../package.json';

describe('.nord files', () => {
    const [language] = manifest.contributes.languages;

    // As `typescript` files, the TypeScript extension sends every edit of them to its server twice
    test('have a language of their own', () => {
        expect(language).toMatchObject({ id: 'nord', extensions: ['.nord'] });
    });

    test('have an icon', () => {
        const paths = Object.values(language?.icon ?? {});
        expect(paths).toHaveLength(2);

        for (const path of paths) {
            expect(existsSync(new URL(path, new URL('../package.json', import.meta.url)))).toBe(true);
        }
    });

    test('are highlighted and activate the extension', () => {
        expect(manifest.contributes.grammars).toContainEqual(expect.objectContaining({ language: 'nord' }));
        for (const grammar of manifest.contributes.grammars.filter((grammar) => 'injectTo' in grammar)) {
            expect(grammar.injectTo).toContain('source.nord');
        }
        expect(manifest.activationEvents).toContain('onLanguage:nord');
    });
});
