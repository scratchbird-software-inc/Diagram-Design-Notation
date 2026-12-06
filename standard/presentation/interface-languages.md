# Interface languages

This chapter describes how the DDN tools (viewer, designer, verifier and the website's controls) show their own
interface in the reader's language. It covers the **interface** only. The reference implementation is
`project/ddn/packages/viewer/src/i18n.ts`, with the English catalogues next to the code that uses them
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
not mirror:** its geometry and reading order stay as its type defines them, and so do the DDN source text and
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
