# Design: the back of the packet

One idea runs through the site: **the ingredient list is the interface.** You paste a label and the
same text comes back marked up, each ingredient highlighted in its rating colour, with one large
number beside it. The layout borrows from the printed nutrition panel: heavy rules, tight rows,
figures that line up. No food photography is needed, so pages stay light.

Direction chosen from the existing brand and the product itself. It was **not** compared against a
library of real sites (the UXKIN tools were not connected).

Tokens live in `src/styles/global.css`. Pages use names, never raw values. Each has a dark value.

## Colour

| Token | Role |
|---|---|
| `--bg`, `--card`, `--surface` | porcelain page, white panel, quiet fill |
| `--ink`, `--ink-soft`, `--ink-faint` | headings and rules, body, small print (all at least 4.5:1) |
| `--line` | hairlines between rows |
| `--primary` (cobalt) | buttons, links, current page. Nothing else. |
| `--accent` (herb) | one highlighter mark per page, on the headline |
| `--green`, `--amber`, `--orange`, `--red` | ratings only: no known risk, limited, moderate, high |
| `--*-wash`, `--*-ink` | the highlight behind an ingredient, and text on it |

Rating colours never decorate. A rating is never colour alone: it always has a number or a word too.

## Type

Recursive, one family, already in the brand. Three uses:

- **Display:** Casual axis on, weight 850. The `h1` and the logo only.
- **Reading and headings:** Linear, 400 to 760. Everything else.
- **Figures:** Linear 800 with `tabular-nums`. Scores and counts.

Scale (px, size/line): 13/18, 15/22, 16/25 body, 19/28, 24/28, 34/37, 48/50, 72/72, and the score
numeral at 120. Phones step down to 34 and 44 for the two largest headings. Lines stay under 70 characters.

## Space and shape

- 4-based spacing: 4, 8, 12, 16, 24, 32, 48, 64, 96. Sections 96 apart on desktop, 64 on phones.
- Content 1200 wide; reading text 640.
- Radius 8 (chips, inputs), 18 (panels), pill (buttons). Highlights 4.
- Rules: 8px ink bar opens a panel, 3px splits parts, 1px between rows.
- One shadow, `--shadow-md`, on the analyzer panel only. Rows and sections are flat.

## Components

- **Buttons:** primary (cobalt, one per view), outline, text. 48px tall. Violet focus ring, 3px. Disabled at 50%.
- **Label box:** a real textarea. After grading, the marked-up label opens the result beside or below it.
- **Highlight:** ingredient in wash and ink of its tier. It is a button and opens its reason and source.
- **Score:** the numeral, the word (Excellent, Good, Poor, Bad), then the three parts as bars with figures.
- **Row:** name, reason, number at the right. Used by results, search and the database.
- **Navigation:** header on desktop, five-item tab bar on phones. No sixth: "Ingredients" only just fits on a 320 px screen.

## Icons, images, motion

- Line icons, 24px grid, 1.9 stroke, from the existing set. No emoji, no stock photos.
- Highlights sweep in label order over about 600 ms, once, after grading. Nothing else animates on
  its own, and with reduced motion they simply appear.
