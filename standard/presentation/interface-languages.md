# Interface languages

This chapter describes how the SBN tools (viewer, designer, verifier and the website's controls) show their own
interface in the reader's language. It covers the **interface** only. The reference implementation is
`project/sbn/packages/viewer/src/i18n.ts`, with the English catalogues next to the code that uses them
(`messages-en.ts` in the `viewer`, `standalone` and `designer` packages).

## What is translated, and what is not

| Translated | Not translated |
|---|---|
| menus, buttons, labels, tooltips, dialogs, placeholders, status messages | the diagram: its titles, names, values and every word the renderer draws in it |
| accessible names (`aria-label`, `title`, `alt`) of the interface | exported and published pictures (their `<title>` and `<desc>` too) |
| diagnostics shown on screen, by code | diagnostic codes, verifier reports, files and `throw` messages (developer-facing) |
| | command ids, storage keys, CSS, data attributes and keyboard-shortcut names |
| | diagram type, method and profile names (standard content) |

A file's own language belongs to the file (vision aids part D), not to the interface.

## Catalogues

- **English is the source catalogue.** Every interface string has a key, and English reproduces the interface
  exactly as it was before translation. No test may need editing because of a catalogue.
- **A catalogue is a flat map from key to template.** A template uses `{name}` placeholders. A parameter value
  `@other.key` is itself looked up, so composed text relabels when the language changes. Whole sentences are one
  template, never pieces joined in code.
- **Plurals:** a key may have forms `key#zero`, `key#one`, `key#two`, `key#few`, `key#many` and `key#other` (the CLDR
  categories). The form is chosen by `Intl.PluralRules` for the language.
- **Numbers** in the interface follow the language's number format. English keeps plain digits.
- **Lookup falls back** from the locale (`fr-CA`) to its language (`fr`), then to English, then to the key.
- **Catalogues are registered at run time** (`registerCatalogue(locale, messages)`), so a page can load only the
  languages it needs. A catalogue may be partial; missing keys show English.

## Choosing the language

In order: the reader's **saved choice**; the address's `?lang=`; the computer's preferred languages
(`navigator.languages`), first match; then English. Only languages that have a catalogue are chosen. A region
(`fr-CA`) matches its language (`fr`). The Language item in the View menu lists each language **in its own name**,
and the choice is saved on that device.

## Live switching

Changing the language relabels the interface at once, with no reload and without losing work.
- Elements that stay on screen carry their catalogue key and are relabelled in place.
- Menus are built when they open, so they always show the current language.
- A message already on screen (a toast or a past status message) is not redrawn. The standing status line is.
- A dialog that is open keeps its language until it is closed.

## Direction

The page direction (`dir`) follows the language. Right-to-left languages mirror the interface. **The diagram does
not mirror:** its geometry and reading order stay as its type defines them, and so do the SBN source text and
other code fields, which stay left to right.

## Pseudo-locales (for testing)

Two languages are generated from English and cost no bytes:
- `en-XA`: letters accented, text about 35 % longer, wrapped in `⟦ ⟧`. Every interface string that is
  translatable shows the markers, so a string without them is a string that is not yet translatable, or is user
  content. Longer text shows whether a layout survives translation.
- `ar-XB`: the same text, set right to left, to prove the interface mirrors.

They are not offered in the Language menu unless one is already in use (`?lang=en-XA`).

## Diagnostics

A diagnostic keeps its stable `code` and its English `message`. On screen, the tools show the catalogue's template
for `diagnostic.<code>` when there is one, and the English message otherwise. A diagnostic that carries values needs
a parameter field and a template with placeholders.

## The language pack

Translations are **external resources**, not part of the tools' code, so a page loads only the language the reader
chose and the tools stay small. English is the only catalogue built into the code, and it is always the fallback.

- **Files.** A pack is a loader script `sbn-languages.js`, an index `sbn-languages-index.json` and one script per
  language, `languages/<locale>.js`. They sit beside the tool page (the viewer, designer and verifier downloads, the
  modular download and the website), like the optional fonts, so the pages also work from local files.
- **Loader.** The loader lists the languages (`SBN_LANGUAGES`: locale, the language's own name, direction, whether it
  is a draft) and loads one on request (`SBN_LOAD_LANGUAGE`). It carries no catalogue.
- **Without the pack,** or if a language cannot be loaded, the interface stays in English, with no error. A saved
  choice is kept and retried next time. The page's `lang` always names the language that is actually on screen.
- **If the index arrives late,** after the tool has started, the language is chosen once more, unless the reader has
  already picked one.
- **Choosing by script.** A region matches its language (`fr-CA` gets `fr`; `pt-PT` gets `pt-BR`). Chinese is matched
  by script: `zh-TW`, `zh-HK` and `zh-MO` get Traditional, `zh-CN`, `zh-SG` and a bare `zh` get Simplified. Punjabi is matched by script
  the same way: `pa` and `pa-IN` (Gurmukhi, India) get `pa`; `pa-PK` (Shahmukhi, written right to left) matches nothing and gets English.

### The Language menu

Every language selector (the website header, the tools' Language menu and the converter page) lists each language by its
**own name** (the manifest's `name`, in that language's spelling and script) followed, in brackets, by **its name in the
language now shown**, so a reader can recognise every language on offer: with English shown, `Italiano (Italian)`; with
Italian shown, `English (inglese)`. The language now shown has its own name alone (`Italiano`). The second name comes from
the browser's `Intl.DisplayNames` (CLDR data), so no translated language names are shipped; where it is missing, or gives
the same text, the own name stands alone.

### Languages shipped

English, Chinese (Simplified `zh-Hans`, Traditional `zh-Hant`), Japanese, Korean, Czech, French, German, Italian,
Polish, Russian, Spanish, Swedish, Indonesian, Portuguese (Brazil), Hindi (`hi`, Devanagari) and Punjabi (`pa`, Gurmukhi script as written in
India; Shahmukhi is not shipped): English plus 16 translations. All are left to right. Hindi and Punjabi write counts with the digits 0 to 9 and
bring their own open-licence fonts (Noto Sans Devanagari and Noto Sans Gurmukhi, SIL OFL 1.1), which are loaded only while one of these two languages is on screen.

### Drafts

Every translation is a **machine draft**. On 2027-01-01 the owner directed that the older translations be removed and all sixteen made again from the current English, so every language is a draft again and the sign-offs of 2026-12-27 no longer apply.

(Record, superseded 2027-01-01.) On 2026-12-27 the owner signed off French, German, Spanish and Punjabi; the
others (Czech, Hindi, Indonesian, Italian, Japanese, Korean, Polish, Portuguese (Brazil), Russian, Swedish, Simplified and
Traditional Chinese) await feedback and stay marked as drafts. The Language menu no longer says “draft”: About says it for a
draft language on screen, and the website's download page states which languages are signed off. A language's `draft` flag is
removed only when a person has reviewed it. A reviewer needs the language's `_glossary.json` (its chosen terms) and the English
source files in `project/sbn/assets/languages/en/`.

### What a language must have

A test holds every shipped language, drafts included, to the same standard:
- **every English key** is translated (no gaps);
- **the same placeholders** in every text (a plural form may use any placeholder of its group);
- **every plural form the language needs** (`Intl.PluralRules` lists them: Russian needs `one`, `few`, `many`, `other`);
- a closing `…` is kept (it marks a menu item that opens a dialog);
- the terms that are never translated (SBN, Mermaid, SVG, PNG, JSON, CSS, ScratchBird Software Inc., ScratchWeaver, …)
  stay as written.

Each translation records a short fingerprint of the English text it was made from (`_source.json`), so a later change
to the English shows which translations are out of date.

### The website

The website's own controls (header, navigation, theme and language selectors, menu button, project bar, footer and
filter counts) are translated from the same pack, in a `website` group of keys. The pages are generated from the
English catalogue (`en/website.json`), so the English page text cannot drift from it. **The pages' content is not
translated.** The reader's choice is shared with the tools (`localStorage` key `sbn.language.v1`).

## Not yet done

- **Diagnostic parameters.** Diagnostics that carry values (a name, a count) are shown in English, because the
  diagnostic has no field for its values yet. Four static ones have templates.
- **Right-to-left CSS.** None of the 14 translations is right to left. The interface mirrors through the page
  direction and logical properties where they were used, but a full audit of physical `left` and `right` rules waits
  for a right-to-left language.
- **Open dialogs** keep the language they opened in until closed, and past messages are not redrawn.
