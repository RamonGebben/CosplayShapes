# Site copy

Everything a visitor or a search engine reads on the pages, apart from the
generator's own labels and hints. Edit these files freely: the site rebuilds
from them, and a test checks the format before anything ships.

- `home.md`: the homepage, below the shapes.
- `embed.md`: the guide to embedding a pattern on another site
  (cosplayshapes.com/embed-a-pattern). It has a live embed above the copy.
  Keep it true to the Embed dialog and to `docs/embed.md`.
- `shapes/<shape>.md`: one per shape page, named after its address
  (`shapes/truncated-cone.md` is cosplayshapes.com/truncated-cone).
- `patterns/<build>.md`: one per thing makers build, such as a bracer. The
  page opens the generator set up for it
  (`patterns/bracer.md` is cosplayshapes.com/patterns/bracer). Adding a file
  adds the page.
- `materials/<material>.md`: one per material, explaining how it changes a
  pattern (`materials/eva-foam.md` is cosplayshapes.com/materials/eva-foam).

## The format

Each file starts with a block of fields between `---` lines, then the copy in
Markdown.

```markdown
---
title: Truncated cone pattern template for bracers, gauntlets and greaves
description: One or two sentences for the search result snippet.
heading: The big heading above the copy on the page
keywords:
  - bracer pattern
  - truncated cone template
related: [cone, tapered-prism] # shape pages only
---

The opening paragraphs. They go straight under the heading.

## A section

Paragraphs, **bold**, [links](/cone), lists and numbered steps all work.

## Questions

### A question people ask, written the way they'd ask it?

The answer, in a paragraph or two.
```

### The fields

- **title**: the blue link in search results. The site adds
  " · CosplayShapes" after it, so keep it under 70 characters.
  Wrap it in "double quotes" when it contains a colon.
- **description**: the grey text under the link. Aim for 120 to 160
  characters; search engines cut off anything longer.
- **heading**: the large heading over the copy on the page. On the homepage
  it is the page's main heading, at the top under the logo.
- **guideHeading** (homepage only): the heading over the copy below the
  shapes.
- **keywords**: what people type into a search box. They aren't shown on the
  page but feed the page's metadata; the words that matter most should also
  appear naturally in the copy.
- **related**: other shapes to link to at the end, by their address (`cone`,
  `curved-horn`, `paraboloid-dish`).

Pages in `patterns/` also have:

- **name**: what the build is called on the generator's title card, e.g.
  `Bracer`.
- **shape**: the shape it's made from, by its address, e.g. `truncated-cone`.
- **preset**: the measurements and settings the generator opens with, in the
  same names a shared link uses (open the shape, change it, copy the link to
  see them). Sizes are in the `unit` given, usually `cm`:

  ```yaml
  preset:
    unit: cm
    top: 19
    bottom: 28
    height: 22
    material: eva
  ```

Pages in `materials/` also have **material**: `eva`, `fabric`,
`thermoplastic`, `paper` or `cardboard`.

### The sections

- Every `##` heading starts a section. On the page it shows as a section title.
- The `## Questions` section is special: each `###` heading in it is a
  question and the text below it is its answer. Search engines and AI
  assistants read these as a question-and-answer list, so phrase questions the
  way a maker would type them.

## House style

- **Speak maker, not maths.** Foam thickness, seams, gores and bevels, not
  "frustum" or "lateral surface", except where people really search for the
  word (a short mention is enough).
- **British spelling**, as on the rest of the site: armour, centimetres,
  colour.
- **Short sentences.** If a sentence runs past two lines, split it.
- **Spell out sizes.** Write "a 5x5 cm square" or "faces 3 cm wide", not just
  "a 5 cm square": not everyone reads equal sides into "square".
- **Name materials as the app does:** EVA foam, fabric, Worbla, paper or
  cardstock, cardboard. Avoid "card" on its own; it could mean either.
- **Say "circular", not "round"** for shapes and measurements that go around.
- **No invented proof.** No testimonials, user numbers or "the most popular"
  until there is evidence for them.
- **Every claim must be true of the tool.** If it says the PDF has a scale
  square, it has to have one. When the tool changes, check the copy here.
