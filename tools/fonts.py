#!/usr/bin/env python3
"""Rebuild src/fonts.css: the page's embedded display fonts, subset to the characters the game actually shows.

  pip install fonttools brotli && python3 tools/fonts.py

ZB Sign (Noto Sans SC 700/900): every CJK character in src/ (titles, banners, buttons, cards can say anything).
ZB Logo (ZCOOL QingKe HuangYou): the logo plus banner words: tools/logo-chars.txt and the strings in src/fx.*.
ZB Num  (Barlow Condensed 600/700): ASCII and a few symbols.
Source TTFs come from the @expo-google-fonts npm packages (SIL Open Font License 1.1), cached in tools/.fontcache.
"""
import base64, io, os, subprocess, sys, tarfile
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'tools', '.fontcache')
PKGS = {
    'noto': ('@expo-google-fonts/noto-sans-sc', '0.4.4'),
    'zcool': ('@expo-google-fonts/zcool-qingke-huangyou', '0.4.1'),
    'barlow': ('@expo-google-fonts/barlow-condensed', '0.4.1'),
}
FILES = {
    ('ZB Sign', 700): ('noto', '700Bold/NotoSansSC_700Bold.ttf'),
    ('ZB Sign', 900): ('noto', '900Black/NotoSansSC_900Black.ttf'),
    ('ZB Logo', 400): ('zcool', '400Regular/ZCOOLQingKeHuangYou_400Regular.ttf'),
    ('ZB Num', 600): ('barlow', '600SemiBold/BarlowCondensed_600SemiBold.ttf'),
    ('ZB Num', 700): ('barlow', '700Bold/BarlowCondensed_700Bold.ttf'),
}


def fetch(key):
    name, ver = PKGS[key]
    out = os.path.join(CACHE, key)
    if os.path.isdir(os.path.join(out, 'package')):
        return out
    os.makedirs(out, exist_ok=True)
    tgz = subprocess.check_output(['npm', 'pack', f'{name}@{ver}', '--silent'], cwd=out, text=True).strip().splitlines()[-1]
    with tarfile.open(os.path.join(out, tgz)) as t:
        t.extractall(out)
    os.remove(os.path.join(out, tgz))
    return out


def is_cjk(c):
    o = ord(c)
    return 0x3000 <= o <= 0x303f or 0x3400 <= o <= 0x9fff or 0xff00 <= o <= 0xffef or o in (0x2014, 0x2026, 0x201c, 0x201d, 0x2018, 0x2019, 0xb7)


def chars_in(paths):
    s = set()
    for p in paths:
        with open(os.path.join(ROOT, p), encoding='utf-8') as f:
            s |= {c for c in f.read() if is_cjk(c)}
    return s


def main():
    src = [os.path.join('src', f) for f in sorted(os.listdir(os.path.join(ROOT, 'src'))) if f != 'fonts.css' and f != 'sprite.svg']
    ascii_ = {chr(c) for c in range(32, 127)}
    sign = chars_in(src) | ascii_ | set('−×·•…—“”‘’')
    logo_extra = open(os.path.join(ROOT, 'tools', 'logo-chars.txt'), encoding='utf-8').read()
    logo = {c for c in logo_extra if is_cjk(c)} | chars_in([p for p in src if os.path.basename(p).startswith('fx.')]) | ascii_ | set('!！?？·×')
    num = ascii_ | set('−×·•%')
    sets = {'ZB Sign': sign, 'ZB Logo': logo, 'ZB Num': num}
    css = []
    for (fam, w), (key, rel) in FILES.items():
        path = os.path.join(fetch(key), 'package', rel)
        f = TTFont(path)
        have = set(f.getBestCmap())
        want = {ord(c) for c in sets[fam]}
        opt = subset.Options()
        opt.flavor = 'woff2'
        opt.layout_features = ['kern', 'liga', 'calt', 'tnum', 'lnum', 'palt', 'vert']
        opt.hinting = False
        opt.desubroutinize = True
        opt.name_IDs = [0, 1, 2, 3, 4, 5, 6]
        s = subset.Subsetter(opt)
        s.populate(unicodes=sorted(want & have))
        s.subset(f)
        f.flavor = 'woff2'
        b = io.BytesIO()
        f.save(b)
        data = base64.b64encode(b.getvalue()).decode()
        missing = ''.join(sorted(chr(u) for u in want - have if u > 0x2000))
        print(f'{fam} {w}: {len(want & have)} glyphs, {len(b.getvalue()) // 1024} KiB woff2' + (f'  (not in font: {missing})' if missing else ''), file=sys.stderr)
        css.append(f'@font-face{{font-family:"{fam}";font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{data}) format("woff2")}}\n')
    with open(os.path.join(ROOT, 'src', 'fonts.css'), 'w', encoding='utf-8') as out:
        out.write(''.join(css))


if __name__ == '__main__':
    main()
