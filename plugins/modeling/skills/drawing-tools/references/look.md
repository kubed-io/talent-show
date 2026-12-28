# Look

What makes a drawing readable in any tool. How a tool sets a colour or a font is on that tool's page: [the tools](../SKILL.md#find-the-tool).

## Settle first

What should colour mean here, if anything? What must a reader see first? Who reads it, and where: on a screen, in print, on a dark page? Is there a house style, or another page that this one must match? Answer from the task, or ask. If nobody can be asked, choose, and list your choices in the report.

## Rules

| Rule | Why |
|---|---|
| Colour has one meaning in a drawing, or none. Black on white is a good choice | Two meanings for one colour can't be read |
| Colours that a theme gives by itself mean nothing: switch them off, or give them the one meaning | A reader looks for the reason a box is pink |
| One exception at most: an emphasis on the one thing to see first, with a heavier line as well | A second one reads as a second meaning |
| Shape says what kind of thing it is. A notation's symbols stay uncoloured | Readers know the shapes already |
| Never colour alone: add a shape, a line weight, a dash or a word | [WCAG 1.4.1](https://www.w3.org/WAI/WCAG21/Understanding/use-of-color.html): some readers can't tell the hues apart |
| Text at least 4.5:1 on what is behind it, large text 3:1 | [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |
| A line that marks a shape at least 3:1 on what it sits on | [WCAG 1.4.11](https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html) |
| A vendor's icon keeps the vendor's colours, and the boxes around it have no fill | The icon is the meaning |

Hues that stay apart for most colour-blind readers. Use two to four, the pale one for the fill, the dark one for the line, and text in `#222222`:

| Hue | Line | Fill |
|---|---|---|
| Blue | `#0072b2` | `#e0eef5` |
| Orange | `#9e6d00` | `#fcf3e0` |
| Green | `#008762` | `#e0f3ee` |
| Purple | `#a36085` | `#f8eef4` |

## The key

- Every colour, line style and arrow that the notation doesn't explain has an entry. If nothing needs one, there is no key.
- The pages of one document share a key: same place, same order.

## Labels

- Each shape has its name in the shape itself, as the model writes it. A name in a loose text beside a shape is lost when either moves, and nothing can be matched to it.
- Name first, detail on a second line. One to three words on a line.
- If text doesn't fit, widen the shape or cut words. Don't shrink the font.
- The drawing speaks its readers' language.

Next: [layout](layout.md) for where things go, and [infrastructure](infrastructure.md) for accounts and networks.
