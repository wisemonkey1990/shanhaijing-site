"""Build two-tier font subsets from per-page character lists.

  python3 scripts/fonts/build-subsets.py chars.json NotoSerifSC[wght].ttf MaShanZheng-Regular.ttf JIGMO_DIR

chars.json comes from scripts/fonts/collect-chars.cjs. Writes public/fonts/sub/*.woff2 and
src/data/font-manifest.json. A shared "core" subset holds characters used on many pages
(cached once); each page gets a small subset with the rest. Characters missing from both
fall back to the full @fontsource fonts, so stale subsets degrade gracefully.
Source fonts: github.com/google/fonts (ofl/notoserifsc, ofl/mashanzheng) and Jigmo (CC0,
kamichikoichi.github.io/jigmo) for rare characters Noto lacks; none are in the repo.
"""
import collections, hashlib, io, json, pathlib, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

root = pathlib.Path(__file__).resolve().parents[2]
chars = json.loads(pathlib.Path(sys.argv[1]).read_text())
serif = TTFont(sys.argv[2])
serif = instancer.instantiateVariableFont(serif, {'wght': 400})
buf = io.BytesIO(); serif.save(buf); serif_bytes = buf.getvalue()
brush_bytes = pathlib.Path(sys.argv[3]).read_bytes()
jig = pathlib.Path(sys.argv[4])
fonts = {'serif': serif_bytes, 'brush': brush_bytes}
for k, name in enumerate(['Jigmo.ttf', 'Jigmo2.ttf', 'Jigmo3.ttf'], 1):
    fonts[f'rare{k}'] = (jig / name).read_bytes()
cmaps = {k: set(TTFont(io.BytesIO(v)).getBestCmap()) for k, v in fonts.items()}

out = root / 'public/fonts/sub'
out.mkdir(parents=True, exist_ok=True)
for f in out.glob('*.woff2'): f.unlink()

def make(kind, cs):
    cps = sorted(ord(c) for c in cs if ord(c) in cmaps[kind])
    if not cps:
        return None
    font = TTFont(io.BytesIO(fonts[kind]))
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['vert', 'vrt2', 'vkna', 'palt', 'kern']
    opts.name_IDs = []; opts.notdef_outline = False; opts.glyph_names = False; opts.hinting = False
    s = subset.Subsetter(opts); s.populate(unicodes=cps); s.subset(font)
    font.flavor = 'woff2'
    b = io.BytesIO(); font.save(b); data = b.getvalue()
    name = f'{kind}-{hashlib.sha1(data).hexdigest()[:10]}.woff2'
    (out / name).write_bytes(data)
    return {'file': name, 'range': ','.join(f'U+{c:X}' for c in cps), 'kb': round(len(data) / 1024)}

# Brush text the brush font cannot draw is drawn by the serif; serif text Noto cannot draw by Jigmo.
for v in chars.values():
    v['serif'] = ''.join(set(v['serif']) | {c for c in v['brush'] if ord(c) not in cmaps['brush']})
    v['brush'] = ''.join(c for c in set(v['brush']) if ord(c) in cmaps['brush'])
    rare = {c for c in v['serif'] if ord(c) not in cmaps['serif']}
    for k in (1, 2, 3):
        v[f'rare{k}'] = ''.join(c for c in rare if ord(c) in cmaps[f'rare{k}'])
        rare -= set(v[f'rare{k}'])
KINDS = ('serif', 'brush', 'rare1', 'rare2', 'rare3')

n = len(chars)
manifest = {'core': {}, 'pages': {}}
core = {}
for kind in ('serif', 'brush'):
    cnt = collections.Counter(c for v in chars.values() for c in set(v[kind]))
    core[kind] = {c for c, k in cnt.items() if k >= 0.1 * n}
    manifest['core'][kind] = make(kind, core[kind])
for url, v in sorted(chars.items()):
    entry = {}
    for kind in KINDS:
        rest = set(v[kind]) - core.get(kind, set())
        r = make(kind, rest) if rest else None  # rare kinds are page-only
        if r: entry[kind] = r
    manifest['pages'][url] = entry
(root / 'src/data/font-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, separators=(',', ':')))
tot = sum(f.stat().st_size for f in out.glob('*.woff2'))
print('core', {k: v['kb'] for k, v in manifest['core'].items()}, 'files', len(list(out.glob('*.woff2'))), 'total KB', tot // 1024)
pk = sorted(sum(x['kb'] for x in e.values()) for e in manifest['pages'].values())
print('per-page KB median', pk[len(pk) // 2], 'max', pk[-1])
