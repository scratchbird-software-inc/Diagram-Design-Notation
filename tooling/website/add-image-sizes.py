#!/usr/bin/env python3
"""Give every local <img> on the built website a width and height (its picture's own size), so the page does not jump when the picture
arrives (design check: images without dimensions, layout shift). Runs last in the website build, after every picture exists.
Pictures that already carry both, logos and icons (the stylesheet sizes those), remote or data: pictures, and pictures that cannot be read are left as they are. The CSS makes the
height follow the width (`:where(img[width][height]){height:auto}`), so the attributes only reserve the space. Safe to run twice."""
import re, struct, sys
from pathlib import Path

SITE = Path(__file__).resolve().parents[2] / 'website'
IMG = re.compile(r'<img\b[^>]*>')
_cache = {}


def size_of(path):
    if path in _cache:
        return _cache[path]
    result = None
    try:
        data = path.read_bytes()
        if path.suffix == '.svg':
            text = data[:4096].decode('utf-8', 'replace')
            root = re.search(r'<svg\b[^>]*>', text)
            if root:
                tag = root.group(0)
                vb = re.search(r'viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"', tag)
                w = re.search(r'\swidth="([\d.]+)(?:px)?"', tag); h = re.search(r'\sheight="([\d.]+)(?:px)?"', tag)
                if w and h: result = (float(w.group(1)), float(h.group(1)))
                elif vb: result = (float(vb.group(1)), float(vb.group(2)))
        elif data[:8] == b'\x89PNG\r\n\x1a\n':
            result = struct.unpack('>II', data[16:24])
        elif data[:4] == b'RIFF' and data[8:12] == b'WEBP':
            kind = data[12:16]
            if kind == b'VP8X': result = (1 + int.from_bytes(data[24:27], 'little'), 1 + int.from_bytes(data[27:30], 'little'))
            elif kind == b'VP8 ': result = struct.unpack('<HH', data[26:30]); result = (result[0] & 0x3fff, result[1] & 0x3fff)
            elif kind == b'VP8L':
                b = int.from_bytes(data[21:25], 'little'); result = ((b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1)
    except OSError:
        pass
    if result and (result[0] <= 0 or result[1] <= 0): result = None
    _cache[path] = result
    return result


def fmt(n):
    return str(int(n)) if float(n).is_integer() else f'{n:.2f}'.rstrip('0').rstrip('.')


def fix(html, page):
    def one(match):
        tag = match.group(0)
        if re.search(r'\swidth=', tag) and re.search(r'\sheight=', tag): return tag
        src = re.search(r'\ssrc="([^"#?]+)', tag)
        if not src or re.match(r'(?:[a-z]+:|//|data:)', src.group(1)): return tag
        # Logos and small icons are sized by the stylesheet (usually by height alone); a width attribute would fight it.
        if 'data-brand' in tag or '/assets/brand/' in '/' + src.group(1) or '/assets/icons/' in '/' + src.group(1): return tag
        target = (page.parent / src.group(1)).resolve()
        if SITE not in target.parents or not target.exists(): return tag
        size = size_of(target)
        if not size: return tag
        add = (' width="%s"' % fmt(size[0]) if not re.search(r'\swidth=', tag) else '') + (' height="%s"' % fmt(size[1]) if not re.search(r'\sheight=', tag) else '')
        return re.sub(r'(<img\b)', lambda m: m.group(1) + add, tag, count=1)
    return IMG.sub(one, html)


changed = 0
for page in sorted(SITE.rglob('*.html')):
    rel = page.relative_to(SITE).parts
    if rel[0] in ('download', 'modules'): continue
    text = page.read_text(encoding='utf-8')
    new = fix(text, page)
    if new != text:
        page.write_text(new, encoding='utf-8'); changed += 1
print(f'Image sizes added on {changed} pages')
