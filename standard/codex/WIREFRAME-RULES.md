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
The earlier `x_ui` fields `bindings` and `commands` were removed on 3 December
2026: `bind` records data, and how a screen action is authorised, validated or
audited belongs to the application, not the drawing. A note or a requirement
(`x_requirement`) can record such intent beside a screen.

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
  (`SBN-UI-FRAME`). Regions are exempt, because they belong to an image.
- A `ui.region` placed directly in the view, rather than listed by an image, is
  a warning (`SBN-UI-REGION`).
- Bounds outside the ranges above are schema errors.

The gallery example is `website/examples/basics/113-wireframe-v2.sbnd`.

# Screen flow (`wireframe.flow@1`)

Owner direction, 3 December 2026 (Phase 1, item 1.5). A screen flow, or
storyboard, shows how screens lead to each other. It uses the same twelve
controls as `wireframe.ui@2` and adds `navigation` arrows.

## Screens and layout

- A screen is a `ui.frame` that scopes a view region; its controls are the
  region's members. The screen is drawn as that region's frame.
- Screens are placed side by side from left to right, and each screen's
  controls top to bottom. The profile default is `layout.algorithm layered`
  with `layout.direction down`, which applies within a screen.

## Navigation arrows

`navigation` is a native relation token over RL25 (flows-to). It runs from a
control, an image region or a screen to the screen it leads to; the target is
always a `ui.frame`. A region is named as a member of its image:

```text
connect CheckoutButton to Checkout as navigation
    with
        metadata
            x_ui
                trigger click
connect Banner at Help to HelpPage as navigation
    with
        metadata
            x_ui
                trigger click
                action overlay
                url "https://example.com/help"
```

| Field (`metadata.x_ui` on the arrow) | Values | Drawn as |
|---|---|---|
| `trigger` | `click`, `hover`, `delay` | Part of the arrow's label |
| `action` | `navigate`, `back`, `overlay` | Part of the arrow's label |
| `url` | text | Part of the arrow's label, as plain text |

The label joins the arrow's own title (if any), trigger, action and url with
` · `. A url is never drawn as a link, and nothing is executed: the file
records which screen a control leads to, not how software navigates. A
region's arrow starts at the region's edge inside its image.

`wireframe.ui@2` (a single screen) keeps `assoc` only. `navigation` is also
admitted by native `sbn@1`.

## Verification

- The frame and region warnings of `wireframe.ui@2` apply.
- A `navigation` arrow whose target is not a `ui.frame` is an error (endpoint
  contract). Trigger and action values outside the lists above are schema errors.

The gallery example is `website/examples/basics/114-screen-flow.sbnd`.
