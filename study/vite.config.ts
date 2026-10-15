import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { generateSources, sourcePaths } from './scripts/sources.mjs';

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'flow-study-sources',
      buildStart() { generateSources(); },
      configureServer(server) { server.watcher.add(sourcePaths); },
      handleHotUpdate({ file }) {
        if (sourcePaths.includes(file.replaceAll('\\', '/'))) generateSources();
      },
    },
    react(),
  ],
  server: { port: 2010, strictPort: true },
  preview: { port: 2010, strictPort: true },
});
