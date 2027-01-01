# Operation Santa

[The Operation Santa brand file](../tokens/brands/operation-santa.tokens.json) defines the Pasadena Jaycees desktop theme. Edit the tokens here, run `npm run build:preview` and review both modes in the catalog. Run the [project checks](../CONTRIBUTING.md#build-commands) and review the web and native snapshot changes.

## Desktop dependency

The first published version with Operation Santa is **0.6.1**. The extended color roles, floating shadow and macOS stylesheet are in the local **0.6.2-opsanta.0** preview. Install that archive through a relative file dependency and commit the app lockfile with the archive so the integrity hash pins the exact build. The preview number applies to the archive only. The release workflow still assigns the next registry version.

After an approved release, verify all five desktop exports in the published tarball. Set `DLITE_VERSION` to that exact release number and run these commands in the app.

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
| `style-dictionary-dlite-tokens/web/operation-santa/default/macos.css` | `macos.css` |
| `style-dictionary-dlite-tokens/web/custom-media.css` | `custom-media.css` |
| `style-dictionary-dlite-tokens/web/breakpoints.json` | `breakpoints.json` |

### Desktop and print

Load the active mode stylesheet first, then `macos.css`. Add the `mac` class to the document root only for macOS windows. The overlay sets the root to 81.25% (13px at a 16px default), uses the system font and changes 14 semantic properties. Background and focus follow the selected mode. Both platforms can use `--tk-dlite-semantic-elevation-floating`. On macOS, low elevation references that shadow and high elevation uses the sheet shadow.

The following names follow the `--tk-dlite-semantic-color-` prefix. For example, `street-land` becomes `--tk-dlite-semantic-color-street-land` in CSS and `tkDliteSemanticColorStreetLand` in React Native.

| Use | Roles and mode |
| --- | --- |
| Street layer | `street-land`, `street-road`, `street-park`, `street-campus`, `street-freeway`, `street-edge`, `street-text`, `street-water`. Use light values for printed maps. |
| Route drawing | `route-rim`, `route-ink`, `route-highlight` and `route-link` follow the active screen mode. Read the ten numbered swatches separately. |
| Planner | `planner-*`, `marker-*`, `map-control-shadow` and `route-callout` cover the stop list, map controls and pins. |
| Assignment map and master PDF | `assignment-standard`, `assignment-short`, `assignment-special` and `assignment-north-pole` stay fixed across modes. Use `marker-paper` for white labels. |
| Print | `print-green`, `print-table-fill` and the remaining `print-*` roles cover documents, packets, distribution and sorting. |
| Website and development icon | Combine light mode text, surface, brand, link and feedback colors with `site-*` for website details. Use `dev-icon-*` for the development tile, route, star and hazard band. Preserve all eight digits in translucent colors. |

Use light variables for print and dark variables for screens in dark mode. The app keeps its local variable font. Other web clients can import `style-dictionary-dlite-tokens/web/operation-santa/default/fonts/fonts.css` for Plus Jakarta Sans. Letters use Georgia and IDs use system monospace. Focus rings are 3px wide.

React Native clients can import both modes or just the one they need. The native font tokens provide individual family names. Register the matching fonts in the native app.

```ts
import { tokens } from 'style-dictionary-dlite-tokens/rn/operation-santa/default';
import { light } from 'style-dictionary-dlite-tokens/rn/operation-santa/default/light';
import { dark } from 'style-dictionary-dlite-tokens/rn/operation-santa/default/dark';
```

## Changes from desktop 0.4.26

The [migration test](../__tests__/operation-santa.test.ts) checks every original CSS declaration against the frozen desktop snapshots and compares both breakpoint files byte for byte. CLI and release compatibility checks derive an external brand named `opsanta` from the canonical source at test time.

| Role | Desktop 0.4.26 | Shared brand |
| --- | --- | --- |
| Dark primary and action | `#2f7a5a` | `#32805e` |
| Dark hover | `#296b4f` | `#20865a` |
| Dark pressed | `#235c44` | `#428051` |
| Success and danger button labels | White primary label | `text-on-feedback` uses white in light mode and `#1a1917` in dark mode |

On the raised dark surface, the resting button improves from 2.80:1 to 3.03:1. The three primary fills clear 3:1 against each surface and 4.5:1 against white text. Both modes also check text on brand gold, map pins, letter ink on paper, all ten numbered route swatches and feedback button labels. Letter paper, numbered route swatches and assignment markers keep their light colors in both modes. The street layer has separate light and dark colors.

Winter Holiday bookmarks in the catalog and contrast report select Operation Santa. The manifest retains `survivor/winter-holiday` with a `replacedBy` field so old imports and CLI commands continue to use the original theme.
