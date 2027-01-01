# Accessibility and layout tokens (0.4.0)

Puente's Manage web app is being made mobile responsive and WCAG 2.2 AA. The tokens were the root of several failures:

- `action-primary` #3d80fc was 3.69:1 with white text, so primary button labels failed.
- `text-tertiary` #a5a5a5 was 2.30:1 on the light background.
- There were no focus or control-border tokens, so consumers used a 15–30% glow (about 1.4–1.9:1) and the decorative `border` (1.48:1) for inputs.
- Breakpoints existed only as CSS custom properties, which can't be used inside `@media`.

The plan below is copied from the Manage overhaul plan (`docs/responsive-a11y-overhaul.md` in `puente-react-nextjs-platform`, section "Phase 0"). The notes after it record where the implementation differs.

## Plan: Phase 0: style-dictionary-dlite (`~/Documents/development/hobby/style-dictionary-dlite`, branch `feat/a11y-layout-tokens`)

1. **Breakpoints usable in CSS and JS.** Add two global (not per-brand) web outputs, wired in `build/index.ts` after the brand loop:
   - `dist/web/custom-media.css`: `@custom-media --tk-dlite-bp-sm-up (min-width: 640px)`, and `-md-up`, `-lg-up`, `-xl-up`, plus `--tk-dlite-bp-*-down (max-width: …)` using `-0.02px`. Generated from `semantic.breakpoint`.
   - `dist/web/breakpoints.json`: `{ sm: 640, md: 768, lg: 1024, xl: 1280 }`, for the MUI theme and JS.

   Add new formats in `build/formats/` and export them from `build/formats/index.ts`. The `./web/*` export already covers both paths.
2. **New global semantic tokens** in `tokens/globals/semantic.tokens.json`, emitted to variables.css:
   - `color-focus-ring` (blue-700), `focus-ring-width` 2px, `focus-ring-offset` 2px
   - `sizing-target-min` 24px, `sizing-target-comfortable` 44px
   - `color-text-link` (defaults to `action-primary`)
   - `color-border-control`: the 3:1 boundary for inputs, checkboxes and radios. Decorative `border` stays.
