#!/usr/bin/env python3
"""Build the small AI recipe set: website/guide/ai/index.txt (the quick card), one audience list per audience, and one
recipe per diagram type that has a verified example in tooling/website/content/ai-recipes/. --check fails when stale."""
import argparse, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / 'tooling/website/content'
OUT = ROOT / 'website/guide/ai'
LIMIT = 3000  # bytes; about 800 tokens. Most recipes are under 1800; the customer journey needs its nine panels (2885).


def slug(profile):
    return profile.replace('@', '-')


def parse(path):
    text = path.read_text(encoding='utf-8')
    m = re.fullmatch(r'TITLE: (.+)\nUSE FOR: (.+)\nEXAMPLE:\n(.*?)\nNOTES:\n((?:- .+\n?)+)', text, re.S)
    if not m:
        raise SystemExit(f'{path.name}: not in the recipe format (TITLE / USE FOR / EXAMPLE / NOTES)')
    notes = [n for n in m.group(4).strip().split('\n')]
    if len(notes) > 5:
        raise SystemExit(f'{path.name}: more than 5 notes')
    return {'title': m.group(1).strip(), 'use': m.group(2).strip(), 'example': m.group(3).strip('\n'), 'notes': notes, 'size': len(text.encode('utf-8'))}


def build():
    catalogue = json.loads((ROOT / 'website/gallery/catalogue.json').read_text(encoding='utf-8'))
    recipes = {}
    for path in sorted((CONTENT / 'ai-recipes').glob('*.txt')):
        r = parse(path)
        if r['size'] > LIMIT:
            raise SystemExit(f'{path.name}: {r["size"]} bytes, the limit is {LIMIT}')
        recipes[path.stem] = r
    known = {slug(p['id']) for p in catalogue['profiles']}
    for name in recipes:
        if name not in known:
            raise SystemExit(f'{name}: no such diagram type in the gallery catalogue')
    files = {}
    for name, r in recipes.items():
        profile = next(p['id'] for p in catalogue['profiles'] if slug(p['id']) == name)
        files[name + '.txt'] = (f'SBN RECIPE {profile}: {r["title"]}\nUSE FOR: {r["use"]}\n\nEXAMPLE (checked with the SBN verifier):\n{r["example"]}\n\nNOTES:\n' + '\n'.join(r['notes']) +
                                '\n\nRules that always hold: see https://scratchbird-software-inc.github.io/ScratchBird-Notation/guide/ai/index.txt. Full reference: https://scratchbird-software-inc.github.io/ScratchBird-Notation/guide/sbn-ai-reference.txt\n')
    # The reference is built just before this, so its size is read from the file, to the nearest 10 KB.
    size = round((ROOT / 'website/guide/sbn-ai-reference.txt').stat().st_size / 10000) * 10
    card = (CONTENT / 'ai-quick.txt').read_text(encoding='utf-8').rstrip('\n').replace('{reference_size}', f'{size} KB')
    card += '\n\nAUDIENCES (each file, in the same folder as this card, lists every diagram type for that audience; a * marks types with a recipe)\n'
    for group in catalogue['audiences']:
        members = [p for p in catalogue['profiles'] if p['audience'] == group['id']]
        card += f'- audience-{group["id"]}.txt: {group["title"]}. {group["blurb"]}\n'
        lines = [f'SBN DIAGRAM TYPES FOR: {group["title"]}', group['blurb'], '', 'PROFILE-ID - name: what it shows  (* = has a recipe: fetch PROFILE-ID-with-dash.txt, for example uml.sequence-1.txt)', '']
        for p in sorted(members, key=lambda p: p['id']):
            lines.append(f'{"*" if slug(p["id"]) in recipes else " "} {p["id"]} - {p["name"]}: {p["summary"]}')
        files[f'audience-{group["id"]}.txt'] = '\n'.join(lines) + '\n'
    card += '\nTypes with a recipe today: ' + ', '.join(sorted(p['id'] for p in catalogue['profiles'] if slug(p['id']) in recipes)) + '\n'
    files['index.txt'] = card
    return files


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--check', action='store_true')
    options = args.parse_args()
    files = build()
    if options.check:
        stale = [n for n, t in files.items() if not (OUT / n).exists() or (OUT / n).read_text(encoding='utf-8') != t]
        stale += [p.name for p in OUT.glob('*.txt') if p.name not in files] if OUT.exists() else []
        if stale:
            sys.exit('SBN AI recipes are stale; run tooling/website/build-ai-recipes.py: ' + ', '.join(sorted(stale)[:6]))
        print(f'SBN AI recipes are current ({len(files)} files)')
    else:
        OUT.mkdir(parents=True, exist_ok=True)
        for p in OUT.glob('*.txt'):
            if p.name not in files:
                p.unlink()
        for n, t in files.items():
            (OUT / n).write_text(t, encoding='utf-8')
        print(f'SBN AI recipes: {len(files)} files, {sum(len(t.encode()) for t in files.values()):,} bytes')
