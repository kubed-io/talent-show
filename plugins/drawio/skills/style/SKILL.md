---
name: style
description: "Use when choosing how a draw.io diagram looks: colour, a palette or a key, fonts, sizes, spacing, layout, flow direction and edge routing, labels that wrap badly, or restyling a page so it reads well. Also when a diagram's colours must be accessible (contrast, colour-blindness)."
---

# Styling a draw.io diagram

What holds in every tool, not only here, is in [drawing-tools](modeling:drawing-tools), its `references/look.md` and `references/layout.md`.

Style is a choice, so this skill gives a way to choose, not one palette. Whatever is
chosen, the rules below make sure it was chosen on purpose, written down, and
readable by everyone.

## 1. Settle the open questions

When the brief doesn't already answer them:

1. What should colour mean here: the system or lane, a team, a phase, a risk, or
   nothing, which keeps draw.io's default black on white?
2. What must a reader see first?
3. Who reads it, and where: on screen, printed, dark mode, projected? Can anyone among
   them not tell red from green?
4. Is there a house palette or brand to follow, or other pages this one must match?
5. How strict: plain notation for people who know it, or friendlier for people who don't?
6. Does anything need emphasis: one path, one risk, one state?

In a conversation, ask the user. A subagent has nobody to ask: it answers them itself
from its brief, and lists its answers first in its report, so the caller can correct
them. Either way the answers get written down.

## 2. Apply the rules

| Rule | Why |
|---|---|
| Colour has **one** meaning in a diagram, and the key says what | Two meanings for one colour can't be read |
| At most **one** exception: an emphasis colour on the thing a reader must see first, paired with a heavier stroke and given its own key entry | One exception, keyed, reads as intended. A second, or one with no key entry, reads as a second meaning |
| Shape carries the element's kind. Notation shapes (BPMN events, UML classes) keep draw.io's monochrome default | Readers already know the shapes. Colouring by kind adds nothing and costs the colour's one meaning |
| Never colour alone: pair it with a shape, a stroke weight, a dash or a label | [WCAG 1.4.1](https://www.w3.org/WAI/WCAG21/Understanding/use-of-color.html). About 1 in 12 men can't tell some hues apart |
| Text at least 4.5:1 on the fill behind it (3:1 at 24 px, or 19 px bold) | [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |
| A stroke that marks a shape at least 3:1 on what it sits on | [WCAG 1.4.11](https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html). Most of draw.io's own swatch strokes fail this |
| Pick hues from a colour-blind-safe set: tint them for fills, darken them for strokes | [references/palettes.md](references/palettes.md) has the set with its contrast worked out |
| Emphasis by stroke weight or a label, colour only as well | It survives printing and colour-blindness |
| Every colour that means something has a key entry | A colour nobody can decode is decoration |
| The pages of one document share one key: a later page copies the first page's key (place, width, order) and lists only its own entries. Give the key's container the id `key`, and put its sample shapes and edges inside it | A reader flipping pages finds the key where it was. `check.py --bpmn` skips the samples inside a container named `key`; loose samples read as model errors |
| Colour sparingly. Flow left to right (or top down), no crossing flows, default symbol sizes | [Camunda's readable-models practice](https://docs.camunda.io/docs/components/best-practices/modeling/creating-readable-process-models) |

Check the contrast, don't eyeball it: `check.py --contrast` in the
[xml](../xml/SKILL.md) skill flags every label and stroke under its threshold,
against the right background (its own fill, else its lane, pool or the page).

## 3. Look at it

Export the page as PNG (the [editor](../editor/SKILL.md) skill says how) and fix what
reads badly: fonts too small, a crushed title, labels wrapping into three short lines
(widen the shape, or give an outside label `labelWidth`), a label on a border, empty
strips, a long detour, wasted space. Then run the contrast check.

## Restyling a whole page

Read the page's XML once, rewrite the style strings in one pass, and import it back
with `import-diagram` `mode: replace` on that page. On a one-page document this kept
every id, label, geometry and edge, and took about 15 calls where restyling cell by
cell took 75. Whether `replace` leaves a document's *other* pages alone is untested:
on a multi-page document, restyle in place or confirm that first.

## References

| Need | Read |
|---|---|
| Fonts, sizes and spacing, grids, flow direction, edges and their routing, shapes, looks (sketch, shadow, dark), the full self-review | [references/style.md](references/style.md) |
| The colour-blind-safe set with fills, strokes and their contrast; a worked example; draw.io's defaults | [references/palettes.md](references/palettes.md) |
| What is specific to styling each kind of diagram, with a link to its page | [references/by-diagram-type.md](references/by-diagram-type.md) |

## Common mistakes

| Mistake | Instead |
|---|---|
| Green start, amber gateway, red end | Nothing in BPMN or draw.io asks for it. Keep events and gateways monochrome; colour, if any, marks the system |
| draw.io's swatch strokes (`#82b366`, `#d6b656`, `#d79b00`) on white or a tint | They come out under 3:1. Use the darkened strokes in palettes.md |
| A colour with no key entry | Add it to the key, or drop the colour |
| A red stroke on the one terminating end, unexplained | Allowed as the one emphasis, with a heavier stroke and its own key entry; otherwise it reads as a second meaning |
| A subagent styling by taste and reporting only "done" | Answer the questions, list the answers first, then what changed |
| Shrinking the font to fit | Widen the shape or shorten the label. 12 px is the floor for labels, 11 for edge labels |