3. **Contrast fixes upstream, in the shared semantic layer** (`tokens/globals/semantic.tokens.json`), not as a Puente override.
   - Kooky, Sneaks and Survivor already override `action-primary`, `action-primary-active`, `text-on-primary` and `text-tertiary` in their own brand files. So these edits change only Puente's output for existing tokens, and other brands just gain the new tokens.
   - Dist snapshot diffs must show exactly that.

   | Token | Light now → proposed | Dark now → proposed |
   |---|---|---|
   | `action-primary` | blue-500 #3d80fc (white 3.69:1) → **blue-600 #1b5fdb** (white 5.67:1) | blue-400, unchanged |
   | `text-on-primary` | white, unchanged | white (2.56:1 on blue-400) → **neutral-900** (7.06:1) |
   | `action-primary-hover` (new) | blue-700 | blue-300 |
   | `action-primary-active` | blue-700 → **blue-800** | blue-300, unchanged |
   | `text-tertiary` | neutral-500 (2.30:1) → **neutral-600** (4.76:1) | neutral-500 (7.35:1), unchanged |
   | `text-link` (new) | alias of `action-primary` (5.29:1 on background) | alias (7.06:1) |
   | `border-control` (new) | neutral-600 (5.10:1; today's `border` is 1.48:1) | neutral-600 (3.55:1) |
   | `focus-ring-color` (new) | alias of `action-primary` (5.29:1) | blue-300 (10.15:1) |
   | `focus-ring-width` / `-offset` (new) | 2px / 2px | same |
   | `sizing-target-min` / `-comfortable` (new) | 24px / 44px | same |

   These are the values in the before/after visual shown in chat.
3b. **A permanent comparison page in the token repo's preview app** (`preview/`, deployed by `pages.yml`). It shows every brand × mode's text, link, button, control-border and focus pairs as rendered swatches, with live contrast ratios and AA/AAA badges, computed from the built `dist/web/*/variables*.css`. The PR description links a before/after of that page, built from `main` and from the branch. It also gets published as a private Artifact so Hope can compare before approving the release.
4. **Contrast gate:** `__tests__/contrast.test.ts` (vitest) reads `dist/web/puente/default/variables{,.dark}.css`. It asserts text pairs (text-primary/secondary/tertiary/link, text-on-primary on action-primary, feedback colors) are ≥4.5:1 on `background`/`surface-*`, and `border-control`, `focus-ring` and `action-primary` are ≥3:1. Reuse the luminance math prototyped in the scratchpad `contrast.mjs`.
5. Update dist snapshots (`__tests__/dist-snapshots.test.ts`, `npm run test:update`). Document breakpoints, focus and target tokens in `README.md` and `build/platform/web/README.md`.
6. Commit as `feat!:`. That makes commit-and-tag-version cut **0.4.0**, so the website (`^0.3.10`) and Collect (`^0.2.7`) don't pick up the color change silently.

**Pause for Hope's approval before merging to `main`.** The `publish.yml` workflow publishes to npm on every push to main.


## Implementation notes

- **Names.** The focus colour is `color.focus-ring` → `--tk-dlite-semantic-color-focus-ring`, in the colour group with every other colour, so brand files override it in their `color` block. Width and offset are `--tk-dlite-semantic-focus-ring-width` / `-offset`. Targets are `--tk-dlite-semantic-sizing-target-min` / `-comfortable`.
- **Focus ring colour.** Light is an alias of `action-primary` (the table), not blue-700 (the bullet in step 2). Dark is blue-300.
- **Other brands.** Kooky, Sneaks and Survivor (all three themes) set `focus-ring` to their own `action-primary` and `action-primary-hover` to their own `action-primary-active`, so Puente blue doesn't leak into them. `border-control` is neutral-600 for every brand. Their existing token values are unchanged; the dist diff for them is additions only.
- **Shared math.** `build/a11y/contrast.ts` holds the WCAG luminance math and the pair list. Both the gate and `preview/contrast.html` import it.
- **Four follow-up fixes (approved by Hope before merge).**
  - Light `text-secondary` neutral-600 → neutral-700 (#464646, 8.81:1). With `text-tertiary` at neutral-600 the two greys were identical; the gate now checks they stay distinct.
  - Light `muted` neutral-500 → neutral-600 (4.76:1). `muted` is now gated, since `.text-muted` uses it.
  - Puente dark `feedback-danger` red-500 → red-400 (4.46 → 7.01:1 on `surface-raised` / `surface-sunken`).
  - Puente `feedback-warning-fg` yellow-800 → yellow-900 (4.36 → 8.25:1 on `feedback-warning-bg`).
  - The first two are in the shared semantic layer: every other brand overrides `text-secondary` and `muted`. The last two are in `tokens/brands/puente.tokens.json`, because Sneaks and Survivor inherit the semantic `feedback-danger` and every other brand inherits `feedback-warning-fg`, so an upstream change would have recoloured them. The gate has no exceptions for Puente in light or dark.
  - Puente dark `feedback-danger` and `feedback-danger-active` are now both red-400.
- **Not changed.** The `.focus-ring` and `.shadow-focus` utilities in `semantics.css` still use the glow, so no brand's `semantics.css` changes in this release.

## Global feedback colors

The `{global}` layer overrides two semantic defaults using existing primitive colors. The CLI reports ratios rounded down to two decimal places. Each text pair must reach 4.5:1.

| Mode | Text | Background | Before | After |
| --- | --- | --- | ---: | ---: |
| Light | `feedback-warning-fg` (yellow-900) | `feedback-warning-bg` | 4.36:1 | 8.24:1 |
| Dark | `feedback-danger` (red-400) | `surface-raised` | 4.46:1 | 7.01:1 |
| Dark | `feedback-danger` (red-400) | `surface-sunken` | 4.46:1 | 7.01:1 |

In 0.5.6, `resolveDocument` kept the original semantic warning foreground and danger color only for Sneaks. Starting with 0.5.7, Sneaks inherits both global values, as do brands extending Sneaks. Puente and Altadena Bagel Co. already supply their own values. Brand and theme overrides take precedence.

The CLI and API tests build a brand with empty light and dark modes. Both modes must pass the full pair list. Existing brand snapshots cover the published web and React Native output.

## Kooky and Survivor contrast in 0.5.6

The four themes had 120 failing pairs in 0.5.5. All 440 checks now pass. Each row covers 55 pairs from `dlite_contrast`. Text must reach 4.5:1 and control boundaries, focus indicators and primary fills must reach 3:1 against each adjacent surface. The table shows ratios to 1, rounded down to two decimal places. Hover and pressed share a fill in these themes.

| Theme | Mode | Failures | Primary label at rest | Hover and pressed | Lowest text ratio | Lowest non-text ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Kooky | Light | 40 → 0 | 2.82 → 6.82 | 1.34 → 5.02 | 1.25 → 4.67 | 2.63 → 4.75 |
| Kooky | Dark | 0 → 0 | 11.76 → 11.76 | 15.16 → 15.16 | 6.39 → 6.39 | 3.19 → 3.19 |
| Survivor | Light | 22 → 0 | 3.28 → 5.07 | 5.07 → 7.22 | 2.16 → 4.66 | 3.04 → 4.71 |
| Survivor | Dark | 11 → 0 | 5.77 → 7.25 | 7.25 → 9.68 | 2.69 → 5.33 | 1.92 → 3.98 |
| Jungle | Light | 15 → 0 | 9.35 → 9.35 | 12.98 → 12.98 | 2.13 → 4.67 | 4.46 → 4.46 |
| Jungle | Dark | 6 → 0 | 7.84 → 7.84 | 9.49 → 9.49 | 2.56 → 4.77 | 1.83 → 3.79 |
| Winter Holiday | Light | 14 → 0 | 5.54 → 5.54 | 8.53 → 8.53 | 1.97 → 4.67 | 4.30 → 4.30 |
| Winter Holiday | Dark | 12 → 0 | 6.22 → 7.90 | 7.90 → 10.93 | 2.33 → 4.66 | 1.67 → 3.46 |

The original brand swatches remain available. For white labels, Kooky's light primary fill moves from `#00abad` to teal 900 (`#136565`) and Survivor's from `#de6f1b` to orange 700 (`#b2530a`). Links and focus indicators still follow the primary action. The web components use the semantic hover, control border, focus ring and badge colors. Browser tests separately check primary, secondary, success and danger buttons at rest, on hover and while pressed.

In 0.5.6, Puente, Altadena Bagel Co. and Sneaks retained their 0.5.5 outputs. Sneaks had nine failures in light mode and two in dark mode.

## Sneaks contrast in 0.5.7

Sneaks keeps pure red (`#ff0000`) for dark links, primary buttons and focus rings. The raised surface moves from `#202020` to `#161616`. The page and sunken surface move to `#101010`, matching the base surface. Primary hover and pressed fills remain `#ff6453` in dark mode. All shades come from the existing palette.

| Mode | Text | Surface | Pairs | 0.5.6 | 0.5.7 |
| --- | --- | --- | ---: | ---: | ---: |
| Light | Tertiary and muted | Background and sunken | 4 | 2.29:1 | 4.75:1 |
| Light | Tertiary and muted | Base and raised | 4 | 2.46:1 | 5.09:1 |
| Light | Warning badge | Warning background | 1 | 4.36:1 | 8.24:1 |
| Dark | Link | Raised | 1 | 4.07:1 | 4.52:1 |
| Dark | Danger message | Raised | 1 | 4.46:1 | 7.79:1 |

Light secondary text uses neutral 700 to stay distinct from tertiary text at neutral 600. The web components now use semantic colors for primary hover, control borders, focus indicators and badges. In 0.5.7 the contrast tests covered 55 pairs per mode and 770 in total across seven themes.

## Text on brand surfaces

Use `text-on-brand` for labels on `brand` and `text-on-primary` for labels on `action-primary`. The shared contrast check requires at least 4.5:1 for both pairs. The tests cover 56 pairs per mode across eight packaged themes, including the legacy Winter Holiday theme. That gives 896 checks in light and dark mode. [Operation Santa](operation-santa.md) also checks its route numbers, map pins, letter text and feedback labels.

In light mode, Kooky and Survivor default use neutral 900 (`#161616`) for `text-on-brand`. White text fell below 4.5:1 on both backgrounds. The brand colors, dark modes and Survivor’s Jungle and Winter Holiday themes are unchanged.

## Puente butter yellow

Use `color-brand` (butter yellow `#ffe680`) as a background in both modes. It matches `color-secondary`. Never use butter yellow for text, icons or control borders on white. The contrast is only 1.24:1.

| Foreground on butter yellow | Contrast | Guidance |
| --- | ---: | --- |
| `#161616` (`color-text-on-brand`) | 14.5:1 | Use for body text and labels. |
| `#0a46b6` | 6.6:1 | Prefer this blue for text. |
| `#1b5fdb` | 4.55:1 | Barely passes AA for normal text. |
| `#3d80fc` | 2.97:1 | Fails for both text and controls. |
