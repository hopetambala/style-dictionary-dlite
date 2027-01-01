# Contributing to dLite

Use Node.js 22.12 or newer and npm. For installation in an app, see the [README](README.md#getting-started).

[Local development](#local-development) · [CLI documentation](#keeping-cli-documentation-current) · [Build commands](#build-commands) · [Architecture](#architecture) · [Releasing](#releasing)

## Local development

```sh
git clone https://github.com/hopetambala/style-dictionary-dlite.git
cd style-dictionary-dlite
npm ci
npm run build
npm run dlite -- --help
npm run preview
```

Open [the local homepage](http://localhost:5173/style-dictionary-dlite/) to try a brand across the site. The [Design System guide](http://localhost:5173/style-dictionary-dlite/design-system.html) and [CLI reference](http://localhost:5173/style-dictionary-dlite/cli.html) share search and remember the brand for this tab. Use the [token catalog](http://localhost:5173/style-dictionary-dlite/catalog.html) to switch brands, themes and modes. Run `npm run build` again after editing token files.

## Keeping CLI documentation current

When adding, renaming or removing a command in `cli/src/registry.ts`, update the matching entry in `preview/commands.ts` in the same change. Each guide includes the result, an explanation and a runnable example covering its options. Vite builds the reference table and sections from these entries and the compiled registry. A mismatch fails the preview build.

Run `npm run build:preview` after editing the registry. Use `npm test -- __tests__/command-guides.test.ts` to check coverage and `npm run test:browser -- guides.browser.ts` to check the rendered guides.

## Build commands

Before opening a pull request, run the same checks as CI from the repository root.

```sh
npm run build:preview
npm run test:types
npm test
npx playwright install --only-shell chromium
npm run test:browser
```

The preview build compiles both workspaces, generates `dist/` and writes the homepage, three documentation guides, token catalog and contrast report to `preview-dist/`. Tests cover generated files, the packed npm consumer, the CLI and the release workflow. Playwright checks all six pages under the GitHub Pages base path. Install Chromium once per Playwright version.

Use `npm run clean` to remove `lib/` and `dist/`. Run `npm run test:update` only for intentional snapshot changes and review the diff. Include a regression test with bug fixes and use a Conventional Commit title for your PR.

### Testing the MCP contract

Install Chromium once with `npx playwright install --only-shell chromium`. Run `npm run test:contracts` after changing a token, CLI command, MCP tool or the explorer. It rebuilds from source before checking snapshots, the registry, generated guides, both transports and an installed tarball. It also renders the actual MCP resource in a sandbox and tests the shared playground in Chromium. CI also runs these tests in the full suite after the preview build.

1. Write a failing example in [the contract suite](__tests__/mcp-contract.test.ts) first. Each registry command maps to `dlite_` plus the command name with spaces replaced by underscores. Check the fields, template choices and required inputs. Project config can supply paths.
2. Update the shared command and its guide. Register the tool explicitly in [catalog.ts](cli/src/mcp/catalog.ts) or [project.ts](cli/src/mcp/project.ts) at the least access level it needs. Keep transport startup and client configuration outside the registry.
3. Compare the complete web and native outputs, including platform-specific units. The suite checks every bundled mode and edits a temporary brand to verify API, CLI and MCP builds, drift and lint findings. Review any intentional changes to snapshots before accepting them.
4. Run the full checks above. For a deployed copy of the same build, run `node --import tsx scripts/verify/endpoint.ts https://your-host.example/mcp`.

## Architecture

### Token tiers

1. `tokens/globals/primitives.tokens.json` stores raw values such as colors, dimensions, font weights and shadows.
2. `tokens/globals/semantic.tokens.json` gives those values roles such as text, surface and action colors.
3. `tokens/globals/global.tokens.json` extends `{semantic}` and supplies the defaults for new brands.
4. `tokens/brands/` holds each brand’s themes and modes. A theme is a visual variation, such as Survivor Jungle. A mode selects light or dark values within a theme.

The source uses the [DTCG 2025.10 format](https://www.designtokens.org/tr/2025.10/format/) and [sRGB color objects](https://www.designtokens.org/tr/2025.10/color/). Groups can set `$type` for their children. Tokens use `$value` for a literal or alias and `$extensions.mode.dark` for an optional dark value.

### Adding a new brand

The brand scaffold generates this complete file. To include a brand in the repository build, put its file in `tokens/brands/` and run `npm run build`. For a new bundled brand, add its illustrated card in `preview/brand.ts` and update the [README brand table](README.md#brands-and-themes). Keep each brand, theme and mode name to a single path segment.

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
| `@dlite/cli` in `cli/` | Command registry, catalog, terminal interface, scaffolding, checks and MCP transports |

The root owns the lockfile, tokens, assets, preview and npm release. `npm run build:lib` compiles the design system first, then the CLI against its declarations. Both write to `lib/`.

The typed registry in `cli/src/registry.ts` defines the inputs, help, validation, template choices and handlers for each command. After compiling, workspace code can call a handler directly with resolved options and get structured data back. The terminal adapter handles config files, printing and exit codes.

```ts
import { registry } from '@dlite/cli';

const { errors } = await registry.lint.run({ css: 'dist/web/puente/default/variables.css' });
```

## Releasing

On `main`, Pages deploys `preview-dist/`. After each deployment, a read-only job verifies the public homepage and every uploaded file against the SHA-256 hashes recorded during that build. This also runs for documentation-only changes. The release workflow checks commits since the last tag for `feat`, `fix`, `perf`, `revert` or breaking changes. A squash merge uses the PR title. Documentation-only changes wait for the next qualifying release.

During 0.x, `feat` bumps the patch version and `feat!` bumps the minor version. A `Release-As: x.y.z` footer can specify a higher version. The workflow updates the [changelog](https://github.com/hopetambala/style-dictionary-dlite/blob/main/CHANGELOG.md), tags the release and publishes only the root package. Keep the lockfile committed so CI uses the reviewed Style Dictionary version.

### Verifying a release

After npm publishes and GitHub receives the tag, the [release workflow](https://github.com/hopetambala/style-dictionary-dlite/actions/workflows/publish.yml) runs a read-only `verify` job. Pull requests and pushes that skip publishing skip these production checks.

- **npm** installs `latest` in a fresh app, checks the version, tarball integrity and provenance against the release, and compares every installed file with the rebuilt package. It exercises the CLI, JavaScript API, React Native exports and a Vite app in Chromium.
- **Compatibility** compares the previous npm version with the new one, including an external brand derived from the bundled Operation Santa source and brands extending each bundled brand. Removed paths fail verification. Added files and changed values appear in the report. Vite's content-hashed filenames may change.
- **Pages** waits for the deployment from the same push, compares every file in `preview-dist/` with its live URL and runs the browser suite on all six production pages. A separate pass loads them without mocking requests.

Open the job summary for counts and download the `release-verification` artifact for file hashes, differences and browser screenshots. Artifacts last 30 days. Registry and CDN updates can take several minutes. If verification fails after retries, check the reported version, deployment and failing paths. **Rerun only the failed verification job** once the issue clears. The package is already public. A code fix needs a new release.
