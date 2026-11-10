# Aplicação Certa UI — conventions

Dark, gold-accented design system for an investment-advisory brand. No provider or wrapper is required — every component is self-styled by imported CSS classes, so `<Button variant="primary">` etc. works standalone anywhere on the page.

## Setup

Import the stylesheet once, globally:

```js
import 'aplicacao-certa-ui/styles.css';
```

Without it every component renders unstyled (browser-default box model, system font). There is no ThemeProvider and no required root wrapper — components read only CSS custom properties, not React context.

## Styling idiom: fixed component classes + design-token custom properties

This is NOT a utility-class system (no Tailwind-style atomic classes) and NOT a prop-driven style system (no `color="gold"` props). Each component ships pre-styled via its own internal class (`.ac-button`, `.ac-card`, `.ac-badge`, …) — don't add your own classes to change a component's look; use its documented `variant`/`size` prop instead (see each `<Name>.prompt.md`).

When you write NEW layout markup around these components (a page wrapper, a grid, custom spacing), style it with the same design tokens the components use — real custom properties, always `var(--ac-*)`, never a hand-picked hex:

| Token | Value | Use |
|---|---|---|
| `--ac-background` | `#121212` | page background |
| `--ac-card` | `#1a1a1a` | elevated surface |
| `--ac-border` | `#2a2a2a` | hairlines/dividers |
| `--ac-foreground` | `#ededed` | primary text |
| `--ac-muted-foreground` | `#8a8a8a` | secondary text |
| `--ac-primary` | `#c29b62` | gold accent — links, focus, icons |
| `--ac-gradient-gold` / `--ac-gradient-gold-deep` | gold → light-gold gradients | CTA buttons, gradient headline text |
| `--ac-radius-lg` / `--ac-radius-2xl` / `--ac-radius-3xl` | `12px` / `16px` / `24px` | buttons/inputs, icon tiles, cards |
| `--ac-shadow-card` | `0 18px 45px rgba(0,0,0,.8)` | deep shadow under glow cards |
| `--ac-font-sans` (`Inter`) / `--ac-font-mono` (`Geist Mono`) | — | all UI text / numeric or tabular data |

Both fonts ship bundled — no external font link needed.

## Components

`Button` (`variant`: primary/outline/ghost/icon, `size`: sm/md/lg), `Card` + `CardTitle` + `CardBody`, `Badge` (`variant`: gold/success/error/outline), `Input` (always pass `label`), `IconTile` (wraps an icon/glyph), `Heading` (`level` 1–4, `gradient` for the gold headline treatment), `Text` (`size`, `muted`, `eyebrow` for uppercase kickers), `Divider`. Full prop tables are in each component's own `.prompt.md`; read `styles.css` for the exact class rules before hand-styling anything.

## Example composition

```tsx
import { Card, CardTitle, CardBody, IconTile, Badge, Button, Heading, Text } from 'aplicacao-certa-ui';
import 'aplicacao-certa-ui/styles.css';

function FeatureCard() {
  return (
    <Card variant="glow">
      <IconTile icon="%" />
      <Badge variant="gold">Premium</Badge>
      <CardTitle>Rentabilidade</CardTitle>
      <CardBody>Acompanhamento mensal da carteira, com relatórios claros.</CardBody>
      <Button variant="primary">Fale com um especialista</Button>
    </Card>
  );
}
```

# AplicacaoCertaUI (aplicacao-certa-ui@0.1.0)

This design system is the published aplicacao-certa-ui React library, bundled as a single
browser global. All 10 components are the real upstream code.

## Where things are

- `_ds_bundle.js` — the whole-DS bundle at the project root; loads every component to `window.AplicacaoCertaUI`. First line is a `/* @ds-bundle: … */` metadata header.
- `styles.css` — the single stylesheet entry: it `@import`s the tokens, fonts, and component styles (`_ds_bundle.css`). Link this one file.
- `components/<group>/<Name>/<Name>.prompt.md` (example JSX + variants), `<Name>.d.ts` (types), `<Name>.html` (variant grid).
- `tokens/*.css` — CSS custom properties, names verbatim from upstream.
- `fonts/` — `@font-face` files + `fonts.css` (when the package ships fonts).

For a specific component, `read_file("components/<group>/<Name>/<Name>.prompt.md")`.

## Loading

Add these two lines to your page once (React must be on the page first):

```html
<link rel="stylesheet" href="styles.css">
<script src="_ds_bundle.js"></script>
```

Components are then available at `window.AplicacaoCertaUI.*`. Mount into a dedicated child node (e.g. `<div id="ds-root">`), not the host page's own React root, so the two trees don't collide:

```jsx
const { Badge } = window.AplicacaoCertaUI;
ReactDOM.createRoot(document.getElementById('ds-root')).render(<Badge />);
```

## Tokens

27 CSS custom properties from aplicacao-certa-ui. Names are
preserved verbatim from upstream. They are declared inside `_ds_bundle.css` (this DS ships one compiled stylesheet rather than separate token files).

- **typography** (2): `--ac-font-sans`, `--ac-font-mono`
- **radius** (4): `--ac-radius-lg`, `--ac-radius-2xl`, `--ac-radius-3xl`, …
- **shadow** (1): `--ac-shadow-card`
- **other** (20): `--ac-preto-carbono`, `--ac-footer`, `--ac-cinza-escuro`, …

## Components

### general
- `Badge` — Small pill used for status, plans, and category tags.
- `Button` — Primary call-to-action button for the Aplicao Certa design system.
- `Card` — Elevated surface used for feature blocks, testimonials, and grouped content.
- `CardBody` — Card supporting text  use inside Card, after CardTitle.
- `CardTitle` — Card heading  use inside Card.
- `Divider` — Hairline horizontal rule used between sections and inside long lists.
- `Heading` — Section and hero headings. Bold weight with tight tracking gradient highlights key words.
- `IconTile` — Rounded gold-on-dark tile that precedes a feature card's title.
- `Input` — Minimalist underline text field  no fill, just a bottom border that turns gold on focus.
- `Text` — Body copy, muted secondary text, and eyebrow labels.
