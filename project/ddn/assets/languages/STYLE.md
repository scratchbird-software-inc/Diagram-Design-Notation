# Style rules for the Hindi (hi) and Punjabi (pa) translations

Read this and the language's `_glossary.json` before translating. The English source files are in `en/`; the files to fill are in `hi/` and `pa/` (they start as copies of the English; `untranslated-seed.json` lists what is still English). Work through the chunks described in the translators' instructions and apply them with `node project/ddn/tooling/language-fill.mjs apply <locale> done-NN.json`, which refuses an entry that breaks a rule below.

## Which languages

- **hi**: Hindi, Devanagari script, left to right.
- **pa**: **Punjabi (India), Gurmukhi script**, left to right, as written in the Indian Punjab. Use the vocabulary, spelling conventions and date and unit conventions of Indian Punjab. **Shahmukhi (the right-to-left Arabic script used in Pakistan) is out of scope**: do not write it, and do not use Shahmukhi-only spellings.

## Register and address

- Formal and polite throughout. Hindi: address the reader as **आप** (never तुम or तू), imperative buttons and menu items in the polite form (for example "सहेजें", "खोलें", "हटाएँ"). Punjabi: **ਤੁਸੀਂ** (never ਤੂੰ), polite imperatives ("ਸੰਭਾਲੋ", "ਖੋਲ੍ਹੋ", "ਹਟਾਓ").
- Short interface labels stay short: a button is one or two words, a menu item names the action. Prefer the form a native Indian software product would show.
- Sentences that end with … (an item that opens a dialog) keep the closing ….
- Do not add or remove sentences, and do not explain; translate what the English says.

## Words

- Technical terms: use the **common English loanword written in the language's own script** as Indian software does (Hindi: डायग्राम, व्यूअर, वेरिफ़ायर, डिज़ाइनर; Punjabi: ਡਾਇਗ੍ਰਾਮ, ਵਿਊਅਰ, ਵੈਰੀਫਾਇਰ, ਡਿਜ਼ਾਈਨਰ). Ordinary words are plain Hindi or plain Punjabi. Use the terms of `_glossary.json` every time; the same English word gets the same translation everywhere.
- Where Hindi and Punjabi have a well-known plain word that users know from phones and common software (save, open, delete, search, close, settings), use it rather than a loanword.
- **Names stay in Latin script as written**: DDN, DDNN, DDNA, SVG, PNG, JSON, CSS, Mermaid, PlantUML, draw.io, GraphML, BPMN, Graphviz, Structurizr, ScratchBird Software Inc., ScratchWeaver, GPL-2.0-or-later, scratchbird.ca, Inter, Tabler, Iconoir, file names (`ddn-viewer.html`), keyboard keys written as in the English (Ctrl, Alt, Shift) and anything inside `<code>…</code>`, which is copied unchanged.
- Words drawn inside diagrams are not translated and are not in these files.

## Numbers, dates and units

- **Western digits 0 to 9** for every count and number, in both languages (never ०१२३ or ੦੧੨੩). Percent: `50%` as in the English.
- Do not rewrite a number inside a sentence; keep the placeholder (`{count}`). The program formats it (Indian digit grouping such as 12,34,567 is applied by the program, not by you).
- Dates and units follow Indian usage where a string spells one out; the month names of the gantt scale are fixed by the standard and are not in these files.

## Placeholders and markup (checked by the apply tool)

- Keep every `{name}` exactly (same names, any order the grammar needs). Do not translate inside the braces.
- Plural keys (`key#one`, `key#other`): Hindi and Punjabi have the same two forms as English (`one`, `other`). In both languages `one` covers the numbers 0 and 1, so write the `one` form so that it also reads correctly for 0 and for 1 (for example "{count} तत्व" works for both).
- Page text (`content.json`, keys `c.xxxxxxxx` and `gallery.*`) keeps the same HTML tags in the same order, the same link addresses and `<code>` unchanged. Translate the words between the tags.
- A value must not start or end with a space and must not be empty.

## What a value may leave in English

Only text with no words to translate (a lone product name, a file name, a number with a unit symbol). A value equal to the English is refused by the tests unless its key is listed in `same-as-english.json`, which the maintainers curate. A translation must contain letters of the language's script (Devanagari for hi, Gurmukhi for pa).

## Review

Both languages stay marked **draft** in the language menu until a native-speaking reviewer has signed off on the site; then the `draft` flag is removed from `manifest.json`, `untranslated-seed.json` must be empty and the stamps are written with `node project/ddn/tooling/language-source.mjs --stamp hi` (and `pa`). See `REVIEW-NOTES.md` for the glossary decisions that need a native check first.
