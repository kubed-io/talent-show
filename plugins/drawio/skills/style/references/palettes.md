# Palettes

Colour data for the [style](../SKILL.md) skill's rules: hues that stay apart for
colour-blind readers, with fills and strokes whose contrast is already worked out.
Check a finished page with `check.py --contrast` from the
[xml](../../xml/SKILL.md) skill.

## draw.io's default

Unset colours are black text and strokes on a white fill, on a white page. draw.io's
own notation libraries add no colour: its BPMN shapes set no fill or stroke at all, and
the only colour in `Sidebar-BPMN.js` is a grey `#C0C0C0` on the shaded message envelope
and the shaded choreography bands, which the BPMN spec requires (§7.5). Monochrome is a
correct choice, not a missing one.

## A colour-blind-safe set

The eight hues of the Color Universal Design (CUD) palette stay distinguishable for the
common kinds of colour-blindness. Few of them work as strokes or text as they are, so
each has a darkened stroke and a pale tint for fills. Ratios are WCAG contrast.

| Hue | As published | On white | Stroke and text | On white | Tint for fills | Stroke on tint |
|---|---|---|---|---|---|---|
| blue | `#0072b2` | 5.19 | `#0072b2` | 5.19 | `#e0eef5` | 4.37 |
| orange | `#e69f00` | 2.25 | `#9e6d00` | 4.52 | `#fcf3e0` | 4.10 |
| sky blue | `#56b4e9` | 2.31 | `#3c7da3` | 4.51 | `#eaf6fc` | 4.10 |
| bluish green | `#009e73` | 3.42 | `#008762` | 4.52 | `#e0f3ee` | 3.93 |
| vermillion | `#d55e00` | 3.87 | `#c35600` | 4.51 | `#f9ebe0` | 3.87 |
| reddish purple | `#cc79a7` | 3.06 | `#a36085` | 4.60 | `#f8eef4` | 4.05 |
| yellow | `#f0e442` | 1.32 | `#7f7822` | 4.55 | `#fdfbe8` | 4.37 |
| black | `#000000` | 21 | `#000000` | 21 | `#e0e0e0` | 15.91 |

The darkened strokes reach 4.5:1 on white, so they also work as text. Body text on any
tint: `#222222` (over 12:1). For more hues, or sequential and diverging scales, use a
[ColorBrewer](https://colorbrewer2.org) scheme marked colour-blind safe, and darken its
strokes the same way.

Using it: one hue per value of the colour's one meaning (one per system, say), the tint
for that lane or container and its tasks, the darkened stroke for their outlines. Two to
four hues per diagram. Neutral elements stay white with `#444444` or `#666666` strokes
(9.74 and 5.74 on white).

## Worked example: a BPMN process, coloured by system

From a page of a process run by two systems, where colour means "which system does
this". Events and gateways keep their shapes and no colour.

| Element | Fill | Stroke |
|---|---|---|
| Lane and tasks of system A | `#eaf3fa`, tasks `#d6e8f5` | `#0072b2` |
| Lane and tasks of system B | `#fdf3e3`, tasks `#fbe5c3` | `#b35f00` |
| Black-box pool | `#f5f5f5` | `#6b6b6b` |
| Events, gateways | white | `#444444`, told apart by shape and stroke weight |
| The one end that stops everything | white | `#b3261e`, 3 px |
| Data objects | white | `#666666` |
| Sequence flow / message flow / text | — | `#333333` / dashed `#555555` / `#222222` |

Every stroke passes 3:1 on its lane (4.20 to 4.89) and every label 12:1 on its fill. The
key has a swatch for each lane, the black-box pool and the red end. One gap: a lane with
no tasks carries its colour only in its tint.

## Dark pages

draw.io renders unset colours for a dark theme by itself when `adaptiveColors="auto"`
is set on `mxGraphModel`. For explicit colours that must change with the theme, give
both: `fillColor=light-dark(#e0eef5,#1e3a5f)`. Re-run the contrast check against the
dark background (`background=` on the model) before calling it done.
