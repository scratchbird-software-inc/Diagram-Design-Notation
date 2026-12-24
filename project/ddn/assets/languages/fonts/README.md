# Interface language fonts

Hindi (`hi`, Devanagari) and Punjabi (`pa`, Gurmukhi script, as written in India) need glyphs that the usual interface font (Inter) does not have. These two open fonts are bundled so that every visitor sees the scripts correctly even on a computer with no Indic font:

| Family | Language | Version | Weights | Subset file |
| --- | --- | --- | --- | --- |
| Noto Sans Devanagari | Hindi | 2.007 | 400 to 700 | `noto-sans-devanagari/NotoSansDevanagari-Subset.woff2` |
| Noto Sans Gurmukhi | Punjabi | 2.004 | 400 to 700 | `noto-sans-gurmukhi/NotoSansGurmukhi-Subset.woff2` |

Both use the SIL Open Font License 1.1 (no Reserved Font Name is declared); the licence text of each is kept unchanged beside its font. [manifest.json](manifest.json) records the official release, the checksums of the upstream files, the subset and the checksums of the files distributed here.

**Loaded only when needed.** The language pack builds one small script per language (`languages/hi-font.js`, `languages/pa-font.js`). The pack's loader runs it only when that language is chosen, so no visitor of another language downloads these fonts. The script defines the `@font-face` rule (the font as a data URL, so it also works from local files) and puts the font in the interface font stack of `:root:lang(hi)` or `:root:lang(pa)`, followed by system fonts that cover the script (Mukta, Nirmala UI, Kohinoor Devanagari, Devanagari Sangam MN; Raavi, Gurmukhi MN, Gurmukhi Sangam MN). If the script is missing (a single-file download used on its own), the browser's own fallback fonts are used.

**How the files were made** (fonttools 4.69.1, brotli): take the official release's `slim-variable-ttf` file (weight axis only), keep the script's Unicode block, the Latin digits and punctuation the interface mixes with it, the zero-width joiners and the dotted circle, keep every layout feature (Indic shaping needs them), and save as WOFF2:

```sh
pyftsubset "NotoSansDevanagari[wght].ttf" --unicodes="U+0900-097F,U+A8E0-A8FF,U+0020-007E,U+00A0,U+00B7,U+2010-2015,U+2018-201D,U+2022,U+2026,U+20B9,U+200C,U+200D,U+25CC" --layout-features='*' --flavor=woff2 --notdef-outline --no-hinting --output-file=NotoSansDevanagari-Subset.woff2
pyftsubset "NotoSansGurmukhi[wght].ttf" --unicodes="U+0A00-0A7F,U+0020-007E,U+00A0,U+00B7,U+2010-2015,U+2018-201D,U+2022,U+2026,U+20B9,U+200C,U+200D,U+25CC" --layout-features='*' --flavor=woff2 --notdef-outline --no-hinting --output-file=NotoSansGurmukhi-Subset.woff2
```

These fonts are for the interface and the web pages. Text drawn inside diagrams is separate and is not changed by them.
