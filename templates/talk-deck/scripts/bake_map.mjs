// Pre-render the study-map basemap (Esri tiles only, no circles or labels) to public/map_aegean.png (Light Gray tiles)
// and public/map_aegean_dark.png (Dark Gray tiles, for the live deck's dark theme). `npm run bake-map -- dark` bakes one.
// The live deck falls back to these when the tiles cannot load; stills, PDF and video always use them.
// Run after building the live deck: npx esbuild ... (see render.sh) or npm run render, then npm run bake-map,
// then npm run render again so the new PNGs are inlined.
import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const MAP = 5; // the map slide's position in src/slides.tsx SLIDES; update if slides move
const deck = 'file://' + path.join(root, 'out/alp_informs_live.html');
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1920, height: 1080}});
const only = process.argv[2]; // 'light' or 'dark' bakes one theme; nothing bakes both
const jobs = [[0, 'map_aegean.png', 'light'], [0, 'map_aegean_dark.png', 'dark']].filter(([, , th]) => !only || th === only);
for (const [k, file, theme] of jobs) {
  await page.goto(`${deck}?bake&theme=${theme}#${MAP}.${k}`);
  await page.reload(); // a hash-only change keeps the old page; reload so the map mounts at this step
  await page.waitForFunction(() => document.body.dataset.mapReady === '1', null, {timeout: 30000});
  await page.waitForTimeout(800);
  await page.locator('.map-tiles').screenshot({path: path.join(root, 'public', file)});
  console.log(`public/${file}`);
}
await browser.close();
