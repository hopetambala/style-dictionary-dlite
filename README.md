<a id="readme-top"></a>

<div align="center">
  <h1>dLite</h1>
  <p>Design tokens, CSS classes and typed React Native values for multi-brand apps.</p>
  <p>
    <a href="https://www.npmjs.com/package/style-dictionary-dlite-tokens"><img src="https://img.shields.io/npm/v/style-dictionary-dlite-tokens" alt="Latest npm version"></a>
    <a href="https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/publish.yml"><img src="https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/publish.yml/badge.svg" alt="Release and publish status"></a>
    <a href="https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/pages.yml"><img src="https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/pages.yml/badge.svg" alt="Preview deployment status"></a>
  </p>
  <p>
    <strong><a href="https://hopetambala.github.io/style-dictionary-dlite/">Explore dLite</a></strong>
    · <a href="https://hopetambala.github.io/style-dictionary-dlite/design-system.html">Design System docs</a>
    · <a href="https://hopetambala.github.io/style-dictionary-dlite/catalog.html">Token catalog</a>
    · <a href="https://hopetambala.github.io/style-dictionary-dlite/contrast.html">Compare contrast</a>
    · <a href="https://hopetambala.github.io/style-dictionary-dlite/cli.html">CLI docs</a>
    · <a href="https://github.com/hopetambala/style-dictionary-dlite/issues/new?labels=bug">Report a bug</a>
    · <a href="https://github.com/hopetambala/style-dictionary-dlite/issues/new?labels=enhancement">Request a feature</a>
  </p>
</div>

<details>
  <summary>Table of Contents</summary>
  <ol>
    <li><a href="#about-the-project">About the project</a></li>
    <li><a href="#getting-started">Getting started</a></li>
    <li>
      <a href="#usage">Usage</a>
      <ul>
        <li><a href="#web">Web</a> and <a href="#react-native">React Native</a></li>
        <li><a href="#discovering-bundled-brands-and-themes">Brands and themes</a></li>
        <li><a href="#dlite-cli">dLite CLI</a> and <a href="#project-defaults">project defaults</a></li>
        <li><a href="#building-your-own-brand-from-the-package">Build a brand with JavaScript</a></li>
        <li><a href="#accessibility-and-layout-tokens">Accessibility and layout</a></li>
      </ul>
    </li>
    <li><a href="#architecture">Architecture</a></li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#contributing">Contributing</a> and <a href="#releasing">releasing</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#contact">Contact</a></li>
    <li><a href="#acknowledgments">Acknowledgments</a></li>
  </ol>
</details>

## About the Project

dLite lets you switch a product’s visual identity without renaming tokens in your components. For example, a heading can use `--tk-dlite-semantic-color-text-primary` across every brand, theme and mode. The active stylesheet supplies its value.

