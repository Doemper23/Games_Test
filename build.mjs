import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const watch = process.argv.includes('--dev');
const out = await build({
  entryPoints: ['src/main.js'], bundle: true, format: 'iife', write: false,
  minify: !watch, sourcemap: false, target: 'es2022', legalComments: 'none',
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('index.template.html', 'utf8').replace('<script>/*SCRIPT*/</script>', () => `<script>${js}</script>`);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
console.log(`dist/index.html kész (${(html.length / 1024).toFixed(0)} KB)`);
