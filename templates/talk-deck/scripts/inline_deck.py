"""Wrap the presenter bundle into one self-contained HTML file (works offline, no server)."""
import sys

js = open(sys.argv[1]).read().replace('</script', '<\\/script')
open(sys.argv[2], 'w').write(f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Generative AI Can Harm Teaching, INFORMS 2026</title>
<style>html,body{{margin:0;height:100%;overflow:hidden;background:#000}}</style></head>
<body><div id="root"></div><script>{js}</script></body></html>
''')
