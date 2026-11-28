"""Subset Jigmo (CC0, https://kamichikoichi.github.io/jigmo/) to the rare CJK
characters in the site data that Noto Serif SC does not cover.

Usage: python3 scripts/build-rare-font.py /path/to/Jigmo-20230816
Writes public/fonts/rare-*.woff2 and public/fonts/rare.css. Rerun when text data changes.
"""
import json, re, sys, pathlib
from fontTools import subset
from fontTools.ttLib import TTFont

root = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1])
text = ''.join((root / 'src/data' / f).read_text() for f in ('book.json', 'books.json', 'site-translations.json'))
chars = {c for c in text if ord(c) >= 0x2E80}

css = (root / 'node_modules/@fontsource/noto-serif-sc/400.css').read_text()
ranges = []
for u in re.findall(r'unicode-range:([^;]*);', css):
    for part in u.split(','):
        part = part.strip().replace('U+', '')
        if '-' in part:
            a, z = part.split('-'); ranges.append((int(a, 16), int(z, 16)))
        elif '?' in part:
            ranges.append((int(part.replace('?', '0'), 16), int(part.replace('?', 'f'), 16)))
        else:
            ranges.append((int(part, 16),) * 2)
missing = sorted(c for c in chars if not any(a <= ord(c) <= z for a, z in ranges))

out = root / 'public/fonts'
out.mkdir(parents=True, exist_ok=True)
faces = []
for i, name in enumerate(['Jigmo.ttf', 'Jigmo2.ttf', 'Jigmo3.ttf']):
    font = TTFont(src / name)
    cmap = font.getBestCmap()
    have = [c for c in missing if ord(c) in cmap]
    if not have:
        continue
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = []
    sub = subset.Subsetter(opts); sub.populate(unicodes=[ord(c) for c in have]); sub.subset(font)
    fn = f'rare-{i + 1}.woff2'
    font.flavor = 'woff2'; font.save(out / fn)
    urange = ','.join(f'U+{ord(c):X}' for c in have)
    faces.append(f"@font-face{{font-family:'Shj Rare';src:url(/fonts/{fn}) format('woff2');font-display:swap;unicode-range:{urange};}}")
    missing = [c for c in missing if ord(c) not in cmap]
(out / 'rare.css').write_text('\n'.join(faces) + '\n')
print('uncovered after Jigmo:', ''.join(missing))
