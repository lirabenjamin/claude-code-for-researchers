#!/usr/bin/env bash
# 1. The live deck: one self-contained HTML file Ben advances himself (out/alp_informs_live.html).
# 2. Backups: every slide as a still (final frame, all builds shown), joined into one PDF, plus an MP4.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out/stills
npx esbuild src/live.tsx --bundle --minify --log-level=warning --loader:.png=dataurl --loader:.css=text \
  --define:process.env.NODE_ENV='"production"' --outfile=out/deck.js
python3 scripts/inline_deck.py out/deck.js out/alp_informs_live.html && rm out/deck.js
echo "live deck -> out/alp_informs_live.html"
rm -f out/stills/slide-*.png
n=$(grep -c '^  [A-Z][A-Za-z]*,$' src/slides.tsx)
for i in $(seq -f '%02g' 1 "$n"); do
  npx remotion still "Slide-$i" "out/stills/slide-$i.png" --frame=149 --log=error
done
python3 -c "
import glob
from PIL import Image
ims = [Image.open(p).convert('RGB') for p in sorted(glob.glob('out/stills/slide-*.png'))]
ims[0].save('out/alp_informs_slides.pdf', save_all=True, append_images=ims[1:])
print(len(ims), 'slides -> out/alp_informs_slides.pdf')
"
npx remotion render Deck out/alp_informs_slides.mp4 --log=error
