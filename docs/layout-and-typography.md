# Layout and typography atoms

Spacing, flex/grid layout, surfaces and text styling are written with a small
set of atoms, not with one-off styled components. This guide says what each
atom does, when to use which, and when a component may still write its own
CSS.

The rules in short:

1. **Reach for an atom first.** If a styled component would only set
   `display: flex|grid`, `gap`, `padding`, a background/border from the theme,
   or font size/weight/colour, don't write it: use `Stack`, `Row`, `Grid`,
   `Box`, `Section` or a Typography atom with props.
2. **Slim, don't duplicate.** If a part needs one or two extra declarations an
   atom has no prop for, write `styled(Atom)` with only those declarations,
   and pass the layout/type through props.
3. **Write raw CSS only for real behaviour**: interactive states, clip-paths,
   sticky/fixed positioning, container queries, prose that styles children it
   doesn't render, or a one-off visual (the brand mark, the stage title).
4. **Tokens only.** Spacing comes from the theme scale (`Space`), colour from
   surfaces and tones. No hand-set pixel gaps or paddings in new code.
5. **Change a look in one place.** Text roles live in `TEXT_VARIANTS`
   (`src/utils/textStyles`), surfaces in `surfaceDeclarations`
   (`src/utils/layoutStyles`). Adjust the table, not each caller.

## Layout: `src/atoms/{Box,Stack,Row,Grid,Section}`

All five share the `Box` props, so one element can lay out, pad and frame
itself without a wrapper.

| Atom      | Renders   | Use for                                                                        |
| --------- | --------- | ------------------------------------------------------------------------------ |
| `Box`     | `div`     | A plain block with padding, a surface or a rule: a card, a bar, a note.        |
| `Stack`   | `div`     | Things one under the other (`flex-direction: column` by default).              |
| `Row`     | `div`     | Things side by side, centred on one line: toolbars, label + hint, icon + text. |
| `Grid`    | `div`     | Columns: a count, a template, or as many as fit with `$minItemWidth`.          |
| `Section` | `section` | A page or panel content column with the site's gutters; children `$gap="m"`.   |

### Shared `Box` props

| Prop                                   | Values                                                            |
| -------------------------------------- | ----------------------------------------------------------------- |
| `$padding` / `$paddingX` / `$paddingY` | `Responsive<Space>`                                               |
| `$surface`                             | `page`, `paper`, `primary`, `ink`, `highlight`, `error`           |
| `$border`                              | `ink` (the ink rule on cards and bars), `hairline` (grey divider) |
| `$borderSides`                         | `all` (default), `top`, `bottom`, `block`                         |

A surface sets the background, the ink, and the muted ink (`--text-muted`)
that `$tone="muted"` text reads, so captions stay legible on the ultramarine
field without overrides. Set the surface on the container rather than
colouring text inside it.

### Flex and grid props

- `Stack` / `Row`: `$direction`, `$align` (`start|center|end|baseline|stretch`),
  `$justify` (`start|center|end|between`), `$wrap`, `$gap`, `$rowGap`,
  `$columnGap`. `Row` defaults to `$direction="row"` and `$align="center"`.
- `Grid`: `$columns` (a number of equal columns, or a full
  `grid-template-columns` string), `$minItemWidth` (auto-fill, wins over
  `$columns`), `$align` and the gap props. With no columns it is one column
  with even gaps, which is how forms stack fields.
- `Section`: `$inset="page"` (default) or `"panel"`, plus every `Stack` prop.

Flex and grid atoms drop list bullets when rendered `as="ul"`/`"ol"`, and
`hidden` still hides them.

### Responsive values

Any `Responsive<T>` prop takes one value, or an object that is **mobile
first**: `base` is the phone, and each breakpoint key applies when the screen
is _wider than_ that breakpoint (`@media not all and (max-width: …)`), which picks up exactly
where `theme.mq.lessThan` stops.

```tsx
<Stack
  as="section"
  $direction={{ base: 'row', tabletLandscape: 'column' }}
  $gap="xxs"
>
```

This is a row on phones and tablets and a column above tablet landscape.
Breakpoints, narrowest first: `mobile`, `tablet`, `tabletLandscape`,
`desktop`.

## Typography: `src/atoms/Typography`

One export per text role, each a row of `TEXT_VARIANTS`:

| Atom       | Element | Role                                                             |
| ---------- | ------- | ---------------------------------------------------------------- |
| `Display`  | `h1`    | The title card: shape names, page titles. `$size="l"` for panes. |
| `Heading`  | `h2`    | Section titles in the display voice: settings, guide, dialogs.   |
| `Lead`     | `p`     | An opening line, a step up from the copy it introduces.          |
| `Body`     | `p`     | Running copy.                                                    |
| `Small`    | `p`     | Form copy, readouts, side notes.                                 |
| `Caption`  | `p`     | Hints, statuses, metadata; muted by default.                     |
| `Label`    | `label` | A field's name, bold at the size of the text around it.          |
| `Overline` | `p`     | A small tracked-out caps tag, like a tier name in the rail.      |

Props: `$tone` (`inherit|muted|accent|error`), `$size` (`Responsive<SystemSize>`),
`$weight`, `$align` (`start|center|end`), `$measure` (max line length in
`ch`), `$numeric` (tabular figures; use it wherever only values change, per
DESIGN.md's Tabular Figures Rule).

**Pick the role, then fix the element with `as`.** The look follows the
role, the element follows the document outline:

```tsx
<Heading as="h3">Seam allowance</Heading>
<Caption as="span" $align="end">{aside}</Caption>
```

Don't pick `Heading` because you need an `h2`, or `Small` because something
should look smaller than `Body`; pick the role that describes the text.

## Examples

Instead of a leaf component:

```tsx
// ❌ components/Hint/index.tsx
export const Hint = styled.span`
  font-size: ${({ theme }) => theme.fontSize('xs')};
  color: ${({ theme }) => theme.color('quaternary', 'emphasis')};
`;

// ✅ at the call site
<Caption as="span">{hint}</Caption>;
```

Slimming a part that has one job of its own:

```tsx
// ✅ only the rule under the header is its own; layout comes from Row
export const Header = styled(Row)`
  & + * {
    border-top: ${({ theme }) => theme.borderWidth('base')} solid
      ${({ theme }) => theme.color('quaternary')};
  }
`;

<Header $align="baseline" $justify="between" $gap="base">
  …
</Header>;
```

## Adding to the system

- **A new prop or surface** belongs in `src/utils/layoutStyles` with a unit
  test in `index.test.ts`, and a story on the atom that shows it.
- **A new text role** is a new row in `TEXT_VARIANTS`, a new export in
  `src/atoms/Typography`, a story, and a line in DESIGN.md's Typography
  hierarchy. Prefer `$size`/`$tone` on an existing role before adding one.
- Keep the atoms dumb: no state, no behaviour, no knowledge of where they're
  used. Anything app-specific stays in the component that uses them.

## Reviewing a change

Flag in review:

- a new `styled.div`/`styled.span`/`styled.p` whose body is only flex, grid,
  gap, padding, theme colour or font declarations;
- a new `components/<Thing>` folder that wraps a single atom with no CSS of
  its own;
- pixel values for spacing, or `theme.mq.lessThan` used to change a value an
  atom prop could take responsively;
- text coloured by hand inside a surface instead of `$tone`.
