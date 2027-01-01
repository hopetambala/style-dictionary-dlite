<a id="readme-top"></a>

<div align="center">
  <a href="https://hopetambala.github.io/style-dictionary-dlite/">
    <img src="preview/art/mark.svg" alt="dLite" width="72" height="72">
  </a>
  <h1>dLite</h1>
  <p>One set of design tokens for multiple brands on the web and in React Native.</p>
  <p>
    <a href="https://www.npmjs.com/package/style-dictionary-dlite-tokens"><img src="https://img.shields.io/npm/v/style-dictionary-dlite-tokens" alt="npm version"></a>
    <a href="https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/ci.yml"><img src="https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
    <a href="https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/pages.yml"><img src="https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/pages.yml/badge.svg" alt="GitHub Pages deployment"></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/hopetambala/style-dictionary-dlite" alt="MIT license"></a>
  </p>
  <p>
    <strong><a href="https://hopetambala.github.io/style-dictionary-dlite/catalog.html">Browse brands and tokens »</a></strong> ·
    <a href="#brands-and-themes">All CSS variables by theme</a>
  </p>
  <p>
    <a href="https://hopetambala.github.io/style-dictionary-dlite/">Live demo</a> ·
    <a href="https://hopetambala.github.io/style-dictionary-dlite/design-system.html">Design System docs</a> ·
    <a href="https://hopetambala.github.io/style-dictionary-dlite/cli.html">CLI docs</a> ·
    <a href="https://hopetambala.github.io/style-dictionary-dlite/mcp.html#playground">MCP playground</a> ·
    <a href="https://hopetambala.github.io/style-dictionary-dlite/contrast.html">Contrast report</a>
  </p>
  <p>
    <a href="https://github.com/hopetambala/style-dictionary-dlite/issues/new?labels=bug">Report a bug</a> ·
    <a href="https://github.com/hopetambala/style-dictionary-dlite/issues/new?labels=enhancement">Request a feature</a>
  </p>
</div>

<details>
  <summary>Table of contents</summary>
  <ol>
    <li>
      <a href="#about-the-project">About the project</a>
      <ul>
        <li><a href="#brands-and-themes">Brands and themes</a></li>
        <li><a href="#built-with">Built with</a></li>
      </ul>
    </li>
    <li>
      <a href="#getting-started">Getting started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#installation">Installation</a></li>
      </ul>
    </li>
    <li>
      <a href="#usage">Usage</a>
      <ul>
        <li><a href="#web">Web</a></li>
        <li><a href="#react-native">React Native</a></li>
        <li><a href="#dlite-cli">dLite CLI</a></li>
        <li><a href="#dlite-mcp">dLite MCP</a></li>
      </ul>
    </li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#contributing">Contributing</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#contact">Contact</a></li>
    <li><a href="#acknowledgments">Acknowledgments</a></li>
  </ol>
</details>

## About the project

[![dLite homepage showing the Kooky brand card, its color palette and Recoleta typeface](docs/images/dlite.png)][demo]

A primary button can be blue for Puente and red for Sneaks. Both use `--tk-dlite-semantic-color-action-primary`. Switch the theme and the button picks up the new color without a component change.

| Product | What you can do |
| --- | --- |
| [Design System][system] | Use bundled themes, CSS classes and typed React Native values in your app. |
| [CLI][cli] | Create a brand or component, build tokens for both platforms and check generated files and contrast. |
| [MCP](docs/mcp.md) | Connect Codex, Claude, Cursor or another MCP client to the same catalog and project commands. |

### Brands and themes

Open the **[brand and token catalog][catalog]** to switch between six brands, seven themes and two modes. Select a color to copy its CSS variable. The CSS links below list every generated web token, including motion, breakpoints and focus rings.

