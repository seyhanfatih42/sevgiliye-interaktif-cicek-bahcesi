#!/usr/bin/env python3
"""index.html dosyasini uretir. Fotograf kaynaklari kaynaklar.json icinden gelir."""
import json,html,pathlib
k=pathlib.Path(__file__).parent; cr=json.loads((k/'kaynaklar.json').read_text())
li=''.join(f'<li><a href="{html.escape(c["url"])}">{html.escape(c["baslik"].strip() or "Adsız")}</a>, {html.escape(c["yazar"].strip())}</li>' for c in cr)
(k/'index.html').write_text((k/'sablon.html').read_text().replace('<!--KAYNAK-->',li))
