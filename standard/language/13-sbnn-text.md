# SBNN: keyed text kept out of the SBN file

SBNN is the family member that holds bulky notes and text outside the core SBN file. The text can then change without touching the SBN file, whose formatting stays the same. An SBNN file is a companion: an SBN file attaches it with `include`, and it cannot be opened on its own (see [the SBN file family](09-language-reference.md#the-sbn-file-family)).

This chapter also settles item 1.11 (multiline text). The need for multiline text is met by SBNN entries and their newline symbol. SBN quoted values still never cross a physical line.

## An SBNN file

```text
version sbnn_v1.00

// Short entries sit on one line after the colon.
text customer-title : Customer\naccount
text customer-description : Who buys from us

// Long entries are an indented body.
text customer/notes
    The **name** is required.\nThe next line.

    A second paragraph.
```

- The first statement is `version sbnn_v1.00`. The only other root statement is `text KEY`. Full-line `//` comments and blank lines between entries are ignored.
- A **key** is made of letters, digits, `_`, `-` and `/`, and starts with a letter, digit or `_` (`sbnn.key`). Keys contain no dots, so they also work in dot-separated table rows. Use `/` to group keys (`customer/notes`).
- An entry's text is either everything after the colon (trimmed), or its indented body. Writing both is an error (`sbnn.both`).
- A body follows the rules of a `notes` body: the first non-blank line's indentation is removed from every line, extra indentation and blank lines inside the body are kept, and trailing blank lines are dropped. The body ends at the next line that is not indented.
- Each key is defined once across all SBNN files the workarea includes (`sbnn.duplicate`).

## Using an entry from SBN

Write `text @KEY` in place of a text value:

```text
version sbnd_v1.00
include "customer.sbnn"

erd Sales
    Customer : text @customer-title
        with
            description text @customer-description
        data
            field.comment
            Key.text @customer-key
        notes about text @customer/notes : ##About
```

| Slot | Form |
|---|---|
| A declaration's title (after the colon) | `Customer : text @KEY` |
| Any property whose value is text | `description text @KEY` |
| A table cell in a column with no type or the `text` type | `Key.text @KEY` |
| A `notes` body | `notes NAME text @KEY : Title`; the colon and title are optional in this form. The notes then have no indented body (`sbnn.both`) |

- The reference is the whole value: `text @KEY` cannot be mixed with other text in the same slot.
- A key that no included SBNN file defines is an error (`sbnn.missing`), and the slot is empty.
- A key found only in an SBNN file that no SBN file includes is an error (`sbnn.not-included`).
- An entry that no SBN text uses gives a warning (`sbnn.unused`).

The text is resolved when the files are decoded, so the model, layout, routing, verification and export all see the text itself, exactly as if it had been written in place. The SBN file and its SBNN files together are the point-in-time record of the work.

## Embedded formatting

- **Newline symbol.** `\n` in SBNN text is a line break.
  - In a title, label, property or table cell, the decoded model holds the break as U+2028 LINE SEPARATOR. That keeps it distinct from an ordinary newline in data, which is still shown as a space.
  - The text is drawn on more than one line, and each line is measured: a card is as wide as its longest line, and a card header or table row grows by one line height per break.
  - In a `notes` body (Markdown), `\n` is a hard line break inside the paragraph.
- **Backslash.** `\\` writes one backslash, so `C:\\new` is the text `C:\new`.
- **Markdown.** A notes body uses the notes text profile (the CommonMark subset plus `++underline++`), unchanged.
- In ordinary SBN quoted values, `\n` is not a line break. It is shown as written, with the warning `sbnn.newline-literal`.

## Editing

An SBNN file is plain text and is edited as text. In the tools, open the SBN file together with its SBNN files (or drop them together); editing an SBNN entry redraws the diagram at once. Editing an SBNN-backed value in the visual designer writes the new value into the SBN file in place of the reference.
