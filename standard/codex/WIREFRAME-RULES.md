# Wireframe stencil, version 2 (`wireframe.ui@2`)

Owner direction, 3 December 2026 (Phase 1, item 1.5). `wireframe.ui@2` is a
low-fidelity screen wireframe. It describes what is drawn: controls, their
labels and drawn state, and areas marked on images. It implies no widget
behaviour, responsive layout, data loading, image fetching or navigation.
`wireframe.ui@1` stays unchanged beside it, with its seven controls.

## Controls

| Role | Drawn as |
|---|---|
| `ui.frame` | The screen or panel that scopes its controls |
| `ui.label` | Plain text |
| `ui.input` | A box with its title; with a placeholder, the title is small at the top and the placeholder is grey below it |
| `ui.button` | A rounded box with its title |
| `ui.checkbox` | A square with its title; ticked when `checked` |
| `ui.radio` | A circle with its title; filled when `checked` |
| `ui.dropdown` | A closed box with a chevron, showing its first option, or else its placeholder in grey, or else its title |
| `ui.list` | A box listing its rows |
| `ui.grid` | A titled box with a header row of column names, an optional type hint under each name, and empty body rows |
| `ui.tabs` | A row of tab labels over a panel; the first tab is drawn as active; with no options, a single tab named by the title |
| `ui.image` | A placeholder box with a cross, and any regions it lists |
| `ui.region` | A dashed outline with its title, inside the image that lists it as a member |

## Drawn fields (`metadata.x_ui`)

All fields are optional and describe only what is drawn.

| Field | Used by | Meaning |
|---|---|---|
| `checked` | `ui.checkbox`, `ui.radio` | Drawn ticked or filled |
| `placeholder` | `ui.input`, `ui.dropdown` | Grey hint text inside the control |
| `options` | `ui.dropdown`, `ui.tabs` | Option or tab labels, in order. A closed dropdown shows only the first |
| `columns` | `ui.grid` | Header columns: `name` (required), optional `id`, `width` (a relative weight, default 1) and `datatype` (drawn as a small hint under the name) |
| `bounds` | `ui.region` | Where the region sits on its image (see below) |

Which data a control or grid column shows is recorded with `bind`, not in
`x_ui` (see [Identity and data bindings](../language/09-language-reference.md#identity-and-data-bindings)).
The existing `x_ui` fields `bindings` and `commands` are unchanged; their
review is a separate item.

## Regions on images

A region is listed in its image's `members`. Its `bounds` are fractions of the
image's drawn box: `x` and `y` measure from the top-left corner (0 to 1);
`width` and `height` are parts of the whole (above 0, at most 1). A region
therefore stays on the same part of the picture at any drawn size.

```text
element Help as ui.region
    with
        metadata
            x_ui
                bounds
                    x 0.6
                    y 0.1
                    width 0.3
                    height 0.4
element Banner as ui.image
    with
        members
            item Help
```

## Verification

- A control that is not in a view region scoped to a `ui.frame` is a warning
  (`DDN-UI-FRAME`). Regions are exempt, because they belong to an image.
- A `ui.region` placed directly in the view, rather than listed by an image, is
  a warning (`DDN-UI-REGION`).
- Bounds outside the ranges above are schema errors.

The gallery example is `website/examples/basics/113-wireframe-v2.ddn`.