| Theme in the catalog | Import path | All CSS variables |
| --- | --- | --- |
| [Altadena Bagel Co](https://hopetambala.github.io/style-dictionary-dlite/catalog.html?brand=altadena-bagel-co/default) | `altadena-bagel-co/default` | [Light](https://hopetambala.github.io/style-dictionary-dlite/web/altadena-bagel-co/default/variables.css) · [Dark](https://hopetambala.github.io/style-dictionary-dlite/web/altadena-bagel-co/default/variables.dark.css) |
| [Kooky](https://hopetambala.github.io/style-dictionary-dlite/catalog.html?brand=kooky/default) | `kooky/default` | [Light](https://hopetambala.github.io/style-dictionary-dlite/web/kooky/default/variables.css) · [Dark](https://hopetambala.github.io/style-dictionary-dlite/web/kooky/default/variables.dark.css) |
| [Operation Santa](https://hopetambala.github.io/style-dictionary-dlite/catalog.html?brand=operation-santa/default) | `operation-santa/default` | [Light](https://hopetambala.github.io/style-dictionary-dlite/web/operation-santa/default/variables.css) · [Dark](https://hopetambala.github.io/style-dictionary-dlite/web/operation-santa/default/variables.dark.css) |
| [Puente](https://hopetambala.github.io/style-dictionary-dlite/catalog.html?brand=puente/default) | `puente/default` | [Light](https://hopetambala.github.io/style-dictionary-dlite/web/puente/default/variables.css) · [Dark](https://hopetambala.github.io/style-dictionary-dlite/web/puente/default/variables.dark.css) |
| [Sneaks](https://hopetambala.github.io/style-dictionary-dlite/catalog.html?brand=sneaks/default) | `sneaks/default` | [Light](https://hopetambala.github.io/style-dictionary-dlite/web/sneaks/default/variables.css) · [Dark](https://hopetambala.github.io/style-dictionary-dlite/web/sneaks/default/variables.dark.css) |
| [Survivor](https://hopetambala.github.io/style-dictionary-dlite/catalog.html?brand=survivor/default) | `survivor/default` | [Light](https://hopetambala.github.io/style-dictionary-dlite/web/survivor/default/variables.css) · [Dark](https://hopetambala.github.io/style-dictionary-dlite/web/survivor/default/variables.dark.css) |
| [Survivor Jungle](https://hopetambala.github.io/style-dictionary-dlite/catalog.html?brand=survivor/jungle) | `survivor/jungle` | [Light](https://hopetambala.github.io/style-dictionary-dlite/web/survivor/jungle/variables.css) · [Dark](https://hopetambala.github.io/style-dictionary-dlite/web/survivor/jungle/variables.dark.css) |

[**Operation Santa**](docs/operation-santa.md) brings the Pasadena Jaycees’ volunteer app to the catalog. It uses forest green for actions, crimson for errors and gold for focus on warm paper. Plus Jakarta Sans carries the interface and Georgia sets children’s letters. Dark mode adjusts the green button states for contrast on raised panels.

Operation Santa replaces Survivor Winter Holiday in the picker. Existing `survivor/winter-holiday` imports keep their original colors. The manifest’s `replacedBy` field points to the new catalog entry.

[Compare contrast across themes][contrast] or [use the manifest to build a theme picker][themes].

### Built with

[Style Dictionary](https://styledictionary.com/) compiles the tokens. [TypeScript](https://www.typescriptlang.org/) powers the compiler and CLI. [Vite](https://vite.dev/) builds the site and [Playwright](https://playwright.dev/) tests it.

<p align="right"><a href="#readme-top">Back to top</a></p>

## Getting started

### Prerequisites

Use Node.js 22 or newer and npm. To work on the repository itself, follow the [local development guide](CONTRIBUTING.md#local-development).

### Installation

Install the Design System and CLI together with their Style Dictionary peer dependency.

```sh
npm install style-dictionary-dlite-tokens "style-dictionary@^5.3.3"
```

The bundled themes are ready to use. To create your own, skip to [dLite CLI](#dlite-cli).

**Upgrading from 0.5.3?** Rebuilding a custom brand can change two inherited colors, `feedback-warning-fg` in light mode and `feedback-danger` in dark mode. Bundled brands and explicit overrides keep their colors. [Review the contrast changes](docs/a11y-tokens.md#global-feedback-colors).

## Usage

### Web

In an app that bundles CSS imports, load Puente’s light theme, reset and component styles.

```js
import 'style-dictionary-dlite-tokens/web/puente/default/variables.css';
import 'style-dictionary-dlite-tokens/web/puente/default/reset.css';
import 'style-dictionary-dlite-tokens/web/puente/default/components.css';
```

```html
<button type="button" class="cl-dlite-btn cl-dlite-btn-primary">Save</button>
```

For dark mode, replace `variables.css` with `variables.dark.css`. Both define values on `:root`, so load one at a time. To switch themes, replace `puente/default` in all three imports with a [path from the table](#brands-and-themes).

[CSS layers and fonts][web] · [Accessibility][accessibility] · [Layout and motion][layout] · [CSS transitions](docs/MOTION_USAGE_WEB.md)

### React Native

Import a theme and choose the mode at runtime. Each theme includes TypeScript declarations.

```tsx
import { Text, useColorScheme } from 'react-native';
import { tokens } from 'style-dictionary-dlite-tokens/rn/puente/default';

export function Greeting() {
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const color = tokens[mode].tkDliteSemanticColorTextPrimary;
  return <Text style={{ color }}>Welcome back</Text>;
}
```

[React Native imports][native] · [Reanimated examples](docs/MOTION_USAGE_REACT_NATIVE.md)

### dLite CLI

Create a brand called `acme`, compile both platforms and verify the output. Run the scaffold command once. After editing `brand/acme.tokens.json`, start again at `build`.

```sh
npx dlite-tokens scaffold brand acme --out brand
npx dlite-tokens build --brand brand/acme.tokens.json --out brand/generated
npx dlite-tokens check --brand brand/acme.tokens.json --out brand/generated
npx dlite-tokens lint --css brand/generated/web/acme/default/variables.css
npx dlite-tokens lint --css brand/generated/web/acme/default/variables.dark.css
```

The build writes CSS under `brand/generated/web/` and JavaScript with TypeScript declarations under `brand/generated/rn/`. If you commit these files, run `check` **before rebuilding in CI** to catch stale output.

Use `npx dlite-tokens --help` to see the commands in your installed version. Scaffolding, `check` and `lint` require 0.5.4 or newer.

[Command reference][commands] · [Project configuration][config] · [Custom themes][custom] · [JavaScript API][api]

For JSON output from the bundled catalog, try these commands in a build with MCP support.

```sh
npx dlite-tokens list themes
npx dlite-tokens find tokens --theme puente/default --mode dark --query action-primary
npx dlite-tokens contrast --theme puente/default --mode dark --foreground text-on-primary --background action-primary
```

### dLite MCP

For Claude.ai and other remote MCP clients, add `https://dlite-mcp.vercel.app/mcp` as a Streamable HTTP connector. The public catalog supports themes, token lookup and contrast without credentials.

In 0.6.0, ask “Use dLite to check Puente’s primary button contrast in light mode and show the interactive explorer.” Try changing the fill, label, mode or comparison theme. Copy the CSS or React Native example for your selection. The [playground](https://hopetambala.github.io/style-dictionary-dlite/mcp.html#explorer) has the same explorer. A client without MCP Apps support still gets the contrast report.

For local project tools, install the package and its MCP peers. Run the configuration command for your client and merge its output with your existing settings.

```sh
npm install style-dictionary-dlite-tokens "style-dictionary@^5.3.3"
npm install -D @modelcontextprotocol/server@^2.6.0 zod@^4.6.7
npx dlite-tokens mcp config codex --root .
npx dlite-tokens mcp config claude --root .
npx dlite-tokens mcp config cursor --root .
```

Ask “Which Puente tokens style a primary button and does its label pass contrast in light and dark mode?” Omit `--root .` to restrict the assistant to bundled themes. A project root adds checks. Append `--allow-write` to enable scaffolding and builds.

[Client settings, npm peers and Streamable HTTP](docs/mcp.md) · [Contract tests](CONTRIBUTING.md#testing-the-mcp-contract)

<p align="right"><a href="#readme-top">Back to top</a></p>

## Roadmap

Read the [full roadmap](roadmap.md) for planned releases, from an interactive token explorer to stable CLI and MCP contracts.

### Shipped

- [x] Generate CSS and typed React Native values from the same brand files.
- [x] Preview brands, switch modes and compare contrast in the browser.
- [x] Scaffold brands and components, verify builds and check contrast from the CLI.
- [x] Expose the CLI command registry through an MCP server.
- [x] Explore the catalog in a read-only MCP App or in the playground.

See [open issues][issues] and the [changelog](CHANGELOG.md).

## Contributing

1. Fork the repository and create a branch from `main`.
2. Run `npm ci` and `npm run preview` to open the [local site](http://localhost:5173/style-dictionary-dlite/).
3. Make your changes and run the [project checks](CONTRIBUTING.md#build-commands). If you change a CLI command, [update its guide](CONTRIBUTING.md#keeping-cli-documentation-current) in the same pull request.
4. Push your branch and open a pull request with a [Conventional Commit](https://www.conventionalcommits.org/) title.

The [contributor guide](CONTRIBUTING.md) covers token inheritance, workspaces, test commands, Pages deployment and npm releases.

## License

dLite is distributed under the [MIT License](LICENSE).

## Contact

[Hope Tambala](https://github.com/hopetambala) · [Project repository](https://github.com/hopetambala/style-dictionary-dlite) · [Issues][issues]

## Acknowledgments

- [Design Tokens Community Group](https://www.designtokens.org/) for the token format and color specifications.
- [Best-README-Template](https://github.com/othneildrew/Best-README-Template) for the README structure.

<p align="right"><a href="#readme-top">Back to top</a></p>

[demo]: https://hopetambala.github.io/style-dictionary-dlite/
[catalog]: https://hopetambala.github.io/style-dictionary-dlite/catalog.html
[contrast]: https://hopetambala.github.io/style-dictionary-dlite/contrast.html
[system]: https://hopetambala.github.io/style-dictionary-dlite/design-system.html
[themes]: https://hopetambala.github.io/style-dictionary-dlite/design-system.html#themes
[web]: https://hopetambala.github.io/style-dictionary-dlite/design-system.html#web
[native]: https://hopetambala.github.io/style-dictionary-dlite/design-system.html#react-native
[accessibility]: https://hopetambala.github.io/style-dictionary-dlite/design-system.html#accessibility
[layout]: https://hopetambala.github.io/style-dictionary-dlite/design-system.html#layout
[custom]: https://hopetambala.github.io/style-dictionary-dlite/design-system.html#custom-brand
[api]: https://hopetambala.github.io/style-dictionary-dlite/design-system.html#api
[cli]: https://hopetambala.github.io/style-dictionary-dlite/cli.html
[commands]: https://hopetambala.github.io/style-dictionary-dlite/cli.html#commands
[config]: https://hopetambala.github.io/style-dictionary-dlite/cli.html#config
[issues]: https://github.com/hopetambala/style-dictionary-dlite/issues
