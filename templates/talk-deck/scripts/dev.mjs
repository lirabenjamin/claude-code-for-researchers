// Dev server for the live deck: rebuilds on every save under src/ (and the public/ images it imports) and reloads
// the open tab. The deck keeps its place in the URL hash (#slide.step), so a reload lands on the same build.
// Production build stays in render.sh.
import * as esbuild from 'esbuild';
import fs from 'node:fs';

const port = Number(process.env.PORT || 5180);
const dir = 'out/dev';
fs.mkdirSync(dir, {recursive: true});
fs.writeFileSync(`${dir}/index.html`, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>DEV · Alp INFORMS deck</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#000}</style></head>
<body><div id="root"></div><script src="deck.js"></script></body></html>
`);

const ctx = await esbuild.context({
  entryPoints: ['src/live.tsx'],
  bundle: true,
  outfile: `${dir}/deck.js`,
  loader: {'.png': 'dataurl', '.css': 'text'},
  define: {'process.env.NODE_ENV': '"development"'},
  banner: {js: "new EventSource('/esbuild').addEventListener('change', () => location.reload());"},
  logLevel: 'info',
});
await ctx.watch();
await ctx.serve({port, host: '127.0.0.1', servedir: dir});
console.log(`live deck (dev) -> http://localhost:${port}/`);
