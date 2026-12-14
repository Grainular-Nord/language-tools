import { defineConfig } from 'tsdown';

export default defineConfig({
    entry: ['src/extension.ts'],
    platform: 'node',
    format: ['cjs'],
    outDir: 'dist',
    external: ['vscode'],
    dts: false,
    clean: true,
    sourcemap: true,
    treeshake: true,
    minify: false,
});
