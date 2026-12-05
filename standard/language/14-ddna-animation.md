# DDNA: animating DDN elements, and DDN's own connector motion

DDN itself carries minimal animation: connector `motion`, an SVG effect that is part of the drawing. DDNA is the optional family member that animates DDN elements step by step. A DDNA file is a companion: a DDN file attaches it with `include`, and it cannot be opened on its own (see [the DDN file family](09-language-reference.md#the-ddn-file-family)).

Neither kind of animation changes the model or runs anything. Both are deterministic and drawn entirely by the client.

## Connector motion (DDN)

```text
connect Queue to Worker as flow named Dispatch
    with
        properties
            motion flow
            marker square
            rate 6
            speed 140
```

| Property | Values | When absent |
|---|---|---|
| `motion` | `flow`: markers travel along the route. `pulse`: the route's stroke pulses. `none`: static. | `none` |
| `marker` | `circle`, `square`, `rect` (a half-height bar) | `circle` |
| `marker_size` | 0.01 to 128 px | 8 px |
| `marker_color` | a colour | the connector's colour |
| `rate` | markers on the route at once, 1 to 32 | 1 |
| `speed` | px per second along the route | 60 |
| `pulse_color` | the pulse's peak colour | `#244cb4` (the base theme accent) |

- One trip of a marker takes the route length divided by `speed`. With `rate` above 1, the markers are spread evenly along the route from the first frame, so the first frame is always the same.
- A pulse cycles once every 1.6 s.
- Motion is SVG animation (SMIL) on the drawn route, so exported SVG files animate too.
- When the reader asks for reduced motion (the system setting, or the tools' Reduced motion setting), the animation stops at its first frame.
- Markers are decoration: they are not selectable and are hidden from assistive technology.
- Motion is drawn on connectors that the main graph renderer draws (`ddn@1`, ERD, UML structure and the other graph diagram types). Other diagram types keep a static route.

## A DDNA file

```text
version ddna-next-1

animation "Place an order"
    view Checkout
    duration 1200ms
    step : The customer browses
        show Storefront
        highlight Storefront
    step : The cart is filled
        show "Cart service"
        flow "Add to cart"
    step : Payment
        show "Payment gateway"
        flow Pay
        dim Storefront
        duration 2s
```

- The first statement is `version ddna-next-1`. The only other root statement is `animation NAME`. Animation names are unique across the workarea (`ddna.duplicate`).
- `view NAME` names the DDN view the animation plays in (required; `ddna.view` if it is missing or not a view).
- `duration` is the default time each step is shown, in milliseconds (`800` or `800ms`) or seconds (`1.5s`), from 1 ms to 10 minutes (`ddna.duration`). The default is 1000 ms. A step can set its own `duration`.
- `step` starts a step; `step : caption` gives it a caption, which the player shows.
- A step holds actions, one per line: `show`, `hide`, `highlight`, `dim` or `flow`, each followed by the name of an element or connector. Any other line is an error (`ddna.statement`).
- Names are written as in DDN (quote a name with spaces or reserved words). An unqualified name resolves in the DDN file that includes the DDNA file. `"file.ddn"::Name` names something in another included file. An unknown name is the usual `reference.unresolved` error.
- `flow` needs a connector (`ddna.flow`). A connector is named with `connect A to B named NAME`.
- A target that the animation's view does not show gives the warning `ddna.not-shown`, because the action would have no effect.

## What each step shows

- **Step 0** is the DDN drawing, unchanged.
- **`show` and `hide` last.** They apply from their step onwards. A target whose first `show`/`hide` is `show` is hidden before that step, so the picture builds up. Every other target starts visible.
- **A connector is hidden** while either of its ends is hidden.
- **`highlight`, `dim` and `flow` apply only during their own step.**
  - `highlight` draws an amber outline (`#f59e0b`) around the target.
  - `dim` draws the target at a quarter of its opacity.
  - `flow` sends three amber markers along the connector, as connector motion does.
- The animation only changes how its view is drawn. Other views are unchanged.

## Playing

- When a workarea has an animation, the viewer's toolbar shows an Animation group:
  - a list of the animations;
  - Restart (back to step 0);
  - Play / Pause (one step after another, each for its duration, stopping at the last step);
  - Step (the next step, then back to step 0 after the last);
  - the current step and its caption.
- An export (SVG, PNG and the other formats) shows the step that is on screen.
- With reduced motion, steps still change, but flow markers do not move.

The `animation` trace that a view can already declare in DDN (`animation` with `steps`, `marker_color` and `label`) plays the same way. It plays as one animation named by its label, with one step per listed element. Each step highlights its element and sends flow along the connector from the previous element, when there is one.
