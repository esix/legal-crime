import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// The game fetches its data at run time from the page-relative 'assets/' directory
// (src/host/files.ts preloadAssets, pictures.ts, audio.ts, cursor.ts), so assets/ is copied
// to dist/assets as is, and the bundled JS goes to dist/js.
function copyGameAssets() {
    let outDir;
    return {
        name: 'copy-game-assets',
        apply: 'build',
        configResolved(config) { outDir = resolve(config.root, config.build.outDir); },
        closeBundle() { cpSync(resolve(import.meta.dirname, 'assets'), resolve(outDir, 'assets'), { recursive: true }); },
    };
}

export default defineConfig({
    base: './',
    publicDir: false,
    server: { host: '0.0.0.0', port: 8088 },
    preview: { host: '0.0.0.0', port: 8088 },
    build: { outDir: 'dist', assetsDir: 'js', emptyOutDir: true, chunkSizeWarningLimit: 2048 },   // one bundle by design
    plugins: [copyGameAssets()],
});