The package includes five brands and seven themes, each with light and dark modes. You can use the compiled files directly or [build your own brand](#dlite-cli) from the shared defaults.

### Built With

[Style Dictionary 5](https://styledictionary.com/) compiles the tokens. [TypeScript](https://www.typescriptlang.org/) powers the compiler and CLI. [Vite](https://vite.dev/) builds the interactive catalog and contrast report.

## Getting Started

### Prerequisites

Use Node.js 22 or newer and npm. For local development with Vite, use Node.js 22.12 or newer.

### Installation

Install the package and its Style Dictionary peer in your app.

```sh
npm install style-dictionary-dlite-tokens "style-dictionary@^5.3.3"
```

If you’re working on dLite itself, start with [local development](#local-development).

## Usage

### Web

In an app that bundles CSS imports, load a theme’s variables and the layers you need. This example uses Puente’s light theme.

```js
import 'style-dictionary-dlite-tokens/web/puente/default/variables.css';
import 'style-dictionary-dlite-tokens/web/puente/default/reset.css';
import 'style-dictionary-dlite-tokens/web/puente/default/components.css';
```

```html
<button type="button" class="cl-dlite-btn cl-dlite-btn-primary">Save</button>
```

For dark mode, replace `variables.css` with `variables.dark.css`. Both set properties on `:root`, so load one at a time. To switch brands, change `puente/default` in all three imports.

#### Naming convention

| File | What it provides | Example |
| --- | --- | --- |
| `variables.css` or `variables.dark.css` | Primitive and semantic properties | `--tk-dlite-semantic-color-text-primary` |
| `reset.css` | Global defaults and bundled font faces | Body typography |
| `utilities.css` | Layout helpers | `.cl-dlite-flex` |
| `primitives.css` | Classes for individual values | `.cl-dlite-prim-font-bold` |
| `semantics.css` | Classes for semantic decisions | `.cl-dlite-sem-p-400` |
| `components.css` | Component styles | `.cl-dlite-btn-primary` |

#### Loading fonts

Bundled themes import `./fonts/fonts.css` through `reset.css`. To skip the global reset, import the theme’s `fonts/fonts.css` directly. Check which faces it includes. Puente ships Plus Jakarta Sans for headings. Load Source Serif 4 for body text and Source Code Pro for monospace text if you want those faces. Supply your own fonts for custom brands.

### React Native

```js
import { tokens } from 'style-dictionary-dlite-tokens/rn/puente/default';

const textColor = tokens.light.tkDliteSemanticColorTextPrimary;
```

Each theme exports `tokens`, `light` and `dark` with TypeScript declarations. To import just one mode, use a path such as `style-dictionary-dlite-tokens/rn/puente/default/dark` with the named export `dark`.

### Discovering bundled brands and themes

Use the manifest to populate a theme picker. Each entry has a display `label` and a `path` relative to `web/`. The `name` matches the path. Both modes share one entry.

```js
import catalog from 'style-dictionary-dlite-tokens/web/manifest.json' with { type: 'json' };

const themes = catalog.brands.map(({ path, label }) => ({
  label,
  stylesheet: `style-dictionary-dlite-tokens/web/${path}/variables.css`,
}));
```

The default themes are `altadena-bagel-co/default`, `kooky/default`, `puente/default`, `sneaks/default` and `survivor/default`. Survivor also includes `survivor/jungle` and `survivor/winter-holiday`.

### dLite CLI

Run `npx dlite-tokens --help` to see the commands in your installed version. Version 0.5.3 supports `build`. If your version lacks scaffolding, `check` or `lint`, follow [local development](#local-development) and replace `npx dlite-tokens` with `npm run dlite --` in the checkout.

```sh
npx dlite-tokens scaffold brand acme --out brand
npx dlite-tokens build --brand brand/acme.tokens.json --out brand/generated
npx dlite-tokens scaffold component order-card --out src/components
```

- `scaffold brand` writes `brand/acme.tokens.json`. The brand extends `{global}`. Its `default` theme starts with empty light and dark overrides.
- `build` writes CSS to `brand/generated/web/acme/default/` and JavaScript and declarations to `brand/generated/rn/acme/default/`.
- `scaffold component` creates `order-card.html` and `order-card.css` in `src/components/order-card/`. Load the CSS with your theme’s variables and place the HTML fragment in your app.

Use lowercase kebab-case names starting with a letter. Brand names must be distinct from bundled brands and the `global`, `primitive` and `semantic` tiers. Both scaffolds refuse overwrites. Pass `--list-templates` to either scaffold command to see its offline template (`global` for brands, `html` for components).

#### Checking generated files in CI

If you commit generated files, run `check` after `npm ci` and **before rebuilding**. It builds in a temporary directory, compares expected files byte for byte and reports missing or changed files. It ignores extra files and leaves your working tree untouched.

```sh
npx dlite-tokens check --brand brand/acme.tokens.json --out brand/generated
npx dlite-tokens lint --css brand/generated/web/acme/default/variables.css
npx dlite-tokens lint --css brand/generated/web/acme/default/variables.dark.css
```

`lint` checks one stylesheet for missing hex colors and insufficient contrast. The CLI exits with `0` on success, `1` on failed checks or file and build errors, and `2` on invalid arguments.

#### Project defaults

Save `dlite.config.json` in your working directory or pass `--config path/to/config.json`.

```json
{
  "build": { "brand": "brand/acme.tokens.json", "out": "brand/generated" },
  "lint": { "css": "brand/generated/web/acme/default/variables.css" },
  "scaffold brand": { "out": "brand" },
  "scaffold component": { "out": "src/components" }
}
```

Now `npx dlite-tokens build` compiles Acme and `npx dlite-tokens check` verifies it. `check` inherits `build` settings unless you supply a `"check"` section. Explicit flags win. Config paths resolve from the config file’s directory and flag paths from the working directory. Supply scaffold names on the command line.

### Building your own brand from the package

Use the same compiler in a Node.js ES module with the [brand file](#adding-a-new-brand) from the previous steps.

```js
import { buildBrand } from 'style-dictionary-dlite-tokens';

const { brands, outDir } = await buildBrand({
  brandFile: './brand/acme.tokens.json',
  outDir: './brand/generated',
});
```

`brands` contains `['acme']` and `outDir` is absolute. Both the API and CLI create the output directory and replace only files they generate. Custom builds leave the bundled manifest unchanged and omit font assets.

### Accessibility and layout tokens

A new `{global}` brand passes all 55 dLite AA contrast checks per mode. Run `lint` on both stylesheets after changing colors. The [contrast report](https://hopetambala.github.io/style-dictionary-dlite/contrast.html) shows each bundled theme’s measured pairs. Tests enforce 4.5:1 for text and 3:1 for non-text pairs in Puente and Altadena Bagel Co. and report results for the other bundled brands.

**Upgrading from 0.5.3** affects two inherited colors when you rebuild a custom brand. Light `feedback-warning-fg` changes from `#976500` to `#623e00` and dark `feedback-danger` from `#e9541e` to `#ec9471`. Explicit overrides win. Bundled brands keep their existing colors. See [contrast measurements and inheritance](https://github.com/hopetambala/style-dictionary-dlite/blob/main/docs/a11y-tokens.md#global-feedback-colors).

```css
:focus-visible {
  outline: var(--tk-dlite-semantic-focus-ring-width) solid var(--tk-dlite-semantic-color-focus-ring);
  outline-offset: var(--tk-dlite-semantic-focus-ring-offset);
}
```

Use `color-border-control` for input boundaries and `color-border` for decorative dividers. The semantic sizing tokens `sizing-target-min` and `sizing-target-comfortable` provide 24px and 44px targets.

For media queries, use `web/custom-media.css` with a custom media processor, or read `web/breakpoints.json` in JavaScript. The breakpoints are `sm` 640px, `md` 768px, `lg` 1024px and `xl` 1280px. Each `-up` query starts at its breakpoint and `-down` ends 0.02px below it.

### Motion

See the guides for [CSS transitions](https://github.com/hopetambala/style-dictionary-dlite/blob/main/docs/MOTION_USAGE_WEB.md) and [React Native Reanimated](https://github.com/hopetambala/style-dictionary-dlite/blob/main/docs/MOTION_USAGE_REACT_NATIVE.md).

<p align="right"><a href="#readme-top">Back to top</a></p>

## Architecture

### Token tiers

1. `tokens/globals/primitives.tokens.json` stores raw values such as colors, dimensions, font weights and shadows.
2. `tokens/globals/semantic.tokens.json` gives those values roles such as text, surface and action colors.
3. `tokens/globals/global.tokens.json` extends `{semantic}` and supplies the defaults for new brands.
4. `tokens/brands/` holds each brand’s themes and modes. A theme is a visual variation, such as Survivor Jungle. A mode selects light or dark values within a theme.

The source uses the [DTCG 2025.10 format](https://www.designtokens.org/tr/2025.10/format/) and [sRGB color objects](https://www.designtokens.org/tr/2025.10/color/). Groups can set `$type` for their children. Tokens use `$value` for a literal or alias and `$extensions.mode.dark` for an optional dark value.

### Adding a new brand

The brand scaffold generates this complete file. To include a brand in the repository build, put its file in `tokens/brands/` and run `npm run build`. Keep each brand, theme and mode name to a single path segment.

```json
{
  "acme": {
    "$extends": "{global}",
    "themes": {
      "default": {
        "modes": {
          "light": {},
          "dark": {}
        }
      }
    }
  }
}
```

### Adding a new theme

Add a sibling to `default` under `themes`. For example, this `ocean` theme changes the action color and inherits the other global values.

```json
{
  "ocean": {
    "modes": {
      "light": {
        "color": {
          "$type": "color",
          "action-primary": {
            "$value": "{primitive.color.blue.700}",
            "$extensions": { "mode": { "dark": "{primitive.color.blue.300}" } }
          }
        }
      },
      "dark": {}
    }
  }
}
```

### How it works

`build/index.ts` loads the token files, resolves chained `$extends` references and discovers each brand’s themes and modes. The compiler applies inline mode values to the inherited tokens and the theme’s light overrides, then merges explicit mode overrides last. Style Dictionary emits `dist/web/` and `dist/rn/`.

### Custom transforms

The `name/brand-tier-kebab` and `name/brand-tier-camel` transforms keep the `tk-dlite-` and `tkDlite` prefixes stable across brands. Value transforms convert sRGB objects to hex, shadows to CSS and native dimensions to numbers.

### Workspaces

| Private npm workspace | Responsibility |
| --- | --- |
| `@dlite/design-system` in `build/` | Compiler, formats, transforms, contrast rules and public `buildBrand()` API |
| `@dlite/cli` in `cli/` | Command registry, terminal interface, scaffolding and checks |

The root owns the lockfile, tokens, assets, preview and npm release. `npm run build:lib` compiles the design system first, then the CLI against its declarations. Both write to `lib/`.

The typed registry in `cli/src/registry.ts` defines the inputs, help, validation, template choices and handlers for each command. After compiling, workspace code can call a handler directly with resolved options and get structured data back. The terminal adapter handles config files, printing and exit codes.

```ts
import { registry } from '@dlite/cli';

const { errors } = await registry.lint.run({ css: 'dist/web/puente/default/variables.css' });
```

## Roadmap

- [x] Generate web and React Native tokens from the same brand files.
- [x] Scaffold brands and HTML/CSS components, compare builds and check contrast from the CLI.
- [ ] Expose the shared command registry through a future MCP server.

## Contributing

### Local development

```sh
git clone https://github.com/hopetambala/style-dictionary-dlite.git
cd style-dictionary-dlite
npm ci
npm run build
npm run dlite -- --help
npm run preview
```

Open [the local homepage](http://localhost:5173/style-dictionary-dlite/) to try a brand across the site. The [Design System guide](http://localhost:5173/style-dictionary-dlite/design-system.html) and [CLI reference](http://localhost:5173/style-dictionary-dlite/cli.html) share search and remember the brand for this tab. Use the [token catalog](http://localhost:5173/style-dictionary-dlite/catalog.html) to switch brands, themes and modes. Run `npm run build` again after editing token files.

### Keeping CLI documentation current

When adding, renaming or removing a command in `cli/src/registry.ts`, update the matching entry in `preview/commands.ts` in the same change. Each guide includes the result, an explanation and a runnable example covering its options. Vite builds the reference table and sections from these entries and the compiled registry. A mismatch fails the preview build.

Run `npm run build:preview` after editing the registry. Use `npm test -- __tests__/command-guides.test.ts` to check coverage and `npm run test:browser -- guides.browser.ts` to check the rendered guides.

### Build commands

Before opening a pull request, run the same checks as CI from the repository root.

```sh
npm run build:preview
npm run test:types
npm test
npx playwright install --only-shell chromium
npm run test:browser
```

The preview build compiles both workspaces, generates `dist/` and writes the homepage, both documentation guides, token catalog and contrast report to `preview-dist/`. Tests cover generated files, the packed npm consumer, the CLI and the release workflow. Playwright checks all five pages under the GitHub Pages base path. Install Chromium once per Playwright version.

Use `npm run clean` to remove `lib/` and `dist/`. Run `npm run test:update` only for intentional snapshot changes and review the diff. Include a regression test with bug fixes and use a Conventional Commit title for your PR.

### Releasing

On `main`, Pages deploys `preview-dist/`. After each deployment, a read-only job verifies the public homepage and every uploaded file against the SHA-256 hashes recorded during that build. This also runs for documentation-only changes. The release workflow checks commits since the last tag for `feat`, `fix`, `perf`, `revert` or breaking changes. A squash merge uses the PR title. Documentation-only changes wait for the next qualifying release.

During 0.x, `feat` bumps the patch version and `feat!` bumps the minor version. A `Release-As: x.y.z` footer can specify a higher version. The workflow updates the [changelog](https://github.com/hopetambala/style-dictionary-dlite/blob/main/CHANGELOG.md), tags the release and publishes only the root package. Keep the lockfile committed so CI uses the reviewed Style Dictionary version.

#### Verifying a release

After npm publishes and GitHub receives the tag, the [release workflow](https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/publish.yml) runs a read-only `verify` job. Pull requests and pushes that skip publishing skip these production checks.

- **npm** installs `latest` in a fresh app, checks the version, tarball integrity and provenance against the release, and compares every installed file with the rebuilt package. It exercises the CLI, JavaScript API, React Native exports and a Vite app in Chromium.
- **Compatibility** compares the previous npm version with the new one, including the Operation Santa fixture and brands extending each bundled brand. Removed paths fail verification. Added files and changed values appear in the report. Vite's content-hashed filenames may change.
- **Pages** waits for the deployment from the same push, compares every file in `preview-dist/` with its live URL and runs the browser suite on all five production pages. A separate pass loads them without mocking requests.

Open the job summary for counts and download the `release-verification` artifact for file hashes, differences and browser screenshots. Artifacts last 30 days. Registry and CDN updates can take several minutes. If verification fails after retries, check the reported version, deployment and failing paths. **Rerun only the failed verification job** once the issue clears. The package is already public. A code fix needs a new release.

## License

Distributed under the [MIT License](https://github.com/hopetambala/style-dictionary-dlite/blob/main/LICENSE).

## Contact

[Hope Tambala](https://github.com/hopetambala) · [Project issues](https://github.com/hopetambala/style-dictionary-dlite/issues)

## Acknowledgments

Thanks to the [Design Tokens Community Group](https://www.designtokens.org/) for the token specifications and [Best-README-Template](https://github.com/othneildrew/Best-README-Template) for this guide’s structure.

<p align="right"><a href="#readme-top">Back to top</a></p>
