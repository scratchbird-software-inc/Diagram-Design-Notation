"""Package exactly the selected modular release; never include stale build chunks."""
from pathlib import Path
import json
import sys
import zipfile

source, destination = map(Path, sys.argv[1:3])
manifest = json.loads((source / 'manifest.json').read_text())
files = ['manifest.json', 'sbn-loader.js', 'viewer.html', 'designer.html', 'verifier.html',
         'LICENSE', 'NOTICE.md', 'sbn-fonts.js', 'sbn-fonts-manifest.json', 'sbn-fonts-LICENSES.txt']
files += [name for name in ('sbn.d.ts', 'sbn-types/core.d.ts', 'sbn-types/scene.d.ts', 'sbn-types/browser.d.ts') if (source / name).exists()]
files += [chunk['file'] for chunk in manifest['chunks']]
convert_index=source/'sbn-convert-index.json'
if convert_index.exists():
    files += ['sbn-convert.js', 'sbn-convert-index.json', json.loads(convert_index.read_text())['file']]
language_index=source/'sbn-languages-index.json'
if language_index.exists():
    files += ['sbn-languages.js', 'sbn-languages-index.json', *[name for language in json.loads(language_index.read_text())['languages'] for name in (language['file'], *([language['fontFile']] if language.get('fontFile') else []))]]
font_index=source/'sbn-fonts-index.json'
if font_index.exists():
    files += ['sbn-fonts-index.json', *[face['file'] for face in json.loads(font_index.read_text())['faces']]]
with zipfile.ZipFile(destination, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for name in sorted(set(files)):
        path = source / name
        if not path.resolve().is_relative_to(source.resolve()):
            raise ValueError('Modular resource escapes the distribution')
        entry = zipfile.ZipInfo('sbn-modular/' + name, date_time=(2026, 1, 1, 0, 0, 0))
        entry.compress_type = zipfile.ZIP_DEFLATED
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, path.read_bytes(), compresslevel=9)
