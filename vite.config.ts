import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the build works from any static host or sub-folder.
  base: './',
  // Side sessions work in git worktrees under .claude/; their edits must not reload this dev server.
  server: { port: 5173, watch: { ignored: ['**/.claude/**'] } },
  build: {
    target: 'es2022',
    // Phaser alone is ~1.5 MB minified; don't warn about it.
    chunkSizeWarningLimit: 2000,
  },
});
