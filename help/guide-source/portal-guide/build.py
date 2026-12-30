#!/usr/bin/env python3
"""Builds the portal picture guide: help/portal-guide.html (Afrikaans / English button) and one PDF per language.

  python3 help/guide-source/portal-guide/build.py [folder with new screenshots]

The words are in steps.py. With a folder of screenshots (390 x 780 phone, 3x) the pictures are cut again first.
The PDFs need Playwright for Python or Node; this script uses Node's (see pdf.js)."""
import html, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); HELP = os.path.abspath(HERE + '/../..'); IMG = HELP + '/portal-guide'
sys.path.insert(0, HERE)
from steps import UI, PARTS, CROPS

if len(sys.argv) > 1:
    from PIL import Image
    for name, (src, top, bottom) in CROPS.items():
        im = Image.open(os.path.join(sys.argv[1], src + '.png')).convert('RGB').crop((0, top * 3, 1170, bottom * 3))
        im.resize((900, round(900 * im.height / 1170)), Image.LANCZOS).save(f'{IMG}/{name}.jpg', quality=84, optimize=True)

def rich(t):   # [[Button]] = a button or label on the portal, **bold**, [text](url)
    t = html.escape(t, quote=False)
    t = re.sub(r'\[\[(.+?)\]\]', r'<span class="ui" lang="en">\1</span>', t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    return re.sub(r'\[(.+?)\]\((.+?)\)', r'<a href="\2">\1</a>', t)

def body(L):
    u, h, n = UI[L], [], 0
    h.append(f'<header class="cover"><img src="portal-guide/logo.webp" alt="LWEC" class="logo"><h1>{u["title"]}</h1><p class="lead">{rich(u["lead"])}</p>'
             f'<div class="need"><b>{u["need_h"]}</b><ul>' + ''.join(f'<li>{rich(x)}</li>' for x in u['need']) + f'</ul></div><p class="tip">{rich(u["pink"])}</p>'
             f'<nav class="toc">' + ''.join(f'<a href="#{L}-{i}"><span>{i}</span>{html.escape(p[L])}</a>' for i, p in enumerate(PARTS, 1)) + '</nav></header>')
    for i, p in enumerate(PARTS, 1):
        for j, s in enumerate(p['steps']):
            n += 1; x = s[L]
            h.append(f'<section class="step"' + (f' id="{L}-{i}"' if j == 0 else '') + f'><p class="part">{u["part"]} {i}: {html.escape(p[L])}</p><h2><span class="n">{n}</span>{rich(x["t"])}</h2>'
                     + ('<ul>' if s.get('ul') else '<ol>' if len(x['do']) > 1 else '<ul class="one">') + ''.join(f'<li>{rich(d)}</li>' for d in x['do']) + ('</ol>' if len(x['do']) > 1 and not s.get('ul') else '</ul>')
                     + ''.join(f'<img class="pic" src="portal-guide/{k}.jpg" alt="{html.escape(x["alt"])}" loading="lazy">' for k in s['img'])
                     + ''.join(f'<p class="tip">{rich(t)}</p>' for t in x.get('tip', [])) + '</section>')
    h.append(f'<section class="step help"><h2>{u["stuck_h"]}</h2><img class="pic" src="portal-guide/stuck.jpg" alt="{html.escape(u["stuck_alt"])}" loading="lazy"><ul>' + ''.join(f'<li>{rich(x)}</li>' for x in u['stuck'])
             + f'</ul><p class="foot">Limpopo Wildlife Eco College</p></section>')
    return '\n'.join(h)

page = open(HERE + '/page.html', encoding='utf8').read()
for L in ('af', 'en'): page = page.replace('{{' + L + '}}', body(L))
open(HELP + '/portal-guide.html', 'w', encoding='utf8').write(page)
subprocess.run(['node', HERE + '/pdf.js', HELP], check=True)
