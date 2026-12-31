# Packet layout (`packet.layout@1`)

Owner direction, 4 December 2026 (Phase 1, item 1.12). `packet.layout@1` draws the bit-field
header figures used in protocol specifications: a bit ruler across the top, rows of a fixed number
of bits, and each field as a box spanning its bits. It is display only: nothing is encoded or
decoded.

## Elements

| Item | Drawn as |
|---|---|
| `record` | One packet or header, with its title above its ruler. Several records are drawn one under another. |
| `field` | A box spanning the field's bits. Fields are derived from the rows of the record's data table, so each box selects its own field element. |
| `note` | A note beside the packets |

There are no connectors.

## Fields (the record's data table)

Owner choice: fields are written as a data table on the record, one row per field.

| Column | Meaning |
|---|---|
| `field` | The field name |
| `bits:integer` | Its width in bits (required, a positive whole number) |
| `start:integer` | Optional: the bit the field starts at, to leave a deliberate gap. Otherwise a field follows the previous one. |
| `variable:boolean` | Optional: the field has variable length; it is drawn at its stated width with a dashed outline and "…" |

```
element "UDP header" as record
    with
        content
            shape "record"
    data
        field.bits:integer
        "Source port".16
        "Destination port".16
        "Length".16
        "Checksum".16
```

`content shape "record"` is not needed for drawing; it states the record's data shape, which the
review-level completeness check asks for on every `record`.

A record with no fields yet is valid and is drawn as its title and ruler.

## View settings (projection options)

| Option | Meaning |
|---|---|
| `row_bits` | Bits per row, 1–128, default 32 |
| `bit_origin` | `left` (default, the RFC convention: bit 0 at the left) or `right` |

The ruler numbers every bit when there is room, otherwise every fourth or eighth. A field that
crosses the end of a row continues on the next row, labelled "(cont.)". A name too long for its box
is drawn smaller, then shortened with "…"; the full name stays on the field element.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-PACKET-WIDTH` | error | a field without a positive whole number of bits, or a data table with rows but no `bits` column |
| `SBN-PACKET-OVERLAP` | error | a field that starts inside an earlier field |
| `SBN-PACKET-GAP` | warning | bits not covered by any field; they are drawn hatched |

## Not included

Encoding or decoding packets, field values, checksums and byte order, and computing variable
lengths.

Gallery example: `website/examples/basics/121-packet-layout.sbnd` (the IPv4 header of RFC 791 and
the UDP header of RFC 768).
