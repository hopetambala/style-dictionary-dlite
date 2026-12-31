[![Release & Publish](https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/publish.yml/badge.svg)](https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/publish.yml)
# dLite Tokens and CSS classes — Multi-Brand, Multi-Theme Design Foundation

[Head to this page to checkout what's available!](https://hopetambala.github.io/style-dictionary-dlite/)

Design tokens built with [Style Dictionary v5](https://styledictionary.com/) following the [W3C Design Tokens Format Module 2025.10](https://www.designtokens.org/tr/2025.10/format/) spec, including the [DTCG 2025.10 Color Module](https://www.designtokens.org/tr/2025.10/color/) (sRGB object format).

Use the [dLite CLI](#dlite-cli) to scaffold a brand or component, build tokens and check generated files in CI.

## Architecture

```
tokens/
├── globals/
│   ├── primitives.tokens.json   ← Raw values grouped by DTCG type
│   ├── semantic.tokens.json     ← Semantic decisions referencing primitives
│   └── global.tokens.json       ← Composes semantic via $extends
└── brands/
    ├── puente.tokens.json       ← Brand: $extends global, themes + modes
    └── survivor.tokens.json     ← Brand: $extends global, themes + modes
```

### Token Tiers

**Primitives** — Context-free raw values organized by DTCG specification type:

| Group | `$type` | Examples |
|-------|---------|----------|
| `primitive.color` | `color` | white, black, neutral.100–900, blue, green, red, etc. |
| `primitive.dimension` | `dimension` | font-size, letter-spacing, radius |
| `primitive.fontWeight` | `fontWeight` | regular (400), medium, semibold, bold |
| `primitive.number` | `number` | opacity, line-height |
| `primitive.shadow` | `shadow` | 100, 200, 300, 400 |

Colors use the DTCG 2025.10 sRGB object format:

```json
{
  "$value": {
    "colorSpace": "srgb",
    "components": [0.1176, 0.3843, 0.9098],
    "hex": "#1e62e8"
  }
}
```

**Semantic** — Purpose-driven tokens that reference primitives. Dark mode values are co-located on each token via `$extensions.mode`:

```json
{
  "primary": {
    "$value": "{primitive.color.blue.500}",
    "$extensions": { "mode": { "dark": "{primitive.color.blue.400}" } }
  }
}
```

The `$value` is the default (light). `$extensions.mode.dark` only appears when the dark value differs.

**Global** — Composes primitives + semantic via `$extends`, serving as the inheritance root for all brands.

### Brands, Themes, and Modes

| Concept | Description | Example |
|---------|-------------|---------|
| **Brand** | A company or product | puente, survivor |
| **Theme** | A visual variation | default, winter-holiday |
| **Mode** | Light/dark appearance | light, dark |

- **Globals** have modes (light/dark) but no themes
- **Brands** have themes, and each theme has modes

```json
{
  "survivor": {
    "$extends": "{global}",
    "themes": {
      "default": {
        "modes": {
          "light": {},
          "dark": {}
        }
      },
      "winter-holiday": {
        "modes": {
          "light": {
            "color": {
              "$type": "color",
              "primary": {
                "$value": "{primitive.color.green.600}",
                "$extensions": { "mode": { "dark": "{primitive.color.green.400}" } }
              },
              "secondary": {
                "$value": "{primitive.color.yellow.600}",
                "$extensions": { "mode": { "dark": "{primitive.color.yellow.400}" } }
              }
            }
          },
          "dark": {}
        }
      }
    }
  }
}
```

### How it works

At build time, `build.ts`:

1. Loads all `.tokens.json` files into a single document
2. Resolves chained `$extends` references (deep merge per W3C spec §6.4)
3. For each brand, discovers all theme × mode combinations
4. Applies inline `$extensions.mode` overrides for the current mode (both on global tokens and brand theme overrides)
5. Merges brand theme overrides on top of the resolved globals
6. Feeds the resolved token set to Style Dictionary for platform output (CSS, React Native)

### Output

```
dist/web/
├── custom-media.css               ← breakpoints as @custom-media (all brands)
├── breakpoints.json               ← breakpoints as px numbers, for JS
├── manifest.json                  ← catalog of bundled brands and themes
├── puente/
│   └── default/
│       ├── variables.css          ← light mode CSS custom properties
│       ├── variables.dark.css     ← dark mode
│       ├── reset.css              ← global CSS reset
│       ├── utilities.css          ← pure CSS utilities (layout, text)
│       ├── primitives.css         ← primitive token classes (colors, weights)
│       ├── semantics.css          ← semantic token classes (spacing, typography)
│       └── components.css         ← compound component classes (buttons, inputs)
└── survivor/
    ├── default/
    │   ├── variables.css
    │   ├── variables.dark.css
    │   ├── reset.css
    │   ├── utilities.css
    │   ├── primitives.css
    │   ├── semantics.css
    │   └── components.css
    ├── jungle/
    │   ├── variables.css
    │   ├── variables.dark.css
    │   ├── reset.css
    │   ├── utilities.css
    │   ├── primitives.css
    │   ├── semantics.css
    │   └── components.css
    └── winter-holiday/
        ├── variables.css
        ├── variables.dark.css
        ├── reset.css
        ├── utilities.css
        ├── primitives.css
        ├── semantics.css
        └── components.css
```

### Naming Convention

**CSS variables** use a fixed `tk-dlite` prefix with the token tier:

```css
--tk-dlite-primitive-color-blue-500: #3d80fc;
--tk-dlite-semantic-color-primary: #3d80fc;
--tk-dlite-semantic-typography-size-400: 1rem;
```

**CSS classes** use prefixes based on their source:

| File | Prefix | Example |
|------|--------|---------|
| utilities.css | `cl-dlite-` | `.cl-dlite-flex` |
| primitives.css | `cl-dlite-prim-` | `.cl-dlite-prim-bg-blue-500` |
| semantics.css | `cl-dlite-sem-` | `.cl-dlite-sem-p-400` |
| components.css | `cl-dlite-` | `.cl-dlite-btn-primary` |

## Usage

### Discovering bundled brands and themes

Import the public catalog from `style-dictionary-dlite-tokens/web/manifest.json` to build a theme picker or enumerate stylesheets at build time.

```js
import catalog from 'style-dictionary-dlite-tokens/web/manifest.json' with { type: 'json' };

const themes = catalog.brands.map(({ path, label }) => ({
  label,
  stylesheet: `style-dictionary-dlite-tokens/web/${path}/variables.css`,
}));
```

The `brands` array contains one entry per bundled brand/theme pair. Light and dark modes share an entry.

- `name` and `path` both identify the theme as `<brand>/<theme>`, such as `survivor/jungle` or `puente/default`. Use `path` relative to `web/` to locate its stylesheets.
- `label` is the display name, such as `Survivor Jungle` or `Puente`.

Brands built separately with `buildBrand` or the CLI do not change the catalog.

### Loading fonts

The design system uses three Google Fonts that consumers must load. Add to your HTML `<head>`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Source+Serif+4:wght@400;500;600;700&family=Source+Code+Pro:wght@400;500&display=swap"
  rel="stylesheet"
/>
```

Or with a framework like Next.js (using `next/font/google`):

```tsx
// app/layout.tsx
import { Plus_Jakarta_Sans, Source_Serif_4, Source_Code_Pro } from 'next/font/google';

const heading = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-heading' });
const body = Source_Serif_4({ subsets: ['latin'], variable: '--font-body' });
const mono = Source_Code_Pro({ subsets: ['latin'], variable: '--font-mono' });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className={`${heading.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
```

| Token | Font | Role |
|-------|------|------|
| `font-heading` | Plus Jakarta Sans | Headings, labels, UI chrome |
| `font-body` | Source Serif 4 | Body text, paragraphs |
| `font-mono` | Source Code Pro | Code, data tables |

Brands that package their own fonts set `font-heading` and `font-body` to them; `reset.css` imports the faces from `./fonts/fonts.css`. Altadena Bagel Co. also adds `font-script` (Oleo Script Swash Caps, for the wordmark and names only) and `font-hand` (Permanent Marker, for handwriting on tickets). Its font licenses ship next to the files in `web/altadena-bagel-co/fonts/`.

### Motion

Animation values (durations, spring presets, easing, scale, opacity) ship under the
`semantic.motion.*` tokens — as `--tk-dlite-semantic-motion-*` CSS vars on web and
`tkDliteSemanticMotion*` keys in the React Native output. Platform-specific usage guides:

- [Motion usage — Web (pure CSS)](docs/MOTION_USAGE_WEB.md)
- [Motion usage — React Native (Reanimated)](docs/MOTION_USAGE_REACT_NATIVE.md)

### Accessibility and layout tokens

Every brand ships these semantic tokens (web names shown; React Native uses the camelCase `tkDliteSemantic*` keys):

| Token | Use | Puente light / dark |
|-------|-----|---------------------|
| `--tk-dlite-semantic-color-text-link` | Inline link text. Follows `action-primary`. | #1b5fdb / #70a1fc |
| `--tk-dlite-semantic-color-border-control` | Boundary of inputs, checkboxes and radios (3:1, WCAG 1.4.11). Decorative dividers keep `color-border`. | #6e6e6e / #6e6e6e |
| `--tk-dlite-semantic-color-focus-ring` | Focus indicator colour (3:1 against the surface). | #1b5fdb / #a3c3fd |
| `--tk-dlite-semantic-focus-ring-width` / `-offset` | Focus outline width and offset. | 2px / 2px |
| `--tk-dlite-semantic-color-action-primary-hover` | Primary button hover fill. | #0a46b6 / #a3c3fd |
| `--tk-dlite-semantic-sizing-target-min` | Minimum pointer target (WCAG 2.5.8). | 24px |
| `--tk-dlite-semantic-sizing-target-comfortable` | Comfortable touch target. | 44px |

```css
:focus-visible {
  outline: var(--tk-dlite-semantic-focus-ring-width) solid var(--tk-dlite-semantic-color-focus-ring);
  outline-offset: var(--tk-dlite-semantic-focus-ring-offset);
}
```

Breakpoints (`semantic.breakpoint`: sm 640, md 768, lg 1024, xl 1280) can't be used inside `@media` as custom properties, so the build also writes two brand-independent files:

- `web/custom-media.css`: `@custom-media --tk-dlite-bp-{sm,md,lg,xl}-up` (`min-width`) and `-down` (`max-width: <bp - 0.02px>`, so `-up` and `-down` never overlap). Needs [postcss-custom-media](https://github.com/csstools/postcss-plugins/tree/main/plugins/postcss-custom-media) or native support.
- `web/breakpoints.json`: `{ "sm": 640, "md": 768, "lg": 1024, "xl": 1280 }` for JS, such as an MUI theme.

**Contrast gate.** `__tests__/contrast.test.ts` fails the build if any Puente or Altadena Bagel Co. text pair drops below 4.5:1, or a control border, focus ring or button fill below 3:1, in light or dark. It prints the same report for the other brands without failing. `preview/contrast.html` shows every brand × mode with rendered swatches and live ratios. See [docs/a11y-tokens.md](docs/a11y-tokens.md) for the values and why they changed in 0.4.0.

### Building your own brand from the package

An app with its own brand can build it against dLite's globals straight from npm, without cloning this repo. `style-dictionary` is a peer dependency, so your app's copy is used:

```sh
npm install --save-dev style-dictionary-dlite-tokens style-dictionary
npx dlite-tokens build --brand ./brand/acme.tokens.json --out ./brand/generated
```

Or from code:

```js
import { buildBrand } from 'style-dictionary-dlite-tokens';

await buildBrand({ brandFile: './brand/acme.tokens.json', outDir: './brand/generated' });
// → { brands: ['acme'], outDir: '/abs/path/brand/generated' }
```

The brand file has the same shape as the files in `tokens/brands/`: a top-level key that names the brand, `"$extends": "{global}"` (or a bundled brand such as `{puente}`), and `themes.<theme>.modes` with `light` and `dark`. The name can't be a tier (`global`, `primitive`, `semantic`) or a bundled brand name. Relative paths resolve against the current directory. Output is the same as for an in-repo brand:

```
<out>/web/<brand>/<theme>/variables.css        # light
<out>/web/<brand>/<theme>/variables.dark.css   # dark
<out>/web/<brand>/<theme>/{reset,utilities,primitives,semantics,components}.css
<out>/web/custom-media.css                     # breakpoints, all brands
<out>/web/breakpoints.json
<out>/rn/<brand>/<theme>/{light,dark,index}.js (+ .d.ts)
```

`buildBrand` creates `outDir` and overwrites the files it writes. It deletes nothing else. Outside brands get no packaged fonts, so load your own.

### dLite CLI

The `dlite-tokens` executable ships with `style-dictionary-dlite-tokens`. Use Node 22 or newer. In an app, install the package and its Style Dictionary peer as shown above. In this repo, run `npm ci` and `npm run build` first.

```sh
npx dlite-tokens --help
npx dlite-tokens scaffold brand acme --out brand
npx dlite-tokens build --brand brand/acme.tokens.json --out brand/generated
npx dlite-tokens scaffold component order-card --out src/components
```

- `scaffold brand` creates `brand/acme.tokens.json` with a default theme and light and dark modes. It inherits `{global}` with empty light and dark overrides. Add your own tokens under `themes.default.modes`.
- `scaffold component` creates `order-card/order-card.html` and `order-card/order-card.css` under the output directory. Load the CSS alongside your brand’s `variables.css` and use the plain HTML fragment in any app.
- Both scaffolds accept lowercase names like `acme` or `order-card` and refuse to overwrite existing work. Brand names must be distinct from bundled brands and token tiers. Brand, theme and mode names in a token file must each be a single path segment.

For an app that commits generated files, run `check` after `npm ci` and before any step that regenerates those files.

**Contrast on a new brand.** An untouched `{global}` scaffold passes all 55 dLite AA pairs in each mode. Run `lint` again after customizing colors or surfaces.

When rebuilding an outside brand that inherits these global defaults, light `feedback-warning-fg` changes from `#976500` to `#623e00` and dark `feedback-danger` from `#e9541e` to `#ec9471`. Explicit overrides still take precedence. Bundled brands retain their published colors. See the [contrast measurements and inheritance rules](docs/a11y-tokens.md#global-feedback-colors).

```sh
npx dlite-tokens check --brand brand/acme.tokens.json --out brand/generated
npx dlite-tokens lint --css brand/generated/web/acme/default/variables.css
npx dlite-tokens lint --css brand/generated/web/acme/default/variables.dark.css
```

`check` builds in a temporary directory and compares each expected web and React Native file byte for byte. It reports missing or changed files, ignores extra files and leaves your output directory untouched. `lint` checks one generated stylesheet against the contrast report’s AA pairs. It fails on missing hex colors and low contrast. Exit codes are `0` for success, `1` for failed checks or file and build errors, and `2` for invalid arguments.

The CLI ships two offline templates. `scaffold brand` uses `global` and `scaffold component` uses `html`. Run either command with `--list-templates` to inspect its template.

#### Project defaults

Place `dlite.config.json` in the directory where you run the CLI, or pass `--config path/to/config.json`. Each optional section takes the same options as the matching command. Keep names for new components and brands on the command line.

```json
{
  "build": { "brand": "brand/acme.tokens.json", "out": "brand/generated" },
  "lint": { "css": "brand/generated/web/acme/default/variables.css" },
  "scaffold brand": { "out": "brand" },
  "scaffold component": { "out": "src/components" }
}
```

With that file, `npx dlite-tokens build` compiles Acme, `npx dlite-tokens check` verifies it and `npx dlite-tokens scaffold component order-card` creates HTML and CSS under `src/components/order-card/`.

`check` inherits `build` settings and accepts its own `"check"` section for overrides. Explicit flags win. Paths in JSON resolve from the config directory. Paths on the command line resolve from the working directory. Invalid JSON, unknown commands or options, empty values and unsupported templates fail before any writes. Use `npx dlite-tokens build --help` for command-specific usage.

### Workspaces

| Workspace | Responsibility |
| --- | --- |
| `@dlite/design-system` in `build/` | Token compiler, transforms, formats, public `buildBrand()` API and contrast rules |
| `@dlite/cli` in `cli/` | Argument parsing, scaffolding, build comparison and contrast checks |

Both npm workspaces are private. The root owns the lockfile, `tokens/`, `assets/`, preview and the single npm release. `npm run build:lib` compiles the design system first, then the CLI against its declarations. Both emit into `lib/` so the installed command and API use the same compiler.

The private workspace exports a typed command registry. Each entry in `cli/src/registry.ts` defines its inputs, description, handler and terminal formatting. The CLI derives help, options, configuration validation and template choices from those entries. Other workspaces can use the same handlers directly after `npm run build:lib`.

```ts
import { registry } from '@dlite/cli';

const { errors } = await registry.lint.run({ css: 'dist/web/puente/default/variables.css' });
```

Direct calls accept resolved options and return structured data. The terminal adapter reads project defaults and handles printing and exit codes. This keeps the registry usable by a future MCP adapter.

### Build commands

```sh
npm ci
npm run build          # compiles both workspaces to lib/, then generates dist/
npm run dlite -- --help  # run the compiled CLI from the repo root
npm run clean          # removes dist/ and lib/
npm test               # CLI, npm tarball, token snapshots, contrast and release tests
npm run test:types     # type-check tests and registry inputs and results
npm run test:update    # updates snapshots after intentional changes
```

### Releasing

Releases are automatic but selective. On every push to `main`, `scripts/release-plan.mjs` reads the commits since the last tag. It releases only if one of them is `feat`, `fix`, `perf`, `revert` or breaking (`!` or a `BREAKING CHANGE:` footer). Then `commit-and-tag-version` bumps the version, writes the changelog and tags, and the workflow publishes to npm. A `docs`, `ci`, `chore`, `test` or `refactor` merge publishes nothing; its commits ride along in the next release.

- **Version:** while 0.x, `feat` → patch and `feat!` → minor. To pick the version yourself, add a `Release-As: 0.5.0` footer to any commit in the PR (it must be above the current version).
- **Squash merges** commit the PR title, so CI lints PR titles with commitlint. Title a PR `feat: …` or `fix: …` when it should release.
- The workflow installs from the committed `package-lock.json`, so `dist/` is built with the pinned `style-dictionary`. To change that version, update the lockfile in a PR and review the snapshot diff.

### Local development

Preview all tokens (colors, spacing, typography, radii, elevation) across every brand, theme, and mode in the browser:

```sh
npm run build          # build tokens into dist/ (required before first preview)
npm run preview        # start Vite dev server
```

This starts a Vite dev server at `http://localhost:5173` with a toolbar to switch between brands and modes (Light, Dark). The preview reads from `dist/`, so re-run `npm run build` after changing any token files.

To build the static preview site (same page deployed to GitHub Pages):

```sh
npm run build:preview
```

Pull request CI builds both workspaces and the preview once, runs the tests (including a packed consumer) and uses Playwright under the GitHub Pages base path. On `main`, Pages deploys the output of `npm run build:preview` from `preview-dist/`. To run the browser checks locally after building the preview, use the following commands.

```sh
npx playwright install --only-shell chromium  # once per Playwright version
npm run test:browser
```

The browser tests cover every bundled theme in both modes, delayed responses during rapid switching, navigation between the demos, and the contrast report filters.

The live preview is available at **https://hopetambala.github.io/style-dictionary-dlite/**. The contrast report is at `contrast.html` on the same site.

## Adding a new brand

Create `tokens/brands/my-brand.tokens.json`:

```json
{
  "my-brand": {
    "$extends": "{global}",
    "themes": {
      "default": {
        "modes": {
          "light": {
            "color": {
              "$type": "color",
              "primary": {
                "$value": "{primitive.color.purple.600}",
                "$extensions": { "mode": { "dark": "{primitive.color.purple.400}" } }
              }
            }
          },
          "dark": {}
        }
      }
    }
  }
}
```

Run `npm run build` — it auto-discovers new brands and their themes.

## Adding a new theme

Add a new key under `themes` in any brand file:

```json
"themes": {
  "default": { ... },
  "high-contrast": {
    "modes": {
      "light": {
        "color": {
          "$type": "color",
          "foreground": { "$value": "{primitive.color.black}" },
          "background": {
            "$value": "{primitive.color.white}",
            "$extensions": { "mode": { "dark": "{primitive.color.black}" } }
          }
        }
      },
      "dark": {}
    }
  }
}
```

## Custom Transforms

| Transform | Type | Purpose |
|-----------|------|---------|
| `name/brand-tier-kebab` | name | Prefixes tokens with `{brand}-{primitive\|semantic}-` |
| `value/dtcg-color` | value | Converts DTCG sRGB color objects → CSS hex strings |
| `value/shadow-css` | value | Converts shadow token objects → CSS `box-shadow` strings |

## W3C DTCG Spec Compliance

| Feature | Spec section | Status |
|---------|-------------|--------|
| `$value`, `$type` token format | §5.1, §5.2.2 | ✅ |
| `.tokens.json` file extension | §4.2 | ✅ |
| Group-level `$type` inheritance | §6.7.3 | ✅ |
| `$extends` (deep merge, chained) | §6.4 | ✅ |
| DTCG 2025.10 Color Module (sRGB) | Color spec | ✅ |
| `$extensions` for mode metadata | §6.9 | ✅ |
| Curly brace alias syntax | §7.1.1 | ✅ Via Style Dictionary |
