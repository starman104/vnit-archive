#!/usr/bin/env python3
"""Run after editing any .page file, sitemap.js or index.html.
Copies the pages into pages.js and makes one small index.html per folder, so each folder has its own address."""
import glob, json, os, re
from urllib.parse import quote
os.chdir(os.path.dirname(os.path.abspath(__file__)))

pages = {}
for f in glob.glob('Home/**/*.page', recursive=True):
    key = '/'.join(quote(part, safe="!~*'()") for part in f[:-5].split(os.sep)) + '.page'
    pages[key] = open(f, encoding='utf-8').read()
open('pages.js', 'w', encoding='utf-8').write('// Built from the .page files by build.py\nconst PAGES = ' + json.dumps(pages, ensure_ascii=False) + ';\n')

text = open('sitemap.js', encoding='utf-8').read()
site = json.loads(text[text.index('{'):text.rindex('}') + 1])
index = open('index.html', encoding='utf-8').read()
slug = lambda name: re.sub(r'[^a-z0-9]+', '-', name.lower().replace('&', 'and')).strip('-')

def folders(node, trail):
    for child in node['c']:
        if child['d']:
            here = trail + [slug(child['n'])]
            os.makedirs(os.path.join(*here), exist_ok=True)
            base = '<base href="' + '../' * len(here) + '">'
            html = index.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + base, 1)
            open(os.path.join(*here, 'index.html'), 'w', encoding='utf-8').write(html)
            folders(child, here)
folders(site, [])
