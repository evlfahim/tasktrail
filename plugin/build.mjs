import { build } from 'esbuild';
await build({
  entryPoints: ['plugin/src/main.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'es2022',
  external: ['obsidian'],
  outfile: 'plugin/main.js',
  logLevel: 'info',
});
