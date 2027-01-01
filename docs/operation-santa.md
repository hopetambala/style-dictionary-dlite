# Operation Santa

[The Operation Santa brand file](../tokens/brands/operation-santa.tokens.json) defines the Pasadena Jaycees desktop theme. Edit the tokens here, run `npm run build:preview` and review both modes in the catalog. Run the [project checks](../CONTRIBUTING.md#build-commands) and review the web and native snapshot changes.

## Desktop dependency

The app’s migration branch pins `"style-dictionary-dlite-tokens": "file:vendor/dlite-preview.tgz"` in devDependencies. This local preview reports version **0.6.0**. The app’s lockfile identifies the exact archive by its SHA-512 integrity. **The registry’s 0.6.0 lacks Operation Santa.** No public version of this brand has been assigned yet.

To prepare a fresh preview, use Node 22, run `npm ci`, `npm run build:preview` and `npm pack --ignore-scripts` in a clean checkout. Record the revision from `git rev-parse HEAD`. Copy the resulting archive to the app as `vendor/dlite-preview.tgz` and update the dependency and its lockfile together.

After an approved release, verify all four exports in the published tarball. Set `DLITE_VERSION` to that exact release number and run these commands in the app.

```sh
npm install --save-dev --save-exact "style-dictionary-dlite-tokens@${DLITE_VERSION:?Set the verified release number}"
npm run tokens
git diff -- apps/desktop/src/brand/generated
npm test
npm run build
```

Remove the temporary archive when the app uses the registry pin. Commit the dependency, lockfile and reviewed generated files together. The release workflow assigns the version on merge, so another release can change the next available number.

## Package exports

The desktop app copies these files byte for byte. It also reads route colors 1 through 10 in numerical order from the two stylesheets for canvas and PDF rendering.

| Exact package import | Destination under `apps/desktop/src/brand/generated/` |
| --- | --- |
| `style-dictionary-dlite-tokens/web/operation-santa/default/variables.css` | `variables.css` |
| `style-dictionary-dlite-tokens/web/operation-santa/default/variables.dark.css` | `variables.dark.css` |
| `style-dictionary-dlite-tokens/web/custom-media.css` | `custom-media.css` |
| `style-dictionary-dlite-tokens/web/breakpoints.json` | `breakpoints.json` |

Use light variables for print and dark variables for screens in dark mode. The app keeps its local variable font. Other web clients can import `style-dictionary-dlite-tokens/web/operation-santa/default/fonts/fonts.css` for Plus Jakarta Sans. Letters use Georgia and IDs use system monospace. Focus rings are 3px wide.

React Native clients can import both modes or just the one they need. The native font tokens provide individual family names. Register the matching fonts in the native app.

```ts
import { tokens } from 'style-dictionary-dlite-tokens/rn/operation-santa/default';
import { light } from 'style-dictionary-dlite-tokens/rn/operation-santa/default/light';
import { dark } from 'style-dictionary-dlite-tokens/rn/operation-santa/default/dark';
```

## Changes from desktop 0.4.26

The [migration test](../__tests__/operation-santa.test.ts) checks every CSS declaration against the frozen desktop snapshots and compares both breakpoint files byte for byte. CLI and release compatibility checks derive an external brand named `opsanta` from the canonical source at test time.

| Role | Desktop 0.4.26 | Shared brand |
| --- | --- | --- |
| Dark primary and action | `#2f7a5a` | `#32805e` |
| Dark hover | `#296b4f` | `#20865a` |
| Dark pressed | `#235c44` | `#428051` |
| Success and danger button labels | White primary label | `text-on-feedback` uses white in light mode and `#1a1917` in dark mode |

On the raised dark surface, the resting button improves from 2.80:1 to 3.03:1. The three primary fills clear 3:1 against each surface and 4.5:1 against white text. Both modes also check text on brand gold, map pins, letter ink on paper, all ten numbered route swatches and feedback button labels. Maps and letters keep their light colors in both modes.

Winter Holiday bookmarks in the catalog and contrast report select Operation Santa. The manifest retains `survivor/winter-holiday` with a `replacedBy` field so old imports and CLI commands continue to use the original theme.
