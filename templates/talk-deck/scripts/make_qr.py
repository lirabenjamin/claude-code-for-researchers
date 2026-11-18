"""Write the thank-you slide's QR codes as module grids to src/qr.json (drawn as inline SVG by src/slides.tsx).

Usage: python3 -I scripts/make_qr.py src/qr.json   (needs `pip install qrcode==8.0`)
"""
import json
import sys

import qrcode

URLS = {
    "paper": "https://papers.ssrn.com/abstract=7007339",
    "code": "https://zenodo.org/records/21414530",
}


def grid(url):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=0)
    q.add_data(url)
    q.make(fit=True)
    return ["".join("1" if m else "0" for m in row) for row in q.get_matrix()]


out = {k: {"url": u, "modules": grid(u)} for k, u in URLS.items()}
with open(sys.argv[1], "w") as f:
    json.dump(out, f, indent=1)
print({k: len(v["modules"]) for k, v in out.items()})
