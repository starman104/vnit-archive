#!/usr/bin/env python3
"""Run before publishing: finds file names that work on a Mac but break on GitHub Pages."""
import os, re, glob

os.chdir(os.path.dirname(os.path.abspath(__file__)))
files = [os.path.relpath(os.path.join(d, f)).replace(os.sep, '/') for d, _, fs in os.walk('.') for f in fs if '/.git' not in d]
exact, lower = set(files), {f.lower(): f for f in files}
problems = set()

code = ''.join(open(f, encoding='utf-8', errors='ignore').read() for f in glob.glob('*.html') + glob.glob('*.css') + glob.glob('*.js'))
# fixed paths written in the code
for ref in re.findall(r'''["'(](Assets/[^"'()$`<>]+?\.\w{2,5})["')]''', code):
    if ref not in exact and ref.lower() in lower:
        problems.add(f'rename  {lower[ref.lower()]}  ->  {ref}')
# names the code builds itself: the CD player, sidebar icons and window buttons
built = ['Assets/' + n for n in ('jewel_case.png', 'cd.png', 'Cover.png', 'music.mp3')]
built += [f'Assets/Sidebar/{n}.png' for n in 'home institute academics research campus students admissions international quick-links donate alumni contact'.split()]
built += [f'Assets/Lights/{k}{s}.png' for k in ('close', 'maximize') for s in ('', '-hover', '-pressed')]
for want in built:
    if want not in exact and want.lower() in lower:
        problems.add(f'rename  {lower[want.lower()]}  ->  {want}')
# photos named after the labels on the pages
labels = {l.lower(): l for l in re.findall(r'data-label=\\?["\']([^"\'\\]+)', code)}
for f in files:
    if f.startswith('Assets/Pages/'):
        stem, ext = os.path.splitext(f[len('Assets/Pages/'):])
        want = labels.get(stem.lower())
        if want and (stem != want or ext != ext.lower()):
            problems.add(f'rename  {f}  ->  Assets/Pages/{want}{ext.lower()}')
for f in files:
    if os.path.getsize(f) > 100 * 1024 * 1024:
        problems.add(f'too big for GitHub (over 100 MB): {f}')

print('\n'.join(sorted(problems)) or 'All good: no file name problems found.')
