import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { version } from './package.json';
import { cheatsheetHtml } from './src/cheatsheet';

const CHEATSHEET = 'cheatsheet.html';

const cheatsheet = (): Plugin => {
  const page = () => cheatsheetHtml(version);
  return {
    name: 'cheatsheet',
    // In the build: written next to index.html.
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: CHEATSHEET, source: page() });
    },
    // While developing: made anew on each request.
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req as { url?: string }).url?.split('?')[0] !== `${server.config.base}${CHEATSHEET}`) return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(page());
      });
    },
  };
};

export default defineConfig({
  // Served by GitHub Pages at https://hotte-hy.github.io/systeme-d/
  base: '/systeme-d/',
  plugins: [react(), cheatsheet()],
  test: {
    environment: 'node',
  },
});
