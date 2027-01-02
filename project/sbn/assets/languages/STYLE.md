# Style rules for the translations

## Every language

A language is made whole, from the English as it is now: `node project/sbn/tooling/language-fill.mjs whole <locale> <dir>` writes every text in numbered files, the translator writes a `done-NN.json` for each, a `glossary.json` and a `same.json`, `test` checks them and `replace` puts the new language in place of the old one. Nothing partly done can be put in place.

- Write what a good native software product and its manual would say. Translate the meaning, not the words one by one. Do not add, leave out or explain anything.
- Use the same word for the same thing everywhere: choose the terms of `glossary-terms.json` first, and keep to them in buttons, messages and page text. A page that names a button or a menu uses exactly the words of that button or menu in the same language.
- Buttons and menu items are short. Use the form that is usual for software in the language.
- Names of products and formats, file names, keys of the keyboard, web addresses and everything in `<code>` stay as written. Words of the SBN language itself (such as `view`, `connect` or a diagram type's id) stay English when they are quoted as something to type.
- Keep every `{placeholder}` and every HTML tag, with the same tags in the same order and the same link addresses. Put the sentence's own word order around them.
- A text with plural forms has one entry for each form the language needs. Write each so that it reads correctly for every number that uses it.
- A text may equal the English only when the word really is the same in the language; it is then listed in `same.json`.
- Use the punctuation and quotation marks that are usual in the language. Keep a closing ….

| Language | Address the reader as | Notes |
|---|---|---|
| cs | vy (polite) | Buttons in the infinitive or as a noun |
| de | Sie | Buttons in the infinitive; compounds written as one word |
| es | usted | Neutral Spanish for every country; buttons in the infinitive |
| fr | vous | Buttons in the infinitive; a space before : ; ? ! |
| hi | आप | See below |
| id | Anda | |
| it | Impersonal, or Lei where a person must be addressed | Buttons as a verb in the form usual for Italian software |
| ja | です and ます style | Buttons as nouns or dictionary form; full-width punctuation in sentences |
| ko | 합니다 style | Buttons as nouns |
| pa | ਤੁਸੀਂ | See below |
| pl | Impersonal, polite | Buttons in the imperative, as Polish software does |
| pt-BR | você | Buttons in the infinitive |
| ru | вы (small letter) | Buttons in the infinitive |
| sv | du | Buttons in the imperative |
| zh-Hans | 您 in sentences | Mainland terms; full-width punctuation |
| zh-Hant | 您 in sentences | Taiwan terms, not a conversion of zh-Hans; full-width punctuation |

# Further rules for Hindi (hi) and Punjabi (pa)

Read this and the language's `_glossary.json` before translating. The English source files are in `en/`; the files to fill are in `hi/` and `pa/` (they start as copies of the English; `untranslated-seed.json` lists what is still English). Work through the chunks described in the translators' instructions and apply them with `node project/sbn/tooling/language-fill.mjs apply <locale> done-NN.json`, which refuses an entry that breaks a rule below.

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
- **Names stay in Latin script as written**: SBN, SBNN, SBNA, SVG, PNG, JSON, CSS, Mermaid, PlantUML, draw.io, GraphML, BPMN, Graphviz, Structurizr, ScratchBird Software Inc., ScratchWeaver, GPL-2.0-or-later, scratchbird.ca, Inter, Tabler, Iconoir, file names (`sbn-viewer.html`), keyboard keys written as in the English (Ctrl, Alt, Shift) and anything inside `<code>…</code>`, which is copied unchanged.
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

Both languages stay marked **draft** in the language menu until a native-speaking reviewer has signed off on the site; then the `draft` flag is removed from `manifest.json`, `untranslated-seed.json` must be empty and the record of the English each text was made from (`_source.json`) is written by the tool. See `REVIEW-NOTES.md` for the glossary decisions that need a native check first.
